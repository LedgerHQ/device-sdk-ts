/**
 * Structured PCZT (Partially Constructed Zcash Transaction) input for
 * Orchard shielded signing.
 *
 * The shapes mirror, field-for-field, the compact PCZT subset the device
 * parses (see `LedgerHQ/app-zcash` `docs/PCZT_APDU.md`, branch `develop`).
 * The host (zcash-utils) builds the PCZT and hands these structures to the
 * signer, which serializes them into the `PCZT_*` APDU stream. All multi-byte
 * integer fields are encoded little-endian on the wire, except derivation-path
 * components, which use the standard big-endian `Bip32Path` encoding.
 */

/** PCZT header `common::Global` fields, sent once in `PCZT_HEADER`. */
export type PcztGlobal = {
  /** Transaction version (V5 = 5, V6 = 6). */
  txVersion: number;
  versionGroupId: number;
  consensusBranchId: number;
  /** `fallback_lock_time Option<u32>`; `null` encodes the absent tag. */
  fallbackLockTime: number | null;
  expiryHeight: number;
  /** BIP44 coin type (133 mainnet, 1 testnet). */
  coinType: number;
  txModifiable: number;
};

/** A `bip32_derivation` entry for a transparent input/output. */
export type PcztBip32Derivation = {
  signingPath: string;
  /** Compressed secp256k1 public key, 33 bytes. */
  pubkey: Uint8Array;
  /** ZIP-32 seed fingerprint, 32 bytes. Defaults to 32 zero bytes if omitted. */
  seedFingerprint?: Uint8Array;
};

/** A single `transparent::Input`. */
export type PcztTransparentInput = {
  /** Previous output txid, 32 bytes. */
  prevoutTxid: Uint8Array;
  prevoutIndex: number;
  /** `sequence Option<u32>`; `null` encodes the absent tag. */
  sequence: number | null;
  /** Input value in zatoshis. */
  value: bigint;
  scriptPubKey: Uint8Array;
  /** Must be `SIGHASH_ALL` (`0x01`). */
  sighashType: number;
  derivation: PcztBip32Derivation;
};

/** Receiver typecodes of a unified address (ZIP 316). */
export const PCZT_RECEIVER_TYPECODE = {
  P2PKH: 0x00,
  P2SH: 0x01,
  SAPLING: 0x02,
  ORCHARD: 0x03,
} as const;

/**
 * One receiver of the unified address the user entered.
 *
 * `receiver` has the fixed length of its typecode: 20 bytes for P2PKH and P2SH,
 * 43 bytes for Sapling and Orchard.
 */
export type PcztUserAddressReceiver = {
  /** One of {@link PCZT_RECEIVER_TYPECODE}. */
  typecode: number;
  receiver: Uint8Array;
};

/*
 * `userAddressReceivers` (on the three output types below) holds the receivers
 * of the unified address the user entered, other than the one the output pays.
 * The device inserts the paid receiver itself and shows the whole address.
 *
 * - They are sent only to Zcash app 3.11.0 or later, and silently omitted for
 *   an older app, which then shows its fallback display.
 * - Items are in strictly ascending typecode order; P2PKH and P2SH are never
 *   both present.
 * - Shielded actions accept P2PKH, P2SH and Sapling. An empty list means the
 *   user entered an Orchard-only address.
 * - A transparent output accepts Sapling and Orchard, and the list is never
 *   empty. It is never allowed on a transparent change output (one that
 *   carries a `derivation`).
 * - `null`, `undefined` and absent are equivalent: nothing is sent.
 * - An invalid list is rejected before any APDU is sent.
 */

/** A single `transparent::Output`. */
export type PcztTransparentOutput = {
  /** Output value in zatoshis. */
  value: bigint;
  scriptPubKey: Uint8Array;
  /** Optional `bip32_derivation` (entry count `0` or `1`). */
  derivation?: PcztBip32Derivation | null;
  /** Receivers of the unified address the user entered (see above). */
  userAddressReceivers?: PcztUserAddressReceiver[] | null;
};

/**
 * The PCZT output `zip32_derivation`: the ZIP 32 path of an output paying an
 * account of the same seed as the spend. The signer checks it against the spend
 * side and sends only the account index to the device.
 */
export type PcztZip32Derivation = {
  /** Hardened path `32'/<coin type>'/<account>'`; the account is at most 100. */
  path: string;
  /** ZIP-32 seed fingerprint, 32 bytes. Defaults to 32 zero bytes if omitted. */
  seedFingerprint?: Uint8Array;
};

/** A single `orchard::Action` (spend + output halves). */
export type PcztOrchardAction = {
  /** Value commitment, 32 bytes. */
  cvNet: Uint8Array;
  /** Spend nullifier, 32 bytes. */
  nullifier: Uint8Array;
  /** Randomized verification key, 32 bytes. */
  rk: Uint8Array;
  /** Raw Orchard payment address of the spent note, 43 bytes. */
  spendRecipient: Uint8Array;
  /** Spent-note value in zatoshis. */
  spendValue: bigint;
  /** Spend rho (ρ), 32 bytes. */
  spendRho: Uint8Array;
  /** Spend rseed, 32 bytes. */
  spendRseed: Uint8Array;
  /**
   * Spend-authorization randomizer (Pallas scalar), 32 bytes. Host-supplied:
   * carried to the device, never returned.
   */
  alpha: Uint8Array;
  /** ZIP-32 derivation path of the signing key. */
  signingPath: string;
  /** ZIP-32 seed fingerprint, 32 bytes. Defaults to 32 zero bytes if omitted. */
  seedFingerprint?: Uint8Array;
  /** Note commitment x-coordinate, 32 bytes. */
  cmx: Uint8Array;
  /** Ephemeral key, 32 bytes. */
  ephemeralKey: Uint8Array;
  encCiphertext: Uint8Array;
  outCiphertext: Uint8Array;
  /** Raw Orchard payment address of the output note, 43 bytes. */
  recipient: Uint8Array;
  /** Output-note value in zatoshis. */
  value: bigint;
  /** Output rseed, 32 bytes. */
  rseed: Uint8Array;
  /** Randomized commitment value, 32 bytes (required by the device). */
  rcv: Uint8Array;
  /** Receivers of the unified address the user entered (see above). */
  userAddressReceivers?: PcztUserAddressReceiver[] | null;
  /**
   * Declares the account of the same seed the output pays. Sent to the device
   * only when set, and only to Zcash app 3.10.0 or later; omitted (or `null`)
   * leaves the serialization unchanged. When set, `userAddressReceivers` is
   * sent beside it from Zcash app 3.11.3, and dropped for an older app, which
   * refuses both on one output.
   */
  outputZip32Derivation?: PcztZip32Derivation | null;
};

/** The Orchard action bundle plus its trailer. */
export type PcztOrchardBundle = {
  actions: PcztOrchardAction[];
  flags: number;
  /** Net value balance in zatoshis (signed). */
  valueBalance: bigint;
  /** Orchard commitment-tree anchor, 32 bytes. */
  anchor: Uint8Array;
};

/** A single Ironwood action (NU6.3, V6 transactions). Wire format mirrors
 * `orchard::Action` with the addition of a 1-byte `note_plaintext_version`
 * field (PCZT v2). */
export type PcztIronwoodAction = {
  /** Value commitment, 32 bytes. */
  cvNet: Uint8Array;
  /** Spend nullifier, 32 bytes. */
  nullifier: Uint8Array;
  /** Randomized verification key, 32 bytes. */
  rk: Uint8Array;
  /** Raw Orchard payment address of the spent note, 43 bytes. */
  spendRecipient: Uint8Array;
  /** Spent-note value in zatoshis. */
  spendValue: bigint;
  /** Spend rho (ρ), 32 bytes. */
  spendRho: Uint8Array;
  /** Spend rseed, 32 bytes. */
  spendRseed: Uint8Array;
  /**
   * Spend-authorization randomizer (Pallas scalar), 32 bytes. Host-supplied:
   * carried to the device, never returned.
   */
  alpha: Uint8Array;
  /** ZIP-32 derivation path of the signing key. */
  signingPath: string;
  /** ZIP-32 seed fingerprint, 32 bytes. Defaults to 32 zero bytes if omitted. */
  seedFingerprint?: Uint8Array;
  /** Note commitment x-coordinate, 32 bytes. */
  cmx: Uint8Array;
  /** Ephemeral key, 32 bytes. */
  ephemeralKey: Uint8Array;
  encCiphertext: Uint8Array;
  outCiphertext: Uint8Array;
  /** Raw Orchard payment address of the output note, 43 bytes. */
  recipient: Uint8Array;
  /** Output-note value in zatoshis. */
  value: bigint;
  /** Output rseed, 32 bytes. */
  rseed: Uint8Array;
  /** Randomized commitment value, 32 bytes (required by the device). */
  rcv: Uint8Array;
  /**
   * Declares the account of the same seed the output pays. Sent to the device
   * only when set, and only to Zcash app 3.10.0 or later; omitted (or `null`)
   * leaves the serialization unchanged. When set, `userAddressReceivers` is
   * sent beside it from Zcash app 3.11.3, and dropped for an older app, which
   * refuses both on one output.
   */
  outputZip32Derivation?: PcztZip32Derivation | null;
  /**
   * Note-plaintext version (PCZT v2), 1 byte. `0x03` for Ironwood notes.
   * Carried to the device; required for PCZT v2 parsing.
   */
  notePlaintextVersion: number;
  /** Receivers of the unified address the user entered (see above). */
  userAddressReceivers?: PcztUserAddressReceiver[] | null;
};

/** The Ironwood action bundle plus its trailer (V6 transactions only). */
export type PcztIronwoodBundle = {
  actions: PcztIronwoodAction[];
  flags: number;
  /** Net value balance in zatoshis (signed). */
  valueBalance: bigint;
  /** Ironwood commitment-tree anchor, 32 bytes. */
  anchor: Uint8Array;
};

/**
 * Full structured PCZT to sign. The transparent sections are always streamed
 * (count `0` when empty); `orchardBundle` may be `null`, treated as an empty
 * Orchard bundle. `ironwoodBundle` is only present for V6 transactions.
 */
export type PcztTransaction = {
  global: PcztGlobal;
  transparentInputs: PcztTransparentInput[];
  transparentOutputs: PcztTransparentOutput[];
  orchardBundle: PcztOrchardBundle | null;
  /** V6 Ironwood bundle; absent or `null` for V5 transactions. */
  ironwoodBundle?: PcztIronwoodBundle | null;
};
