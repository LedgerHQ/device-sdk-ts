import { type DmkError } from "@ledgerhq/device-management-kit";

import { type GetOsVersionError } from "@api/device-action/OsUpdate/Shared/OsUpdateDeviceActionErrors";

export class GetDeprecatedAppsError implements DmkError {
  readonly _tag = "GetDeprecatedAppsError";
  readonly originalError?: unknown;

  constructor(originalError?: unknown) {
    this.originalError = originalError;
  }
}

export type GetDeprecatedAppsDAErrors =
  | GetOsVersionError
  | GetDeprecatedAppsError;
