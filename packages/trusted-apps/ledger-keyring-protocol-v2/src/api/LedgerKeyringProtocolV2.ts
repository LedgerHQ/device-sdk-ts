import { type DmkResult } from "@ledgerhq/device-management-kit";

import {
  type AddMembersDAInput,
  type AddMembersDAReturnType,
} from "@api/app-binder/AddMembersDeviceActionTypes";
import { type AuthenticateDAReturnType } from "@api/app-binder/AuthenticateDeviceActionTypes";
import {
  type CloseStreamDAInput,
  type CloseStreamDAReturnType,
} from "@api/app-binder/CloseStreamDeviceActionTypes";
import {
  type CreateTrustchainDAInput,
  type CreateTrustchainDAReturnType,
} from "@api/app-binder/CreateTrustchainDeviceActionTypes";
import { type DeleteTrustchainDAReturnType } from "@api/app-binder/DeleteTrustchainDeviceActionTypes";
import {
  type GetMembersDAInput,
  type GetMembersDAReturnType,
} from "@api/app-binder/GetMembersDeviceActionTypes";
import {
  type RemoveMembersDAInput,
  type RemoveMembersDAReturnType,
} from "@api/app-binder/RemoveMembersDeviceActionTypes";
import { type EncryptionKey, type KeyPairs } from "@api/model/EncryptionKey";
import { type LKRPV2Error } from "@api/model/Errors";
import { type StreamPath } from "@api/model/StreamPath";

export interface LedgerKeyringProtocolV2 {
  authenticate: () => AuthenticateDAReturnType;

  createTrustchain: (
    input: CreateTrustchainDAInput,
  ) => CreateTrustchainDAReturnType;

  addMembers: (input: AddMembersDAInput) => AddMembersDAReturnType;

  removeMembers: (input: RemoveMembersDAInput) => RemoveMembersDAReturnType;

  closeStream: (input: CloseStreamDAInput) => CloseStreamDAReturnType;

  deleteTrustchain: () => DeleteTrustchainDAReturnType;

  getMembers: (input: GetMembersDAInput) => GetMembersDAReturnType;

  getEncryptionKey: (input: {
    keyPairs: KeyPairs;
    streamPath: StreamPath;
  }) => Promise<DmkResult<EncryptionKey, LKRPV2Error>>;
}
