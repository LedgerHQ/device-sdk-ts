import { type LKRPV2DAReturnType } from "@api/app-binder/LKRPV2DeviceActionTypes";
import {
  type PairingChannel,
  type PairingDACommonState,
  pairingDAStateSteps,
} from "@api/app-binder/PairingDeviceActionTypes";
import { type StreamPath } from "@api/model/StreamPath";

/**
 * The requester adds its own key pair, which the kit already holds. A member
 * adds other keys later with `addMembers`.
 */
export type RequestMembershipDAInput = {
  readonly channel: PairingChannel;
  readonly streamPath: StreamPath;
  readonly name: string;
  readonly permissions: number;
};

export type RequestMembershipDAOutput = {
  readonly rootId: string;
};

export const requestMembershipDAStateSteps = Object.freeze({
  ...pairingDAStateSteps,
  VERIFY_MEMBERSHIP: "lkrp.v2.steps.pairing.verifyMembership",
} as const);

export type RequestMembershipDAStateStep =
  (typeof requestMembershipDAStateSteps)[keyof typeof requestMembershipDAStateSteps];

export type RequestMembershipDAState =
  | PairingDACommonState
  | { readonly step: typeof requestMembershipDAStateSteps.VERIFY_MEMBERSHIP };

export type RequestMembershipDAReturnType = LKRPV2DAReturnType<
  RequestMembershipDAOutput,
  RequestMembershipDAStateStep,
  RequestMembershipDAState
>;
