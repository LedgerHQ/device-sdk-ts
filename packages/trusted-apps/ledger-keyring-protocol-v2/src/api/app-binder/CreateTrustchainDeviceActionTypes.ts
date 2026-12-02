import { type LKRPV2DAReturnType } from "@api/app-binder/LKRPV2DeviceActionTypes";
import { type JWT } from "@api/model/JWT";

export type CreateTrustchainDAInput = {
  readonly path: string;
  readonly jwt?: JWT;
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
