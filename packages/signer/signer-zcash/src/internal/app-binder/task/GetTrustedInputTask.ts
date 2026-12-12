import {
  type CommandErrorResult,
  type DmkResult,
  DmkResultFactory,
  type InternalApi,
  isSuccessCommandResult,
} from "@ledgerhq/device-management-kit";

import {
  GetTrustedInputCommand,
  type GetTrustedInputCommandResponse,
} from "@internal/app-binder/command/GetTrustedInputCommand";
import { createVarint } from "@internal/app-binder/command/utils/legacyTransactionUtils";
import { UnsupportedV6TransactionError } from "@internal/app-binder/command/utils/UnsupportedV6TransactionError";
import { UnsupportedV7TransactionError } from "@internal/app-binder/command/utils/UnsupportedV7TransactionError";
import { type ZcashErrorCodes } from "@internal/app-binder/command/utils/zcashApplicationErrors";
import { appVersionWithoutV6Support } from "@internal/app-binder/ZcashApplicationResolver";
import { concatUint8Arrays } from "@internal/utils/concatUint8Arrays";

const MAX_APDU_DATA_LENGTH = 0xff;
const INDEX_LOOKUP_LENGTH = 4;
const FIRST_CHUNK_MAX_LENGTH = MAX_APDU_DATA_LENGTH - INDEX_LOOKUP_LENGTH;
const NEXT_CHUNK_MAX_LENGTH = MAX_APDU_DATA_LENGTH;
const UINT32_SIZE = 4;
// version | versionGroupId | consensusBranchId | lockTime | expiryHeight. A v6
// transaction reuses this header, and only its shielded section differs.
// ZIP-233 (zcash_unstable="nu7" + feature="zip-233") would append 8 bytes of
// zip233Amount here; if that activates, a v6 header no longer fits in 20 bytes and
// the shielded section lands at the wrong offset, silently misframing everything.
const HEADER_V5_SIZE = 5 * UINT32_SIZE;
// version | versionGroupId | consensusBranchId
const HEADER_V4_SIZE = 3 * UINT32_SIZE;
const HASH_SIZE = 32;
const VALUE_BALANCE_SIZE = 8;
const FLAGS_SIZE = 1;
const SIGNATURE_SIZE = 64;
const SAPLING_PROOF_SIZE = 192;
const ENC_CIPHERTEXT_COMPACT_SIZE = 52;
const ENC_CIPHERTEXT_TAG_SIZE = 16;
const MEMO_SIZE = 512;
const ENC_CIPHERTEXT_SIZE =
  ENC_CIPHERTEXT_COMPACT_SIZE + MEMO_SIZE + ENC_CIPHERTEXT_TAG_SIZE;
const OUT_CIPHERTEXT_SIZE = 80;
// SpendDescriptionV5 on chain: cv | nullifier | rk
const SAPLING_SPEND_NULLIFIER_OFFSET = HASH_SIZE;
const SAPLING_SPEND_RK_OFFSET = SAPLING_SPEND_NULLIFIER_OFFSET + HASH_SIZE;
const SAPLING_SPEND_SIZE = SAPLING_SPEND_RK_OFFSET + HASH_SIZE;
// OutputDescriptionV5 on chain: cv | cmu | ephemeralKey | encCiphertext | outCiphertext
const SAPLING_OUTPUT_CMU_OFFSET = HASH_SIZE;
const SAPLING_OUTPUT_EPHEMERAL_KEY_OFFSET =
  SAPLING_OUTPUT_CMU_OFFSET + HASH_SIZE;
const SAPLING_OUTPUT_ENC_OFFSET =
  SAPLING_OUTPUT_EPHEMERAL_KEY_OFFSET + HASH_SIZE;
const SAPLING_OUTPUT_SIZE =
  SAPLING_OUTPUT_ENC_OFFSET + ENC_CIPHERTEXT_SIZE + OUT_CIPHERTEXT_SIZE;
// OrchardAction on chain: cv | nullifier | rk | cmx | ephemeralKey | encCiphertext | outCiphertext
const ORCHARD_ACTION_NULLIFIER_OFFSET = HASH_SIZE;
const ORCHARD_ACTION_RK_OFFSET = ORCHARD_ACTION_NULLIFIER_OFFSET + HASH_SIZE;
const ORCHARD_ACTION_CMX_OFFSET = ORCHARD_ACTION_RK_OFFSET + HASH_SIZE;
const ORCHARD_ACTION_EPHEMERAL_KEY_OFFSET =
  ORCHARD_ACTION_CMX_OFFSET + HASH_SIZE;
const ORCHARD_ACTION_ENC_OFFSET =
  ORCHARD_ACTION_EPHEMERAL_KEY_OFFSET + HASH_SIZE;
const ORCHARD_ACTION_SIZE =
  ORCHARD_ACTION_ENC_OFFSET + ENC_CIPHERTEXT_SIZE + OUT_CIPHERTEXT_SIZE;
// The txid digest of a v5 Orchard bundle ends with the anchor. In a v6 transaction both
// action bundles commit to it in the authorizing digest instead, which a trusted input
// never computes, so only the flags and the value balance are streamed.
const ACTION_DIGEST_DATA_SIZE_WITHOUT_ANCHOR = FLAGS_SIZE + VALUE_BALANCE_SIZE;
const ACTION_DIGEST_DATA_SIZE_WITH_ANCHOR =
  ACTION_DIGEST_DATA_SIZE_WITHOUT_ANCHOR + HASH_SIZE;
const MEMO_CHUNK_SIZE = 128;
const SCRIPT_SIG_SEQUENCE_CHUNK_SIZE = 50;
const TX_VERSION_MASK = 0x7fffffff;
const TX_VERSION_V4 = 4;
const TX_VERSION_V5 = 5;
const TX_VERSION_V6 = 6;
const TX_VERSION_V7 = 7;
const V6_VERSION_GROUP_ID = 0xd884b698;

type GetTrustedInputTaskArgs = {
  transaction: Uint8Array;
  indexLookup?: number;
};
type GetTrustedInputTaskError = CommandErrorResult<ZcashErrorCodes>["error"];
type GetTrustedInputTaskResult = DmkResult<
  GetTrustedInputCommandResponse,
  GetTrustedInputTaskError
>;

type CompactSize = {
  value: number;
  byteLength: number;
  nextOffset: number;
};

const readUInt8 = (buffer: Uint8Array, offset: number): number => {
  ensureRange(buffer, offset, offset + 1);
  return buffer[offset] ?? 0;
};

const readUInt32LE = (buffer: Uint8Array, offset: number): number => {
  ensureRange(buffer, offset, offset + 4);
  const view = new DataView(
    buffer.buffer,
    buffer.byteOffset,
    buffer.byteLength,
  );
  return view.getUint32(offset, true);
};

const readUInt64LEAsNumber = (buffer: Uint8Array, offset: number): number => {
  ensureRange(buffer, offset, offset + 8);
  const view = new DataView(
    buffer.buffer,
    buffer.byteOffset,
    buffer.byteLength,
  );
  const low = view.getUint32(offset, true);
  const high = view.getUint32(offset + 4, true);

  return high * 2 ** 32 + low;
};

const toHexWord = (value: number): string =>
  `0x${value.toString(16).padStart(8, "0")}`;

const ensureRange = (buffer: Uint8Array, start: number, end: number): void => {
  if (start < 0 || end < start || end > buffer.length) {
    throw new Error(
      "Malformed transaction while splitting trusted input chunks",
    );
  }
};

const readCompactSize = (buffer: Uint8Array, offset: number): CompactSize => {
  const first = readUInt8(buffer, offset);

  if (first < 0xfd) {
    return {
      value: first,
      byteLength: 1,
      nextOffset: offset + 1,
    };
  }

  if (first === 0xfd) {
    const value =
      readUInt8(buffer, offset + 1) + (readUInt8(buffer, offset + 2) << 8);
    return {
      value,
      byteLength: 3,
      nextOffset: offset + 3,
    };
  }

  if (first === 0xfe) {
    const value = readUInt32LE(buffer, offset + 1);
    return {
      value,
      byteLength: 5,
      nextOffset: offset + 5,
    };
  }

  ensureRange(buffer, offset + 1, offset + 9);
  const value = readUInt64LEAsNumber(buffer, offset + 1);

  if (!Number.isSafeInteger(value)) {
    throw new Error("CompactSize value exceeds JavaScript safe integer range");
  }

  return {
    value,
    byteLength: 9,
    nextOffset: offset + 9,
  };
};

const splitForApduData = (chunks: Uint8Array[]): Uint8Array[] => {
  const nonEmptyChunks = chunks.filter((chunk) => chunk.length > 0);

  if (nonEmptyChunks.length === 0) {
    throw new Error("Cannot send trusted input for an empty transaction");
  }

  const apduChunks: Uint8Array[] = [];
  let firstApdu = true;

  nonEmptyChunks.forEach((chunk) => {
    let offset = 0;

    while (offset < chunk.length) {
      const maxLength = firstApdu
        ? FIRST_CHUNK_MAX_LENGTH
        : NEXT_CHUNK_MAX_LENGTH;
      const end = Math.min(offset + maxLength, chunk.length);
      apduChunks.push(chunk.slice(offset, end));
      offset = end;
      firstApdu = false;
    }
  });

  return apduChunks;
};

const splitTrailingExtraData = (
  locktime: Uint8Array,
  expiry: Uint8Array,
): Uint8Array => concatUint8Arrays(locktime, new Uint8Array([0x04]), expiry);

/** An Orchard or Ironwood bundle: the two share their layout and their digest grouping. */
type ActionBundle = {
  actions: Uint8Array[];
  digestData: Uint8Array;
};

type ShieldedBundles = {
  saplingSpends: Uint8Array[];
  saplingOutputs: Uint8Array[];
  saplingValueBalance: Uint8Array;
  /** Empty for a v6, whose spends non-compact digest omits the anchor (ZIP-229). */
  saplingAnchor: Uint8Array;
  orchard: ActionBundle;
  /** Present for v6 transactions (Ironwood pool exists); absent for v5 (no Ironwood pool). */
  ironwood?: ActionBundle;
};

const EMPTY_ACTION_BUNDLE: ActionBundle = {
  actions: [],
  digestData: new Uint8Array(),
};

type DigestParts = {
  compact: Uint8Array;
  memo: Uint8Array;
  nonCompact: Uint8Array;
};

const createFieldReader = (buffer: Uint8Array, startOffset: number) => {
  let offset = startOffset;

  return {
    take: (size: number): Uint8Array => {
      ensureRange(buffer, offset, offset + size);
      const bytes = buffer.slice(offset, offset + size);
      offset += size;
      return bytes;
    },
    skip: (size: number): void => {
      ensureRange(buffer, offset, offset + size);
      offset += size;
    },
    takeCount: (): number => {
      const { value, nextOffset } = readCompactSize(buffer, offset);
      offset = nextOffset;
      return value;
    },
    consumed: (): number => offset,
  };
};

type FieldReader = ReturnType<typeof createFieldReader>;

/**
 * Reads one action bundle: its count, its actions, then the leading part of its
 * trailer. A v5 Orchard trailer contributes flags, value balance and anchor to the
 * txid digest; a v6 one keeps the anchor out of it, so the anchor is read past.
 *
 * @param anchorInDigest - true when the anchor belongs to the txid digest (v5
 *   Orchard); false when it has moved to the authorizing digest and must be skipped.
 */
const readActionBundle = (
  reader: FieldReader,
  anchorInDigest: boolean,
): ActionBundle => {
  const actionCount = reader.takeCount();

  if (actionCount === 0) {
    return EMPTY_ACTION_BUNDLE;
  }

  const actions = Array.from({ length: actionCount }, () =>
    reader.take(ORCHARD_ACTION_SIZE),
  );
  const digestData = reader.take(
    anchorInDigest
      ? ACTION_DIGEST_DATA_SIZE_WITH_ANCHOR
      : ACTION_DIGEST_DATA_SIZE_WITHOUT_ANCHOR,
  );

  if (!anchorInDigest) {
    reader.skip(HASH_SIZE); // anchor (moved to the authorizing digest in v6)
  }

  return { actions, digestData };
};

/**
 * Steps over the proofs and signatures trailing an action bundle. They are
 * authorizing data, which the txid does not commit to, but a v6 transaction can
 * carry an Ironwood bundle behind them, and the whole-transaction length check
 * needs them accounted for either way.
 */
const skipActionBundleAuthorizingData = (
  reader: FieldReader,
  actionCount: number,
): void => {
  if (actionCount === 0) {
    return;
  }

  const proofsSize = reader.takeCount();
  reader.skip(proofsSize + actionCount * SIGNATURE_SIZE + SIGNATURE_SIZE);
};

/**
 * Reads the shielded bundles as they are laid out on chain (ZIP-225, and ZIP-229
 * for the v6 Ironwood pool): each description keeps its own fields together, and
 * the proofs and signatures trail the descriptions. Proofs and signatures are
 * skipped, as they belong to the authorizing data commitment rather than to the
 * txid, but they still have to be stepped over to reach the next bundle.
 */
const readShieldedBundles = (
  transaction: Uint8Array,
  offset: number,
  isTxV6: boolean,
): ShieldedBundles => {
  const reader = createFieldReader(transaction, offset);

  const spendCount = reader.takeCount();
  const saplingSpends = Array.from({ length: spendCount }, () =>
    reader.take(SAPLING_SPEND_SIZE),
  );

  const outputCount = reader.takeCount();
  const saplingOutputs = Array.from({ length: outputCount }, () =>
    reader.take(SAPLING_OUTPUT_SIZE),
  );

  let saplingValueBalance: Uint8Array = new Uint8Array();
  let saplingAnchor: Uint8Array = new Uint8Array();

  if (spendCount > 0 || outputCount > 0) {
    saplingValueBalance = reader.take(VALUE_BALANCE_SIZE);
    if (spendCount > 0) {
      // On chain the anchor sits here whatever the version, but ZIP-229 moves it
      // into the authorizing data for a v6, where sapling_spends_noncompact_digest_v6
      // hashes cv ‖ rk alone. So a v6 reads past it and streams nothing.
      if (isTxV6) {
        reader.skip(HASH_SIZE);
      } else {
        saplingAnchor = reader.take(HASH_SIZE);
      }
    }
    reader.skip(
      spendCount * (SAPLING_PROOF_SIZE + SIGNATURE_SIZE) +
        outputCount * SAPLING_PROOF_SIZE +
        SIGNATURE_SIZE,
    );
  }

  const orchard = readActionBundle(reader, /* anchorInDigest */ !isTxV6);
  skipActionBundleAuthorizingData(reader, orchard.actions.length);

  let ironwood: ActionBundle | undefined;

  if (isTxV6) {
    ironwood = readActionBundle(reader, /* anchorInDigest */ false);
    skipActionBundleAuthorizingData(reader, ironwood.actions.length);
  }

  // The shielded bundles end the transaction, and the walk above steps over every
  // field including the authorizing data it does not stream. So the reader must land
  // exactly on the end. Anything else means the layout assumed here is not the layout
  // received — a header grown by a later field, an inserted field, a truncated tail —
  // and streaming it would misframe the whole shielded section silently.
  if (reader.consumed() !== transaction.length) {
    throw new Error(
      "Malformed transaction while splitting trusted input chunks",
    );
  }

  return {
    saplingSpends,
    saplingOutputs,
    saplingValueBalance,
    saplingAnchor,
    orchard,
    ironwood,
  };
};

const saplingOutputDigestParts = (output: Uint8Array): DigestParts => {
  const cv = output.subarray(0, SAPLING_OUTPUT_CMU_OFFSET);
  const cmuAndEphemeralKey = output.subarray(
    SAPLING_OUTPUT_CMU_OFFSET,
    SAPLING_OUTPUT_ENC_OFFSET,
  );
  const enc = output.subarray(
    SAPLING_OUTPUT_ENC_OFFSET,
    SAPLING_OUTPUT_ENC_OFFSET + ENC_CIPHERTEXT_SIZE,
  );
  const out = output.subarray(SAPLING_OUTPUT_ENC_OFFSET + ENC_CIPHERTEXT_SIZE);

  return {
    compact: concatUint8Arrays(
      cmuAndEphemeralKey,
      enc.subarray(0, ENC_CIPHERTEXT_COMPACT_SIZE),
    ),
    memo: enc.subarray(
      ENC_CIPHERTEXT_COMPACT_SIZE,
      ENC_CIPHERTEXT_COMPACT_SIZE + MEMO_SIZE,
    ),
    nonCompact: concatUint8Arrays(
      cv,
      enc.subarray(ENC_CIPHERTEXT_COMPACT_SIZE + MEMO_SIZE),
      out,
    ),
  };
};

const orchardActionDigestParts = (action: Uint8Array): DigestParts => {
  const cv = action.subarray(0, ORCHARD_ACTION_NULLIFIER_OFFSET);
  const nullifier = action.subarray(
    ORCHARD_ACTION_NULLIFIER_OFFSET,
    ORCHARD_ACTION_RK_OFFSET,
  );
  const rk = action.subarray(
    ORCHARD_ACTION_RK_OFFSET,
    ORCHARD_ACTION_CMX_OFFSET,
  );
  const cmxAndEphemeralKey = action.subarray(
    ORCHARD_ACTION_CMX_OFFSET,
    ORCHARD_ACTION_ENC_OFFSET,
  );
  const enc = action.subarray(
    ORCHARD_ACTION_ENC_OFFSET,
    ORCHARD_ACTION_ENC_OFFSET + ENC_CIPHERTEXT_SIZE,
  );
  const out = action.subarray(ORCHARD_ACTION_ENC_OFFSET + ENC_CIPHERTEXT_SIZE);

  return {
    compact: concatUint8Arrays(
      nullifier,
      cmxAndEphemeralKey,
      enc.subarray(0, ENC_CIPHERTEXT_COMPACT_SIZE),
    ),
    memo: enc.subarray(
      ENC_CIPHERTEXT_COMPACT_SIZE,
      ENC_CIPHERTEXT_COMPACT_SIZE + MEMO_SIZE,
    ),
    nonCompact: concatUint8Arrays(
      cv,
      rk,
      enc.subarray(ENC_CIPHERTEXT_COMPACT_SIZE + MEMO_SIZE),
      out,
    ),
  };
};

// MEMO_SIZE is a whole number of MEMO_CHUNK_SIZE, so slicing each memo on its
// own yields the same stream as slicing their concatenation, without the copy.
const pushMemoChunks = (chunks: Uint8Array[], memos: Uint8Array[]): void => {
  memos.forEach((memo) => {
    for (let offset = 0; offset < memo.length; offset += MEMO_CHUNK_SIZE) {
      chunks.push(memo.subarray(offset, offset + MEMO_CHUNK_SIZE));
    }
  });
};

/**
 * ZIP-244 spreads a shielded description over three digests — compact, memos and
 * non-compact — and the device app hashes each one from its own stream: it takes
 * the compact part of every description, then every memo, then every non-compact
 * part. On chain those fields are interleaved description by description, so they
 * must be regrouped here; the app hashes as bytes arrive and cannot reorder them.
 * Sapling spends are the exception and keep their on-chain layout, since the app
 * reads cv, nullifier and rk individually and routes each to the right digest.
 */
const pushShieldedChunks = (
  chunks: Uint8Array[],
  bundles: ShieldedBundles,
): void => {
  chunks.push(
    concatUint8Arrays(
      createVarint(bundles.saplingSpends.length),
      createVarint(bundles.saplingOutputs.length),
      createVarint(bundles.orchard.actions.length),
      // A v6 transaction announces a fourth pool (Ironwood), even when Orchard is empty.
      // The ironwood field being present is what distinguishes a v6 from a v5 here.
      ...(bundles.ironwood !== undefined
        ? [createVarint(bundles.ironwood.actions.length)]
        : []),
    ),
  );

  if (bundles.saplingSpends.length > 0 || bundles.saplingOutputs.length > 0) {
    chunks.push(
      concatUint8Arrays(bundles.saplingValueBalance, bundles.saplingAnchor),
    );

    bundles.saplingSpends.forEach((spend) => chunks.push(spend));

    const outputParts = bundles.saplingOutputs.map(saplingOutputDigestParts);
    outputParts.forEach(({ compact }) => chunks.push(compact));
    pushMemoChunks(
      chunks,
      outputParts.map(({ memo }) => memo),
    );
    outputParts.forEach(({ nonCompact }) => chunks.push(nonCompact));
  }

  // The app streams the action bundles one after the other, each regrouped the same way.
  const actionBundles =
    bundles.ironwood !== undefined
      ? [bundles.orchard, bundles.ironwood]
      : [bundles.orchard];

  actionBundles.forEach((bundle) => {
    if (bundle.actions.length === 0) {
      return;
    }

    const actionParts = bundle.actions.map(orchardActionDigestParts);
    actionParts.forEach(({ compact }) => chunks.push(compact));
    pushMemoChunks(
      chunks,
      actionParts.map(({ memo }) => memo),
    );
    actionParts.forEach(({ nonCompact }) => chunks.push(nonCompact));
    chunks.push(bundle.digestData);
  });
};

const readTransactionVersion = (transaction: Uint8Array): number =>
  readUInt32LE(transaction, 0) & TX_VERSION_MASK;

const isTransactionV6 = (transaction: Uint8Array): boolean =>
  readTransactionVersion(transaction) === TX_VERSION_V6;

const isTransactionV7 = (transaction: Uint8Array): boolean =>
  transaction.length >= UINT32_SIZE &&
  readTransactionVersion(transaction) === TX_VERSION_V7;

const splitTransactionToTrustedInputChunks = (
  transaction: Uint8Array,
): Uint8Array[] => {
  const txVersion = readTransactionVersion(transaction);
  const isTxV4 = txVersion === TX_VERSION_V4;
  const isTxV6 = txVersion === TX_VERSION_V6;

  // The device app computes a txid for v4, v5 and v6 in this flow. Naming the
  // version here beats streaming, say, a v7 as though its bundles followed ZIP-225.
  if (!isTxV4 && !isTxV6 && txVersion !== TX_VERSION_V5) {
    throw new Error(
      `Unsupported transaction version ${txVersion} while splitting trusted input chunks`,
    );
  }

  // The app recognizes a v6 by its version group id as much as by its version, and
  // parses anything else as a v5. Streaming a mismatch would silently misframe it.
  if (isTxV6) {
    const versionGroupId = readUInt32LE(transaction, UINT32_SIZE);
    if (versionGroupId !== V6_VERSION_GROUP_ID) {
      throw new Error(
        `Unexpected version group id for a v6 transaction while splitting trusted input chunks: expected ${toHexWord(V6_VERSION_GROUP_ID)}, got ${toHexWord(versionGroupId)}`,
      );
    }
  }

  let offset = 0;
  let locktime = new Uint8Array();
  let expiry = new Uint8Array();
  const chunks: Uint8Array[] = [];

  if (isTxV4) {
    offset += HEADER_V4_SIZE;
  } else {
    ensureRange(transaction, HEADER_V4_SIZE, HEADER_V4_SIZE + 8);
    locktime = transaction.slice(HEADER_V4_SIZE, HEADER_V4_SIZE + 4);
    expiry = transaction.slice(HEADER_V4_SIZE + 4, HEADER_V4_SIZE + 8);
    offset += HEADER_V5_SIZE;
  }

  const vin = readCompactSize(transaction, offset);
  offset = vin.nextOffset;
  chunks.push(
    concatUint8Arrays(
      transaction.slice(0, HEADER_V4_SIZE),
      transaction.slice(offset - vin.byteLength, offset),
    ),
  );

  for (let inputIndex = 0; inputIndex < vin.value; inputIndex += 1) {
    const prevoutStart = offset;
    ensureRange(transaction, offset, offset + 36);
    offset += 36;

    const scriptLength = readCompactSize(transaction, offset);
    offset = scriptLength.nextOffset;
    chunks.push(transaction.slice(prevoutStart, offset));

    const scriptStart = offset;
    ensureRange(transaction, offset, offset + scriptLength.value + 4);
    offset += scriptLength.value + 4;
    const scriptSigAndSequence = transaction.slice(scriptStart, offset);
    for (
      let i = 0;
      i < scriptSigAndSequence.length;
      i += SCRIPT_SIG_SEQUENCE_CHUNK_SIZE
    ) {
      chunks.push(
        scriptSigAndSequence.slice(i, i + SCRIPT_SIG_SEQUENCE_CHUNK_SIZE),
      );
    }
  }

  const vout = readCompactSize(transaction, offset);
  offset = vout.nextOffset;
  chunks.push(transaction.slice(offset - vout.byteLength, offset));

  for (let outputIndex = 0; outputIndex < vout.value; outputIndex += 1) {
    const valueStart = offset;
    ensureRange(transaction, offset, offset + 8);
    offset += 8;

    const scriptLength = readCompactSize(transaction, offset);
    offset = scriptLength.nextOffset;

    ensureRange(transaction, offset, offset + scriptLength.value);
    offset += scriptLength.value;
    chunks.push(transaction.slice(valueStart, offset));
  }

  if (isTxV4) {
    // A v4 previous transaction reaches this point already framed the way the
    // device expects — three zeroed shielded counts, then locktime, extra data
    // length and extra data (see `serializeTransaction`), its Sapling fields
    // travelling in that extra data. Its trailing bytes are forwarded as they
    // are, the counts keeping the separate chunk the device app was tested with.
    const spendCount = readCompactSize(transaction, offset);
    const outputCount = readCompactSize(transaction, spendCount.nextOffset);
    const actionCount = readCompactSize(transaction, outputCount.nextOffset);

    chunks.push(transaction.slice(offset, actionCount.nextOffset));
    chunks.push(transaction.slice(actionCount.nextOffset));

    return splitForApduData(chunks);
  }

  pushShieldedChunks(chunks, readShieldedBundles(transaction, offset, isTxV6));
  chunks.push(splitTrailingExtraData(locktime, expiry));

  return splitForApduData(chunks);
};

export class GetTrustedInputTask {
  constructor(
    private api: InternalApi,
    private args: GetTrustedInputTaskArgs,
  ) {}

  async run(): Promise<GetTrustedInputTaskResult> {
    const trustedInputIndex = this.args.indexLookup ?? 0;

    // No app version streams a v7 (ZIP 248) previous transaction: it would answer
    // 6a80 to its version word. Name the cause before any APDU, so the caller can
    // leave that UTXO out rather than report a bare status word.
    if (isTransactionV7(this.args.transaction)) {
      return DmkResultFactory({ error: new UnsupportedV7TransactionError() });
    }

    const chunks = splitTransactionToTrustedInputChunks(this.args.transaction);

    // An app that predates ZIP-229 stops at the version word of a v6 previous
    // transaction and answers 6a80, which reads like any other malformed input.
    // Failing here instead, once the transaction is known to be framed as a v6,
    // names the cause and the version that carries it, so the caller reports a
    // condition rather than a bare status word.
    if (isTransactionV6(this.args.transaction)) {
      const appVersion = appVersionWithoutV6Support(this.api);

      if (appVersion !== undefined) {
        return DmkResultFactory({
          error: new UnsupportedV6TransactionError(appVersion),
        });
      }
    }

    const firstChunk = chunks[0];
    if (!firstChunk) {
      throw new Error("Unable to prepare first trusted input APDU chunk");
    }

    const firstResult = await this.api.sendCommand(
      new GetTrustedInputCommand({
        transaction: firstChunk,
        indexLookup: trustedInputIndex,
      }),
    );

    if (!isSuccessCommandResult(firstResult)) {
      return DmkResultFactory({
        error: firstResult.error,
      });
    }

    let lastResponse = firstResult.data;
    let chunkIndex = 1;

    while (chunkIndex < chunks.length) {
      const nextChunk = chunks[chunkIndex];
      if (!nextChunk) {
        throw new Error("Unable to prepare trusted input APDU chunk");
      }
      const nextResult = await this.api.sendCommand(
        new GetTrustedInputCommand({ transaction: nextChunk }),
      );

      if (!isSuccessCommandResult(nextResult)) {
        return DmkResultFactory({
          error: nextResult.error,
        });
      }

      lastResponse = nextResult.data;
      chunkIndex += 1;
    }

    return DmkResultFactory({
      data: lastResponse,
    });
  }
}
