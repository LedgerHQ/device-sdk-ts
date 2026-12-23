import { type LKRPV2DAReturnType } from "@api/app-binder/LKRPV2DeviceActionTypes";
import { type Member } from "@api/model/Member";
import { type StreamPath } from "@api/model/StreamPath";

export type GetMembersDAInput = {
  readonly streamPath: StreamPath;
};

export type GetMembersDAOutput = Member[];

export const getMembersDAStateSteps = Object.freeze({
  GET_MEMBERS: "lkrp.v2.steps.getMembers",
} as const);

export type GetMembersDAStateStep =
  (typeof getMembersDAStateSteps)[keyof typeof getMembersDAStateSteps];

export type GetMembersDAReturnType = LKRPV2DAReturnType<
  GetMembersDAOutput,
  GetMembersDAStateStep
>;
