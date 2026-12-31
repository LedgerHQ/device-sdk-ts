import { type InternalApi } from "@ledgerhq/device-management-kit";

import { ResolveOsUpdatePathDeviceAction } from "@api/device-action/OsUpdate/Resolve/ResolveOsUpdatePathDeviceAction";

type ResolveOsUpdatePathResult = ReturnType<
  ResolveOsUpdatePathDeviceAction["makeStateMachine"]
>;

export const resolveOsUpdatePath = (
  internalApi: InternalApi,
  unlockTimeout: number,
): ResolveOsUpdatePathResult =>
  new ResolveOsUpdatePathDeviceAction({
    input: { unlockTimeout },
  }).makeStateMachine(internalApi);
