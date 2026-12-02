import { type LKRPV2DAReturnType } from "@api/app-binder/LKRPV2DeviceActionTypes";
import { type JWT } from "@api/model/JWT";

export type DeleteTrustchainDAInput = {
  readonly jwt?: JWT;
};

export type DeleteTrustchainDAOutput = void;

export const deleteTrustchainDAStateSteps = Object.freeze({
  DELETE_TRUSTCHAIN: "lkrp.v2.steps.deleteTrustchain",
} as const);

export type DeleteTrustchainDAStateStep =
  (typeof deleteTrustchainDAStateSteps)[keyof typeof deleteTrustchainDAStateSteps];

export type DeleteTrustchainDAReturnType = LKRPV2DAReturnType<
  DeleteTrustchainDAOutput,
  DeleteTrustchainDAStateStep
>;
