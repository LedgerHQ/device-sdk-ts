import { type DmkResult } from "@ledgerhq/device-management-kit";

import {
  type AddMembersDAInput,
  type AddMembersDAReturnType,
} from "@api/app-binder/AddMembersDeviceActionTypes";
import {
  type AuthenticateDAInput,
  type AuthenticateDAReturnType,
} from "@api/app-binder/AuthenticateDeviceActionTypes";
import {
  type CloseStreamDAInput,
  type CloseStreamDAReturnType,
} from "@api/app-binder/CloseStreamDeviceActionTypes";
import {
  type CreateTrustchainDAInput,
  type CreateTrustchainDAReturnType,
} from "@api/app-binder/CreateTrustchainDeviceActionTypes";
import {
  type DeleteTrustchainDAInput,
  type DeleteTrustchainDAReturnType,
} from "@api/app-binder/DeleteTrustchainDeviceActionTypes";
import {
  type RemoveMembersDAInput,
  type RemoveMembersDAReturnType,
} from "@api/app-binder/RemoveMembersDeviceActionTypes";
import { type EncryptionKey, type KeyPairs } from "@api/model/EncryptionKey";
import { type LKRPV2Error } from "@api/model/Errors";
import { type JWT } from "@api/model/JWT";
import { type Member } from "@api/model/Member";

export interface LedgerKeyringProtocolV2 {
  authenticate: (input?: AuthenticateDAInput) => AuthenticateDAReturnType;

  createTrustchain: (
    input: CreateTrustchainDAInput,
  ) => CreateTrustchainDAReturnType;

  addMembers: (input: AddMembersDAInput) => AddMembersDAReturnType;

  removeMembers: (input: RemoveMembersDAInput) => RemoveMembersDAReturnType;

  closeStream: (input?: CloseStreamDAInput) => CloseStreamDAReturnType;

  deleteTrustchain: (
    input?: DeleteTrustchainDAInput,
  ) => DeleteTrustchainDAReturnType;

  getMembers: (input?: {
    jwt?: JWT;
  }) => Promise<DmkResult<Member[], LKRPV2Error>>;

  getEncryptionKey: (input: {
    keyPairs: KeyPairs;
  }) => Promise<DmkResult<EncryptionKey, LKRPV2Error>>;
}
