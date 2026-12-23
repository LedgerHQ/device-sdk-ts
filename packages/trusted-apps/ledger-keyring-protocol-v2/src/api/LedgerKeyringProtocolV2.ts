import { type DmkResult } from "@ledgerhq/device-management-kit";

import {
  type AcceptMembershipRequestDAInput,
  type AcceptMembershipRequestDAReturnType,
} from "@api/app-binder/AcceptMembershipRequestDeviceActionTypes";
import {
  type AddMembersDAInput,
  type AddMembersDAReturnType,
} from "@api/app-binder/AddMembersDeviceActionTypes";
import { type AuthenticateDAReturnType } from "@api/app-binder/AuthenticateDeviceActionTypes";
import {
  type CloseStreamDAInput,
  type CloseStreamDAReturnType,
} from "@api/app-binder/CloseStreamDeviceActionTypes";
import { type CreateTreeDAReturnType } from "@api/app-binder/CreateTreeDeviceActionTypes";
import { type DeleteTreeDAReturnType } from "@api/app-binder/DeleteTreeDeviceActionTypes";
import {
  type GetMembersDAInput,
  type GetMembersDAReturnType,
} from "@api/app-binder/GetMembersDeviceActionTypes";
import {
  type RemoveMembersDAInput,
  type RemoveMembersDAReturnType,
} from "@api/app-binder/RemoveMembersDeviceActionTypes";
import {
  type RequestMembershipDAInput,
  type RequestMembershipDAReturnType,
} from "@api/app-binder/RequestMembershipDeviceActionTypes";
import { type EncryptionKey } from "@api/model/EncryptionKey";
import { type LKRPV2Error } from "@api/model/Errors";
import { type StreamPath } from "@api/model/StreamPath";

export interface LedgerKeyringProtocolV2 {
  authenticate: () => AuthenticateDAReturnType;

  createTree: () => CreateTreeDAReturnType;

  addMembers: (input: AddMembersDAInput) => AddMembersDAReturnType;

  removeMembers: (input: RemoveMembersDAInput) => RemoveMembersDAReturnType;

  closeStream: (input: CloseStreamDAInput) => CloseStreamDAReturnType;

  deleteTree: () => DeleteTreeDAReturnType;

  getMembers: (input: GetMembersDAInput) => GetMembersDAReturnType;

  requestMembership: (
    input: RequestMembershipDAInput,
  ) => RequestMembershipDAReturnType;

  acceptMembershipRequest: (
    input: AcceptMembershipRequestDAInput,
  ) => AcceptMembershipRequestDAReturnType;

  getEncryptionKey: (input: {
    streamPath: StreamPath;
  }) => Promise<DmkResult<EncryptionKey, LKRPV2Error>>;
}
