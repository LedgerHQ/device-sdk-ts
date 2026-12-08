import { ByteArrayBuilder } from "@ledgerhq/device-management-kit";
import { DerivationPathUtils } from "@ledgerhq/signer-utils";

import {
  type PcztBip32Derivation,
  type PcztGlobal,
  type PcztIronwoodBundle,
  type PcztOrchardBundle,
  type PcztTransparentInput,
  type PcztTransparentOutput,
} from "@api/model/PcztTransaction";
import {
  PCZT_MAX_PACKET_SIZE,
  PCZT_P1,
  PCZT_P2,
} from "@internal/app-binder/command/utils/apduHeaderUtils";
import { createVarint } from "@internal/app-binder/command/utils/legacyTransactionUtils";
import { concatUint8Arrays } from "@internal/utils/concatUint8Arrays";

/**
 * Byte-exact serialization of the compact PCZT subset the device parses.
 *
 * The field order, sizes and endianness mirror `LedgerHQ/app-zcash`
 * (branch `develop`) `src/parser/pczt/{common,transparent,orchard}.rs` and the
 * `docs/PCZT_APDU.md` contract. PCZT integer fields are little-endian;
 * derivation-path components use the standard big-endian `Bip32Path` encoding.
 *
 * Each `serialize*` function returns the ordered list of *logical* packet
 * payloads for one `PCZT_*` command. The task frames them into APDUs with
 * {@link pcztP1}/{@link pcztP2}. Every logical packet is at most
 * {@link PCZT_MAX_PACKET_SIZE} bytes; large `Vec<u8>` fields (script,
 * ciphertext) are pre-split here.
 */

/** Default ZIP-32 seed fingerprint when the PCZT omits one (32 zero bytes). */
const DEFAULT_SEED_FINGERPRINT = new Uint8Array(32);

/** Output extension tag: the ZIP 32 account of the same seed the output pays. */
const OUTPUT_EXTENSION_ACCOUNT_TAG = 0x01;

/** Output extension tag: receivers of the unified address the user entered. */
export const OUTPUT_EXTENSION_USER_ADDRESS_TAG = 0x02;

/** One entry of an output extension block: `tag u8 · len u8 · value[len]`. */
export const outputExtension = (tag: number, value: Uint8Array): Uint8Array =>
  concatUint8Arrays(Uint8Array.of(tag, value.length), value);

/** Account extension value: the account index, little-endian `u32`. */
const accountExtensionValue = (account: number): Uint8Array => {
  const builder = new ByteArrayBuilder();
  builder.add32BitUIntToData(account, false);
  return builder.build();
};

/**
 * Packets of one output list, and for each output the index (in `packets`) of
 * its last packet: the transparent `bip32_derivation` packet or the shielded
 * output metadata packet. This is where the device answers for the output.
 */
export type SerializedOutputs = {
  packets: Uint8Array[];
  lastPacketIndices: number[];
};

/**
 * Output extensions of a shielded bundle, one entry per action (`undefined` =
 * none). Resolved and validated by the caller, never read off the actions.
 */
export type ShieldedOutputExtensions = {
  /** ZIP 32 account each action's output pays (tag `0x01`). */
  accounts?: readonly (number | undefined)[];
  /** Encoded user address receivers of each action (tag `0x02`). */
  userAddresses?: readonly (Uint8Array | undefined)[];
};

/** `path_len u8` followed by big-endian `u32` path components. */
const packDerivationPath = (path: string): Uint8Array => {
  const components = DerivationPathUtils.splitPath(path);
  const builder = new ByteArrayBuilder();
  builder.add8BitUIntToData(components.length);
  components.forEach((component) => builder.add32BitUIntToData(component));
  return builder.build();
};

/** `Option<u32>`: tag `0x00` (absent) or `0x01` + little-endian `u32`. */
const optionalU32 = (value: number | null): Uint8Array => {
  if (value === null) {
    return Uint8Array.of(0x00);
  }
  const builder = new ByteArrayBuilder();
  builder.add8BitUIntToData(0x01);
  builder.add32BitUIntToData(value, false);
  return builder.build();
};

/**
 * A `bip32_derivation` packet:
 * - CompactSize entry count (`0` when absent, else `1`)
 * - if present: compressed pubkey `[33]` + seed fingerprint `[32]` + `Bip32Path`
 */
const bip32DerivationPacket = (
  derivation: PcztBip32Derivation | null | undefined,
): Uint8Array => {
  if (!derivation) {
    return createVarint(0);
  }
  return concatUint8Arrays(
    createVarint(1),
    derivation.pubkey,
    derivation.seedFingerprint ?? DEFAULT_SEED_FINGERPRINT,
    packDerivationPath(derivation.signingPath),
  );
};

/** A `zip32_derivation` packet: seed fingerprint `[32]` + `Bip32Path` (no count). */
const zip32DerivationPacket = (
  signingPath: string,
  seedFingerprint?: Uint8Array,
): Uint8Array =>
  concatUint8Arrays(
    seedFingerprint ?? DEFAULT_SEED_FINGERPRINT,
    packDerivationPath(signingPath),
  );

/**
 * A length-prefixed `Vec<u8>` field, split into ≤ {@link PCZT_MAX_PACKET_SIZE}
 * packets: first packet is `CompactSize length + bytes`, continuations are
 * bytes only.
 */
const fieldPackets = (field: Uint8Array): Uint8Array[] =>
  splitIntoPackets(concatUint8Arrays(createVarint(field.length), field));

/** Split a logical payload into ≤ {@link PCZT_MAX_PACKET_SIZE} byte packets. */
const splitIntoPackets = (payload: Uint8Array): Uint8Array[] => {
  if (payload.length <= PCZT_MAX_PACKET_SIZE) {
    return [payload];
  }
  const packets: Uint8Array[] = [];
  for (
    let offset = 0;
    offset < payload.length;
    offset += PCZT_MAX_PACKET_SIZE
  ) {
    packets.push(payload.subarray(offset, offset + PCZT_MAX_PACKET_SIZE));
  }
  return packets;
};

/** `PCZT_HEADER` payload: magic, PCZT version, then `common::Global`. */
export const serializePcztHeader = (global: PcztGlobal): Uint8Array => {
  const builder = new ByteArrayBuilder();
  builder.addBufferToData(Uint8Array.of(0x50, 0x43, 0x5a, 0x54)); // "PCZT"
  // PCZT version: 2 for V6 (Ironwood), 1 for V5. The device rejects mismatches
  // in `parse_pczt_header` (app-zcash `src/parser/pczt.rs`).
  builder.add32BitUIntToData(global.txVersion >= 6 ? 2 : 1, false);
  builder.add32BitUIntToData(global.txVersion, false);
  builder.add32BitUIntToData(global.versionGroupId, false);
  builder.add32BitUIntToData(global.consensusBranchId, false);
  builder.addBufferToData(optionalU32(global.fallbackLockTime));
  builder.add32BitUIntToData(global.expiryHeight, false);
  builder.add32BitUIntToData(global.coinType, false);
  builder.add8BitUIntToData(global.txModifiable);
  return builder.build();
};

/** `PCZT_TRANSPARENT_INPUT` packet sequence. */
export const serializeTransparentInputs = (
  inputs: PcztTransparentInput[],
): Uint8Array[] => {
  const packets: Uint8Array[] = [createVarint(inputs.length)];

  for (const input of inputs) {
    const small = new ByteArrayBuilder();
    small.addBufferToData(input.prevoutTxid);
    small.add32BitUIntToData(input.prevoutIndex, false);
    small.addBufferToData(optionalU32(input.sequence));
    small.add64BitUIntToData(input.value, false);
    packets.push(small.build());

    packets.push(...fieldPackets(input.scriptPubKey));

    packets.push(
      concatUint8Arrays(
        Uint8Array.of(input.sighashType),
        bip32DerivationPacket(input.derivation),
      ),
    );
  }

  return packets;
};

/** `PCZT_TRANSPARENT_OUTPUT` packet sequence. */
export const serializeTransparentOutputs = (
  outputs: PcztTransparentOutput[],
  userAddresses?: (Uint8Array | undefined)[],
): Uint8Array[] =>
  serializeTransparentOutputsIndexed(outputs, userAddresses).packets;

/** Same as {@link serializeTransparentOutputs}, with each output's last packet index. */
export const serializeTransparentOutputsIndexed = (
  outputs: PcztTransparentOutput[],
  userAddresses?: (Uint8Array | undefined)[],
): SerializedOutputs => {
  const packets: Uint8Array[] = [createVarint(outputs.length)];
  const lastPacketIndices: number[] = [];

  for (let i = 0; i < outputs.length; i += 1) {
    const output = outputs[i]!;
    const value = new ByteArrayBuilder();
    value.add64BitUIntToData(output.value, false);
    packets.push(value.build());

    packets.push(...fieldPackets(output.scriptPubKey));

    // The extension is passed explicitly, never read off the public object.
    // It follows a zero-count derivation: nothing may follow a derivation.
    const userAddress = userAddresses?.[i];
    packets.push(
      userAddress === undefined
        ? bip32DerivationPacket(output.derivation)
        : concatUint8Arrays(
            bip32DerivationPacket(output.derivation),
            outputExtension(OUTPUT_EXTENSION_USER_ADDRESS_TAG, userAddress),
          ),
    );
    lastPacketIndices.push(packets.length - 1);
  }

  return { packets, lastPacketIndices };
};

// Shared serializer for Orchard/Ironwood bundles. Both pools share a common
// base wire layout per `docs/PCZT_APDU.md`; only the INS code at the call site
// differs. The trailer is only emitted when action count > 0.
//
// Structural-identity invariant (ZIP 229 §3.2): `PcztIronwoodAction` and
// `PcztOrchardAction` share the same base wire layout. TypeScript's structural
// typing makes the shared fields mutually assignable, so the compiler will NOT
// warn if one type is accidentally used in place of the other. Ironwood-only
// additions (e.g. `notePlaintextVersion`, added for PCZT v2) are serialized
// via `'<field>' in action` guards below — any future Ironwood-only field
// requires the same treatment or the omission will be silent. The output
// extensions are the opposite: they are passed in `extensions`, never read off
// the action, and go after `rcv` (Orchard) or after `notePlaintextVersion`
// (Ironwood). The device refuses tags `0x01` and `0x02` on one output, so an
// action declaring an account carries tag `0x01` only.
const serializeShieldedActions = (
  bundle: PcztOrchardBundle | PcztIronwoodBundle,
  extensions: ShieldedOutputExtensions = {},
): SerializedOutputs => {
  const packets: Uint8Array[] = [createVarint(bundle.actions.length)];
  const lastPacketIndices: number[] = [];

  // No trailer when there are zero actions: this is *not* a missing field. The
  // device parser finalizes the bundle the moment it reads a count of 0 and
  // never reads flags/value_sum/anchor. Emitting a trailer here would leave
  // unexpected bytes and fail the parser's group-end check.
  if (bundle.actions.length === 0) {
    return { packets, lastPacketIndices };
  }

  for (let i = 0; i < bundle.actions.length; i += 1) {
    const action = bundle.actions[i]!;
    const spend = new ByteArrayBuilder();
    spend.addBufferToData(action.cvNet);
    spend.addBufferToData(action.nullifier);
    spend.addBufferToData(action.rk);
    spend.addBufferToData(action.spendRecipient);
    spend.add64BitUIntToData(action.spendValue, false);
    spend.addBufferToData(action.spendRho);
    spend.addBufferToData(action.spendRseed);
    spend.addBufferToData(action.alpha);
    packets.push(spend.build());

    packets.push(
      zip32DerivationPacket(action.signingPath, action.seedFingerprint),
    );

    packets.push(concatUint8Arrays(action.cmx, action.ephemeralKey));

    packets.push(...fieldPackets(action.encCiphertext));
    packets.push(...fieldPackets(action.outCiphertext));

    const metadata = new ByteArrayBuilder();
    metadata.addBufferToData(action.recipient);
    metadata.add64BitUIntToData(action.value, false);
    metadata.addBufferToData(action.rseed);
    metadata.addBufferToData(action.rcv);
    // PCZT v2 addition: present on Ironwood actions, absent on Orchard actions.
    if ("notePlaintextVersion" in action) {
      metadata.add8BitUIntToData(
        (action as { notePlaintextVersion: number }).notePlaintextVersion,
      );
    }
    const account = extensions.accounts?.[i];
    const userAddress = extensions.userAddresses?.[i];
    if (account !== undefined) {
      metadata.addBufferToData(
        outputExtension(
          OUTPUT_EXTENSION_ACCOUNT_TAG,
          accountExtensionValue(account),
        ),
      );
    } else if (userAddress !== undefined) {
      metadata.addBufferToData(
        outputExtension(OUTPUT_EXTENSION_USER_ADDRESS_TAG, userAddress),
      );
    }
    packets.push(metadata.build());
    lastPacketIndices.push(packets.length - 1);
  }

  const trailer = new ByteArrayBuilder();
  const valueBalance = bundle.valueBalance;
  trailer.add8BitUIntToData(bundle.flags);
  trailer.add64BitUIntToData(
    valueBalance < 0n ? -valueBalance : valueBalance,
    false,
  );
  trailer.add8BitUIntToData(valueBalance < 0n ? 1 : 0);
  trailer.addBufferToData(bundle.anchor);
  packets.push(trailer.build());

  return { packets, lastPacketIndices };
};

/**
 * `PCZT_ORCHARD_ACTION` packet sequence (including the trailer when action count > 0).
 * `extensions` holds the resolved output extensions of each action.
 */
export const serializeOrchardActions = (
  bundle: PcztOrchardBundle,
  extensions?: ShieldedOutputExtensions,
): Uint8Array[] => serializeShieldedActions(bundle, extensions).packets;

/** Same as {@link serializeOrchardActions}, with each action's metadata packet index. */
export const serializeOrchardActionsIndexed = (
  bundle: PcztOrchardBundle,
  extensions?: ShieldedOutputExtensions,
): SerializedOutputs => serializeShieldedActions(bundle, extensions);

/**
 * `PCZT_IRONWOOD_ACTION` packet sequence (including the trailer when action count > 0).
 *
 * The wire format is byte-identical to Orchard; only the INS code differs.
 * Mirrors `LedgerHQ/app-zcash` `src/parser/pczt/orchard.rs` on the
 * `feat/zcash-integration/ironwood` branch.
 */
export const serializeIronwoodActions = (
  bundle: PcztIronwoodBundle,
  extensions?: ShieldedOutputExtensions,
): Uint8Array[] => serializeShieldedActions(bundle, extensions).packets;

/** Same as {@link serializeIronwoodActions}, with each action's metadata packet index. */
export const serializeIronwoodActionsIndexed = (
  bundle: PcztIronwoodBundle,
  extensions?: ShieldedOutputExtensions,
): SerializedOutputs => serializeShieldedActions(bundle, extensions);

/**
 * P1 framing for packet `index` of a `total`-packet command:
 * `FIRST` for the first (or only) packet, `LAST` for the last, else `NEXT`.
 *
 * A one-packet command (e.g. an empty section's count-0 packet) resolves to
 * `FIRST`, never `LAST` — this is correct, not a missed case. `docs/PCZT_APDU.md`
 * states "A one-packet command uses P1_FIRST", and the device only runs its
 * "ended before all parsed" completeness check when the `LAST` flag is set
 * (`app-zcash` `src/handlers/pczt.rs`), so a lone `FIRST` packet is accepted.
 */
export const pcztP1 = (index: number, total: number): number => {
  // `index === 0` is taken before the `index === total - 1` branch, so the
  // single-packet case (index 0, total 1) intentionally returns FIRST.
  if (index === 0) {
    return PCZT_P1.FIRST;
  }
  if (index === total - 1) {
    return PCZT_P1.LAST;
  }
  return PCZT_P1.NEXT;
};

/**
 * P2 framing: `FINISHED` only on the last packet of the final bundle command,
 * otherwise `CONTINUE`.
 */
export const pcztP2 = (
  index: number,
  total: number,
  finished: boolean,
): number =>
  finished && index === total - 1 ? PCZT_P2.FINISHED : PCZT_P2.CONTINUE;
