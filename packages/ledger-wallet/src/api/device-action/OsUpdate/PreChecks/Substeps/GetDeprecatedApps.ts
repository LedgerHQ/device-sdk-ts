import {
  type GetOsVersionResponse,
  type InternalApi,
} from "@ledgerhq/device-management-kit";
import { type Either } from "purify-ts";

import { GetDeprecatedAppsError } from "@api/device-action/OsUpdate/PreChecks/GetDeprecatedAppsDeviceActionErrors";

type GetDeprecatedAppsHandlerInput = {
  getOsVersionResponse: GetOsVersionResponse;
  targetOsVersion: string;
  /** Catalog names of the installed apps */
  installedApps: string[];
};

type GetDeprecatedAppsHandlerResponse = Promise<
  Either<GetDeprecatedAppsError, string[]>
>;

type GetDeprecatedAppsHandler = ({
  input,
}: {
  input: GetDeprecatedAppsHandlerInput;
}) => GetDeprecatedAppsHandlerResponse;

/**
 * Installed apps absent from the app catalog of the target OS version are
 * deprecated. Returns an empty array when there is none.
 */
export const getDeprecatedApps =
  (internalApi: InternalApi): GetDeprecatedAppsHandler =>
  ({
    input: { getOsVersionResponse, targetOsVersion, installedApps },
  }): GetDeprecatedAppsHandlerResponse =>
    internalApi
      .getManagerApiService()
      .getAppList({
        ...getOsVersionResponse,
        seVersion: targetOsVersion,
      })
      .map((catalog) => {
        const catalogVersionNames = new Set(
          catalog.map((application) => application.versionName),
        );
        return installedApps.filter(
          (appName) => !catalogVersionNames.has(appName),
        );
      })
      .mapLeft((error) => new GetDeprecatedAppsError(error))
      .run();
