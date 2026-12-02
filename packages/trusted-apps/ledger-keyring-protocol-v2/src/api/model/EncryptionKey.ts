import { type DmkResult } from "@ledgerhq/device-management-kit";

import { type LKRPV2Error } from "@api/model/Errors";

export interface EncryptionKey {
  readonly id: string;
  readonly path: string;
  encrypt(data: Uint8Array): Promise<DmkResult<Uint8Array, LKRPV2Error>>;
  decrypt(data: Uint8Array): Promise<DmkResult<Uint8Array, LKRPV2Error>>;
}
