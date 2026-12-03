import { type LKRPV2DAReturnType } from "@api/app-binder/LKRPV2DeviceActionTypes";

export type CreateTrustchainDAInput = {
  readonly path: string;
};

export type CreateTrustchainDAOutput = {
  readonly rootId: string;
};

export const createTrustchainDAStateSteps = Object.freeze({
  CREATE_TRUSTCHAIN: "lkrp.v2.steps.createTrustchain",
} as const);

export type CreateTrustchainDAStateStep =
  (typeof createTrustchainDAStateSteps)[keyof typeof createTrustchainDAStateSteps];

export type CreateTrustchainDAReturnType = LKRPV2DAReturnType<
  CreateTrustchainDAOutput,
  CreateTrustchainDAStateStep
>;
