import { type Either } from "purify-ts";

import { type LKRPV2Error } from "@api/model/Errors";
import {
  type Fingerprint,
  type Member,
  type NewMember,
} from "@api/model/Member";

export interface LedgerKeyringProtocolV2 {
  authenticate: () => Promise<Either<LKRPV2Error, void>>;

  addMembers: (input: {
    members: NewMember[];
  }) => Promise<Either<LKRPV2Error, void>>;

  removeMembers: (input: {
    memberIds: Fingerprint[];
  }) => Promise<Either<LKRPV2Error, void>>;

  closeStream: () => Promise<Either<LKRPV2Error, void>>;

  getMembers: () => Promise<Either<LKRPV2Error, Member[]>>;

  deleteTrustchain: () => Promise<Either<LKRPV2Error, void>>;

  encryptData: (data: Uint8Array) => Promise<Either<LKRPV2Error, Uint8Array>>;

  decryptData: (data: Uint8Array) => Promise<Either<LKRPV2Error, Uint8Array>>;
}
