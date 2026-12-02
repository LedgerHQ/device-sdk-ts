import { type LKRPV2DAReturnType } from "@api/app-binder/LKRPV2DeviceActionTypes";
import { type JWT } from "@api/model/JWT";

export type AuthenticateDAInput = {
  readonly jwt?: JWT;
};

export type AuthenticateDAOutput = {
  readonly jwt: JWT;
  readonly rootId: string;
};

export const authenticateDAStateSteps = Object.freeze({
  AUTHENTICATE: "lkrp.v2.steps.authenticate",
} as const);

export type AuthenticateDAStateStep =
  (typeof authenticateDAStateSteps)[keyof typeof authenticateDAStateSteps];

export type AuthenticateDAReturnType = LKRPV2DAReturnType<
  AuthenticateDAOutput,
  AuthenticateDAStateStep
>;
