import {
  type GetOsVersionResponse,
  type InternalApi,
} from "@ledgerhq/device-management-kit";
import { type Either, EitherAsync, Just, Maybe } from "purify-ts";

import { ResolveOsUpdatePathError } from "@api/device-action/OsUpdate/Resolve/ResolveOsUpdatePathDeviceActionErrors";
import { bestCompatibleMcu } from "@api/device-action/OsUpdate/Shared/OsUpdateUtils";
import {
  type FinalFirmware,
  type McuFirmware,
  type OsuFirmware,
  type OsUpdate,
} from "@api/device-action/OsUpdate/Shared/types";

type ResolveOsUpdatePathHandlerInput = {
  getOsVersionResponse: GetOsVersionResponse;
  /** Catalog names of the installed apps, empty to skip the deprecated apps check */
  installedApps: string[];
};

type ResolveOsUpdatePathResult = {
  osUpdates: OsUpdate[];
  deprecatedApps: string[];
};

type ResolveOsUpdatePathHandlerResponse = Promise<
  Either<ResolveOsUpdatePathError, ResolveOsUpdatePathResult>
>;

type ResolveOsUpdatePathHandler = ({
  input,
}: {
  input: ResolveOsUpdatePathHandlerInput;
}) => ResolveOsUpdatePathHandlerResponse;

type DeviceVersion = {
  id: number;
};

/**
 * Limit the number of OS updates to 5 to avoid infinite loops.
 * In practice, it should never be more than that.
 */
const MAX_OS_UPDATES_LIMIT = 5;

export const resolveOsUpdatePath =
  (internalApi: InternalApi): ResolveOsUpdatePathHandler =>
  ({
    input: { getOsVersionResponse, installedApps },
  }): ResolveOsUpdatePathHandlerResponse =>
    EitherAsync<ResolveOsUpdatePathError, ResolveOsUpdatePathResult>(
      async ({ liftEither, fromPromise }) => {
        const mcuList = await fromPromise(getMcuList(internalApi));
        let mcuId = await liftEither(
          resolveMcuId(mcuList, getOsVersionResponse.mcuSephVersion),
        );
        const deviceVersion = await fromPromise(
          getDeviceVersion(internalApi, getOsVersionResponse),
        );
        let osuFirmware = (
          await fromPromise(
            getOsuFirmware(internalApi, getOsVersionResponse, deviceVersion),
          )
        ).extractNullable();

        const osUpdates: OsUpdate[] = [];

        while (osuFirmware && osUpdates.length < MAX_OS_UPDATES_LIMIT) {
          const finalFirmware = await fromPromise(
            getNextFirmware(internalApi, osuFirmware),
          );
          const shouldFlashMcu = !finalFirmware.mcuVersions.includes(mcuId);

          if (shouldFlashMcu) {
            const provider = internalApi.getManagerApiService().getProvider();
            mcuId = await liftEither(
              resolveMcuId(
                mcuList,
                bestCompatibleMcu(mcuList, finalFirmware, provider)?.name ??
                  null,
              ),
            );
          }

          osUpdates.push({ osuFirmware, finalFirmware, shouldFlashMcu });

          osuFirmware = (
            await fromPromise(
              getNextOsuFirmware(internalApi, deviceVersion, finalFirmware),
            )
          ).extractNullable();
        }

        const lastOsUpdate = osUpdates.at(-1);
        const deprecatedApps =
          lastOsUpdate && installedApps.length > 0
            ? await fromPromise(
                getDeprecatedApps(
                  internalApi,
                  getOsVersionResponse,
                  lastOsUpdate.finalFirmware,
                  installedApps,
                ),
              )
            : [];

        return { osUpdates, deprecatedApps };
      },
    ).run();

const toResolveOsUpdatePathError = (error: unknown): ResolveOsUpdatePathError =>
  new ResolveOsUpdatePathError(error);

/**
 * Installed apps absent from the app catalog of the last OS version are
 * deprecated. Returns an empty array when there is none.
 */
const getDeprecatedApps = (
  internalApi: InternalApi,
  getOsVersionResponse: GetOsVersionResponse,
  lastFinalFirmware: FinalFirmware,
  installedApps: string[],
): EitherAsync<ResolveOsUpdatePathError, string[]> =>
  internalApi
    .getManagerApiService()
    .getAppList({
      ...getOsVersionResponse,
      seVersion: lastFinalFirmware.version,
    })
    .map((catalog) => {
      const catalogVersionNames = new Set(
        catalog.map((application) => application.versionName),
      );
      return installedApps.filter(
        (appName) => !catalogVersionNames.has(appName),
      );
    })
    .mapLeft(toResolveOsUpdatePathError);

const getMcuList = (
  internalApi: InternalApi,
): EitherAsync<ResolveOsUpdatePathError, McuFirmware[]> =>
  internalApi
    .getManagerApiService()
    .getMcuList()
    .map((mcuList) =>
      mcuList.map((mcu) => ({
        id: mcu.id,
        name: mcu.name,
        fromBootloaderVersion: mcu.fromBootloaderVersion,
        providers: mcu.providers,
      })),
    )
    .mapLeft(toResolveOsUpdatePathError);

const resolveMcuId = (
  mcuList: McuFirmware[],
  mcuName: string | null,
): Either<ResolveOsUpdatePathError, number> =>
  Maybe.fromNullable(mcuList.find((mcu) => mcu.name === mcuName))
    .map((mcu) => mcu.id)
    .toEither(
      new ResolveOsUpdatePathError(
        `No MCU firmware found for version ${mcuName}`,
      ),
    );

const getDeviceVersion = (
  internalApi: InternalApi,
  getOsVersionResponse: GetOsVersionResponse,
): EitherAsync<ResolveOsUpdatePathError, DeviceVersion> => {
  const managerApi = internalApi.getManagerApiService();
  return managerApi
    .getDeviceVersion(getOsVersionResponse)
    .mapLeft(toResolveOsUpdatePathError);
};

const getOsuFirmware = (
  internalApi: InternalApi,
  getOsVersionResponse: GetOsVersionResponse,
  deviceVersion: DeviceVersion,
): EitherAsync<ResolveOsUpdatePathError, Maybe<OsuFirmware>> => {
  const managerApi = internalApi.getManagerApiService();
  return getOsVersionResponse.isOsu
    ? managerApi
        .getOsuFirmwareVersion(getOsVersionResponse, deviceVersion)
        .map(Just)
        .mapLeft(toResolveOsUpdatePathError)
    : managerApi
        .getFirmwareVersion(getOsVersionResponse, deviceVersion)
        .chain((firmwareVersion) =>
          managerApi.getLatestFirmwareVersion(firmwareVersion, deviceVersion),
        )
        .mapLeft(toResolveOsUpdatePathError);
};

const getNextFirmware = (
  internalApi: InternalApi,
  osuFirmware: OsuFirmware,
): EitherAsync<ResolveOsUpdatePathError, FinalFirmware> =>
  internalApi
    .getManagerApiService()
    .getNextFirmwareVersion(osuFirmware)
    .map((nextFirmware) => ({
      id: nextFirmware.id,
      perso: nextFirmware.perso,
      name: nextFirmware.name,
      version: nextFirmware.version,
      bytes: nextFirmware.bytes,
      firmware: nextFirmware.firmware,
      firmwareKey: nextFirmware.firmwareKey,
      hash: nextFirmware.hash,
      mcuVersions: nextFirmware.mcuVersions,
    }))
    .mapLeft(toResolveOsUpdatePathError);

const getNextOsuFirmware = (
  internalApi: InternalApi,
  deviceVersion: DeviceVersion,
  finalFirmware: FinalFirmware,
): EitherAsync<ResolveOsUpdatePathError, Maybe<OsuFirmware>> => {
  const managerApi = internalApi.getManagerApiService();
  return managerApi
    .getLatestFirmwareVersion(finalFirmware, deviceVersion)
    .mapLeft(toResolveOsUpdatePathError);
};
