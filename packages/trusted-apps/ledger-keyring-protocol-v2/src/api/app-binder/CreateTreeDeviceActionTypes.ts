import { type LKRPV2DAReturnType } from "@api/app-binder/LKRPV2DeviceActionTypes";

export type CreateTreeDAOutput = {
  readonly rootId: string;
};

export const createTreeDAStateSteps = Object.freeze({
  CREATE_TREE: "lkrp.v2.steps.createTree",
} as const);

export type CreateTreeDAStateStep =
  (typeof createTreeDAStateSteps)[keyof typeof createTreeDAStateSteps];

export type CreateTreeDAReturnType = LKRPV2DAReturnType<
  CreateTreeDAOutput,
  CreateTreeDAStateStep
>;
