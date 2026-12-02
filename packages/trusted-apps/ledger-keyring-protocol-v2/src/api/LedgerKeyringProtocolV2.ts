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
  type DeleteTrustchainDAInput,
  type DeleteTrustchainDAReturnType,
} from "@api/app-binder/DeleteTrustchainDeviceActionTypes";
import {
  type RemoveMembersDAInput,
  type RemoveMembersDAReturnType,
} from "@api/app-binder/RemoveMembersDeviceActionTypes";
import { type LKRPV2Error } from "@api/model/Errors";
import { type JWT } from "@api/model/JWT";
import { type Member } from "@api/model/Member";

export interface LedgerKeyringProtocolV2 {
  authenticate: (input?: AuthenticateDAInput) => AuthenticateDAReturnType;

  addMembers: (input: AddMembersDAInput) => AddMembersDAReturnType;

  removeMembers: (input: RemoveMembersDAInput) => RemoveMembersDAReturnType;

  closeStream: (input?: CloseStreamDAInput) => CloseStreamDAReturnType;

  deleteTrustchain: (
    input?: DeleteTrustchainDAInput,
  ) => DeleteTrustchainDAReturnType;

  getMembers: (input?: {
    jwt?: JWT;
  }) => Promise<DmkResult<Member[], LKRPV2Error>>;
}
