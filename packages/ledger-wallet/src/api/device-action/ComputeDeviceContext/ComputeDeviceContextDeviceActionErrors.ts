import { type DmkError } from "@ledgerhq/device-management-kit";

import { type GetOsVersionError } from "@api/device-action/OsUpdate/Shared/OsUpdateDeviceActionErrors";

export class ComputeDeviceContextError implements DmkError {
  readonly _tag = "ComputeDeviceContextError";
  readonly originalError?: unknown;

  constructor(originalError?: unknown) {
    this.originalError = originalError;
  }
}

export class GetDeviceNameError implements DmkError {
  readonly _tag = "GetDeviceNameError";
  readonly originalError?: unknown;

  constructor(originalError?: unknown) {
    this.originalError = originalError;
  }
}

export type ComputeDeviceContextDAErrors =
  | ComputeDeviceContextError
  | GetOsVersionError;
