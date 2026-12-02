import { type LKRPV2DAReturnType } from "@api/app-binder/LKRPV2DeviceActionTypes";
import { type JWT } from "@api/model/JWT";

export type CloseStreamDAInput = {
  readonly jwt?: JWT;
};

export type CloseStreamDAOutput = void;

export const closeStreamDAStateSteps = Object.freeze({
  CLOSE_STREAM: "lkrp.v2.steps.closeStream",
} as const);

export type CloseStreamDAStateStep =
  (typeof closeStreamDAStateSteps)[keyof typeof closeStreamDAStateSteps];

export type CloseStreamDAReturnType = LKRPV2DAReturnType<
  CloseStreamDAOutput,
  CloseStreamDAStateStep
>;
