export type LegacyTransactionInput = {
  prevout: Uint8Array;
  script: Uint8Array;
  sequence: Uint8Array;
  tree?: Uint8Array;
};

export type LegacyTransactionOutput = {
  amount: Uint8Array;
  script: Uint8Array;
};

export type LegacyTransaction = {
  version: Uint8Array;
  inputs: LegacyTransactionInput[];
  outputs?: LegacyTransactionOutput[];
  locktime?: Uint8Array;
  timestamp?: Uint8Array;
  nVersionGroupId?: Uint8Array;
  nExpiryHeight?: Uint8Array;
  extraData?: Uint8Array;
  /**
   * The branch id this transaction was signed under, as its v5 or v6 header
   * carries it. Used only when its input gives no height: a height selects the
   * branch id from the activation table instead.
   */
  consensusBranchId?: Uint8Array;
  /**
   * When set, trusted-input APDUs use these bytes (full Zcash v5 wire form)
   * instead of re-serializing from transparent `inputs` / `outputs`.
   * Use for previous transactions that include Sapling/Orchard payloads not
   * represented in `outputs` (same bytes as Ledger Wallet `splitTransaction`).
   */
  serializedPreviousTransactionOverride?: Uint8Array;
};

export type ZcashNetwork = "mainnet" | "testnet";

export type LegacyCreateTransactionArg = {
  inputs: Array<
    [
      LegacyTransaction,
      number,
      string | null | undefined,
      number | null | undefined,
      (number | null | undefined)?,
    ]
  >;
  associatedKeysets: string[];
  changePath?: string;
  outputScriptHex: string;
  lockTime?: number;
  blockHeight?: number;
  sigHashType?: number;
  additionals: string[];
  expiryHeight?: Uint8Array;
  network?: ZcashNetwork;
  /**
   * Replaces the scheduled NU8 activation height on `network` (3,685,000 on
   * mainnet, 4,726,000 on testnet). From that height, the target transaction
   * and each previous transaction are signed under the NU8 branch id. It
   * applies only when the transaction's height is known: `blockHeight` for the
   * target, the fifth element of its input for a previous transaction. It must
   * be an integer above the network's NU7 activation height. Without a height,
   * the transaction is signed under NU8, the latest scheduled upgrade.
   */
  nu8ActivationHeight?: number;
};
