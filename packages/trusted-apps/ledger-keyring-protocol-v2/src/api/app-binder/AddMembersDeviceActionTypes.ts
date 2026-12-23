import { type LKRPV2DAReturnType } from "@api/app-binder/LKRPV2DeviceActionTypes";
import { type NewMember } from "@api/model/Member";
import { type StreamPath } from "@api/model/StreamPath";

export type AddMembersDAInput = {
  readonly streamPath: StreamPath;
  readonly members: NewMember[];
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
