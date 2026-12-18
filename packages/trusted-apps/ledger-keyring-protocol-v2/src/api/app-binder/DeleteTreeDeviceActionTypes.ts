import { type LKRPV2DAReturnType } from "@api/app-binder/LKRPV2DeviceActionTypes";

export type DeleteTreeDAOutput = void;

export const deleteTreeDAStateSteps = Object.freeze({
  DELETE_TREE: "lkrp.v2.steps.deleteTree",
} as const);

export type DeleteTreeDAStateStep =
  (typeof deleteTreeDAStateSteps)[keyof typeof deleteTreeDAStateSteps];

export type DeleteTreeDAReturnType = LKRPV2DAReturnType<
  DeleteTreeDAOutput,
  DeleteTreeDAStateStep
>;
