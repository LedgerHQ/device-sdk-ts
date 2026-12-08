import { type LKRPV2DAReturnType } from "@api/app-binder/LKRPV2DeviceActionTypes";
import {
  type PairingChannel,
  type PairingDACommonState,
  pairingDAStateSteps,
} from "@api/app-binder/PairingDeviceActionTypes";
import { type Member } from "@api/model/Member";
import { type StreamPath } from "@api/model/StreamPath";

/**
 * The approver must have write access to `streamPath`. It refuses a request
 * for another stream.
 */
export type AcceptMembershipRequestDAInput = {
  readonly channel: PairingChannel;
  readonly streamPath: StreamPath;
};

export type AcceptMembershipRequestDAOutput = {
  readonly member: Member;
};

/** The membership that the requester asks for, as the approver sees it. */
export type MembershipRequest = {
  readonly name: string;
  readonly permissions: number;
  readonly streamPath: StreamPath;
};

export const acceptMembershipRequestDAStateSteps = Object.freeze({
  ...pairingDAStateSteps,
  APPROVE_REQUEST: "lkrp.v2.steps.pairing.approveRequest",
  PUSHING: "lkrp.v2.steps.pairing.pushing",
} as const);

export type AcceptMembershipRequestDAStateStep =
  (typeof acceptMembershipRequestDAStateSteps)[keyof typeof acceptMembershipRequestDAStateSteps];

export type AcceptMembershipRequestDAState =
  | PairingDACommonState
  | {
      readonly step: typeof acceptMembershipRequestDAStateSteps.APPROVE_REQUEST;
      readonly request: MembershipRequest;
      readonly approve: () => void;
      readonly refuse: () => void;
    }
  | { readonly step: typeof acceptMembershipRequestDAStateSteps.PUSHING };

export type AcceptMembershipRequestDAReturnType = LKRPV2DAReturnType<
  AcceptMembershipRequestDAOutput,
  AcceptMembershipRequestDAStateStep,
  AcceptMembershipRequestDAState
>;
