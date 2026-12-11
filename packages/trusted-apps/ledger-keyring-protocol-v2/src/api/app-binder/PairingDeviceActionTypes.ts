/**
 * Where the pairing channel comes from. The side that creates the channel
 * shows the URL and the code. The side that joins it opens the URL and types
 * the code. It is independent of the role: a requester or an approver can do
 * either.
 */
export type PairingChannel =
  | { readonly type: "create" }
  | { readonly type: "join"; readonly url: string };

/** Steps of both pairing device actions. */
export const pairingDAStateSteps = Object.freeze({
  CONNECTING: "lkrp.v2.steps.pairing.connecting",
  SHOW_URL: "lkrp.v2.steps.pairing.showUrl",
  SHOW_CODE: "lkrp.v2.steps.pairing.showCode",
  ENTER_CODE: "lkrp.v2.steps.pairing.enterCode",
} as const);

/**
 * The pairing device actions are interactive: when the kit needs an answer of
 * the user, the intermediate value holds the function to call, and the input
 * holds only data. A function goes away with its state, and the kit ignores a
 * late or second call.
 *
 * The intermediate value is not plain data. Remove the functions before
 * logging it, storing it or comparing it in a snapshot.
 *
 * `requiredUserInteraction` names only actions on a device, so it stays
 * `None` while the kit waits for the app. Only `step` tells it.
 */
export type PairingDACommonState =
  | {
      readonly step: typeof pairingDAStateSteps.CONNECTING;
    }
  | {
      // channel: create
      readonly step: typeof pairingDAStateSteps.SHOW_URL;
      readonly url: string;
    }
  | {
      // channel: create
      readonly step: typeof pairingDAStateSteps.SHOW_CODE;
      readonly code: string;
    }
  | {
      // channel: join
      readonly step: typeof pairingDAStateSteps.ENTER_CODE;
      readonly digits: number;
      readonly submitCode: (code: string) => void;
    };
