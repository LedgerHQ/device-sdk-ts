import { type LKRPV2DAReturnType } from "@api/app-binder/LKRPV2DeviceActionTypes";
import { type JWT } from "@api/model/JWT";
import { type Fingerprint } from "@api/model/Member";

export type RemoveMembersDAInput = {
  readonly memberIds: Fingerprint[];
  readonly jwt?: JWT;
};

export type RemoveMembersDAOutput = void;

export const removeMembersDAStateSteps = Object.freeze({
  REMOVE_MEMBERS: "lkrp.v2.steps.removeMembers",
} as const);

export type RemoveMembersDAStateStep =
  (typeof removeMembersDAStateSteps)[keyof typeof removeMembersDAStateSteps];

export type RemoveMembersDAReturnType = LKRPV2DAReturnType<
  RemoveMembersDAOutput,
  RemoveMembersDAStateStep
>;
