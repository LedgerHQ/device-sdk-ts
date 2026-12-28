import {
  GetDeviceMetadataDeviceAction,
  type InternalApi,
} from "@ledgerhq/device-management-kit";

type GetDeviceMetadataResult = ReturnType<
  GetDeviceMetadataDeviceAction["makeStateMachine"]
>;

export const getDeviceMetadata = (
  internalApi: InternalApi,
  unlockTimeout: number,
): GetDeviceMetadataResult =>
  new GetDeviceMetadataDeviceAction({
    input: { unlockTimeout },
  }).makeStateMachine(internalApi);
