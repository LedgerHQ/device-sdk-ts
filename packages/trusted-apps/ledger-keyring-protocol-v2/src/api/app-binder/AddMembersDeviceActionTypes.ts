import { type LKRPV2DAReturnType } from "@api/app-binder/LKRPV2DeviceActionTypes";
import { type JWT } from "@api/model/JWT";
import { type NewMember } from "@api/model/Member";

export type AddMembersDAInput = {
  readonly members: NewMember[];
  readonly jwt?: JWT;
};

export type AddMembersDAOutput = void;

export const addMembersDAStateSteps = Object.freeze({
  ADD_MEMBERS: "lkrp.v2.steps.addMembers",
} as const);

export type AddMembersDAStateStep =
  (typeof addMembersDAStateSteps)[keyof typeof addMembersDAStateSteps];

export type AddMembersDAReturnType = LKRPV2DAReturnType<
  AddMembersDAOutput,
  AddMembersDAStateStep
>;
