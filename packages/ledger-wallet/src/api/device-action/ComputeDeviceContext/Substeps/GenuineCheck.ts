import {
  GenuineCheckDeviceAction,
  type InternalApi,
} from "@ledgerhq/device-management-kit";

type GenuineCheckResult = ReturnType<
  GenuineCheckDeviceAction["makeStateMachine"]
>;

export const genuineCheck = (
  internalApi: InternalApi,
  unlockTimeout: number,
): GenuineCheckResult =>
  new GenuineCheckDeviceAction({
    input: { unlockTimeout },
  }).makeStateMachine(internalApi);
