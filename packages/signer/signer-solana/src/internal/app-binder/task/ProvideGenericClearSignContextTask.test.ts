/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  type ClearSignContext,
  ClearSignContextType,
} from "@ledgerhq/context-module";
import {
  CommandResultFactory,
  DeviceModelId,
  InvalidStatusWordError,
  isSuccessCommandResult,
} from "@ledgerhq/device-management-kit";
import { beforeEach, describe, expect, it, type Mock, vi } from "vitest";

import { GetChallengeCommand } from "@internal/app-binder/command/GetChallengeCommand";
import { ProvideInstructionInfoCommand } from "@internal/app-binder/command/ProvideInstructionInfoCommand";
import { ProvideTLVTransactionInstructionDescriptorCommand } from "@internal/app-binder/command/ProvideTLVTransactionInstructionDescriptorCommand";
import { ProvideTokenAccountStateCommand } from "@internal/app-binder/command/ProvideTokenAccountStateCommand";
import { SignMessageGenericPreviewCommand } from "@internal/app-binder/command/SignMessageGenericPreviewCommand";

import { type ChallengeBoundRequirements } from "./BuildGenericClearSignContextTask";
import { ProvideGenericClearSignContextTask } from "./ProvideGenericClearSignContextTask";

const { getLoggerMock } = vi.hoisted(() => ({ getLoggerMock: vi.fn() }));
vi.mock("@ledgerhq/device-management-kit", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@ledgerhq/device-management-kit")>()),
  getLogger: getLoggerMock,
}));

const cert = { payload: new Uint8Array([0xf0]), keyUsageNumber: 11 } as const;
const success = CommandResultFactory({ data: undefined });
const challenge = CommandResultFactory({ data: { challenge: "deadbeef" } });

const NO_CHALLENGE_BOUND: ChallengeBoundRequirements = {
  tokenAccountStates: [],
  altResolutions: [],
  trustedNames: [],
  tokenAmountAltRefs: [],
  tokenAccountStateAltRefs: [],
  mintAltRefs: [],
  trustedNameAltRefs: [],
};

function tokenInfoContext(): ClearSignContext {
  return {
    type: ClearSignContextType.SOLANA_TOKEN_INFO,
    payload: { mint: "M", descriptor: { data: "aabb", signature: "cc" } },
    certificate: cert,
  } as any;
}

function instructionInfoContext(): ClearSignContext {
  return {
    type: ClearSignContextType.SOLANA_INSTRUCTION_INFO,
    payload: {
      programId: "P",
      discriminator: "0102",
      instructionInfo: { data: "aabb", signature: "00" },
      substructures: [],
      enumVariants: [],
    },
    certificate: cert,
  } as any;
}

function makeTask(
  poolContexts: ClearSignContext[],
  instructionInfoContexts: ClearSignContext[],
  challengeBoundRequirements: ChallengeBoundRequirements = NO_CHALLENGE_BOUND,
  getContexts: Mock = vi.fn(async () => []),
) {
  const logger = {
    debug: vi.fn(),
    info: vi.fn(),
    warn: vi.fn(),
    error: vi.fn(),
  };
  getLoggerMock.mockReturnValue(logger);
  const api = {
    sendCommand: vi.fn(async (cmd: unknown) =>
      cmd instanceof GetChallengeCommand ? challenge : success,
    ),
    getDeviceSessionState: vi.fn(() => ({ deviceModelId: DeviceModelId.STAX })),
  };
  const contextModule = { getContexts } as any;
  const task = new ProvideGenericClearSignContextTask(api as any, {
    derivationPath: "44'/501'/0'",
    transaction: new Uint8Array([1, 2, 3]),
    poolContexts,
    instructionInfoContexts,
    challengeBoundRequirements,
    contextModule,
    normaliser: {} as any,
  });
  return { task, api, getContexts, logger };
}

describe("ProvideGenericClearSignContextTask", () => {
  let api: { sendCommand: Mock };

  beforeEach(() => vi.clearAllMocks());

  it("streams GENERIC PREVIEW first, then Phase A pool, then Phase B templates", async () => {
    const made = makeTask([tokenInfoContext()], [instructionInfoContext()]);
    api = made.api;

    await made.task.run();

    const sent = api.sendCommand.mock.calls.map((c) => c[0]);
    expect(sent[0]).toBeInstanceOf(SignMessageGenericPreviewCommand);
    const previewIdx = 0;
    const tokenIdx = sent.findIndex(
      (c) => c instanceof ProvideTLVTransactionInstructionDescriptorCommand,
    );
    const infoIdx = sent.findIndex(
      (c) => c instanceof ProvideInstructionInfoCommand,
    );
    expect(tokenIdx).toBeGreaterThan(previewIdx);
    expect(infoIdx).toBeGreaterThan(tokenIdx); // Phase B after Phase A
  });

  it("streams the GENERIC PREVIEW with the original transaction (blockhash untouched)", async () => {
    const made = makeTask([], []);

    await made.task.run();

    const preview = made.api.sendCommand.mock.calls
      .map((c) => c[0])
      .find((c) => c instanceof SignMessageGenericPreviewCommand) as any;
    // The streamed payload is `[signers, pathCount, ...paths, ...tx]`; its tail
    // is the original transaction, as the device checks TX_HASH over it.
    const msg: Uint8Array = preview.args.serializedMessage;
    expect(Array.from(msg.slice(-3))).toEqual([1, 2, 3]);
  });

  it("fetches each challenge-bound descriptor with a fresh GET CHALLENGE, after the pool and before the templates", async () => {
    const made = makeTask(
      [tokenInfoContext()],
      [instructionInfoContext()],
      {
        tokenAccountStates: ["ACC1", "ACC2"],
        altResolutions: [{ altAddress: "ALT", entryIndex: 3 }],
        trustedNames: ["NAME"],
        tokenAmountAltRefs: [],
        tokenAccountStateAltRefs: [],
        mintAltRefs: [],
        trustedNameAltRefs: [],
      },
      // Empty fetch: assert the challenge + fetch protocol, not handler internals.
      vi.fn(async () => []),
    );
    api = made.api;

    await made.task.run();

    // One GET CHALLENGE per challenge-bound requirement (2 + 1 + 1 = 4).
    const challengeCalls = api.sendCommand.mock.calls.filter(
      (c) => c[0] instanceof GetChallengeCommand,
    );
    expect(challengeCalls).toHaveLength(4);

    // Each fetch carries that fresh challenge and targets the right type.
    expect(made.getContexts).toHaveBeenCalledTimes(4);
    expect(made.getContexts).toHaveBeenCalledWith(
      expect.objectContaining({
        requests: [{ tokenAccount: "ACC1", challenge: "deadbeef" }],
      }),
      [ClearSignContextType.SOLANA_TOKEN_ACCOUNT_STATE],
    );
    expect(made.getContexts).toHaveBeenCalledWith(
      expect.objectContaining({
        requests: [{ altAddress: "ALT", entryIndex: 3, challenge: "deadbeef" }],
      }),
      [ClearSignContextType.SOLANA_ALT_RESOLUTION],
    );
    expect(made.getContexts).toHaveBeenCalledWith(
      expect.objectContaining({
        requests: [
          {
            address: "NAME",
            challenge: "deadbeef",
            types: ["token", "smart_contract"],
            sources: ["crypto_asset_list"],
          },
        ],
      }),
      [ClearSignContextType.SOLANA_TRUSTED_NAME],
    );

    // Ordering: every GET CHALLENGE precedes the Phase B template stream.
    const sent = api.sendCommand.mock.calls.map((c) => c[0]);
    const lastChallengeIdx = sent.reduce(
      (acc, c, i) => (c instanceof GetChallengeCommand ? i : acc),
      -1,
    );
    const templateIdx = sent.findIndex(
      (c) => c instanceof ProvideInstructionInfoCommand,
    );
    expect(lastChallengeIdx).toBeGreaterThanOrEqual(0);
    expect(templateIdx).toBeGreaterThan(lastChallengeIdx);
  });

  it("skips a challenge-bound descriptor when GET CHALLENGE fails (best-effort, no throw)", async () => {
    const made = makeTask(
      [],
      [],
      {
        tokenAccountStates: ["ACC1"],
        altResolutions: [],
        trustedNames: [],
        tokenAmountAltRefs: [],
        tokenAccountStateAltRefs: [],
        mintAltRefs: [],
        trustedNameAltRefs: [],
      },
      vi.fn(async () => []),
    );
    // Preview succeeds; GET CHALLENGE fails.
    made.api.sendCommand.mockImplementation(async (cmd: unknown) =>
      cmd instanceof GetChallengeCommand
        ? CommandResultFactory({
            error: { _tag: "E", errorCode: 0x6a80, message: "no" } as any,
          })
        : success,
    );

    const result = await made.task.run();
    expect(isSuccessCommandResult(result)).toBe(true);
    // The descriptor was never fetched because the challenge failed.
    expect(made.getContexts).not.toHaveBeenCalled();
  });

  it("continues (no throw) when an optional descriptor fails, still streaming the structural templates", async () => {
    const made = makeTask([tokenInfoContext()], [instructionInfoContext()]);
    api = made.api;
    // Preview + GET CHALLENGE succeed, but the device rejects TOKEN_INFO
    // (an optional descriptor); the rest must still be streamed.
    made.api.sendCommand.mockImplementation(async (cmd: unknown) => {
      if (cmd instanceof GetChallengeCommand) return challenge;
      if (cmd instanceof ProvideTLVTransactionInstructionDescriptorCommand) {
        return CommandResultFactory({
          error: { _tag: "E", errorCode: 0x6a80, message: "no" } as any,
        });
      }
      return success;
    });

    const result = await made.task.run();
    expect(isSuccessCommandResult(result)).toBe(true);

    // The structural instruction-info template was still streamed despite the
    // optional TOKEN_INFO failure.
    const sent = api.sendCommand.mock.calls.map((c) => c[0]);
    expect(sent.some((c) => c instanceof ProvideInstructionInfoCommand)).toBe(
      true,
    );
  });

  it("continues (no throw) when an optional descriptor's dispatch throws unexpectedly, still streaming the structural templates", async () => {
    const made = makeTask([tokenInfoContext()], [instructionInfoContext()]);
    api = made.api;
    // Preview + GET CHALLENGE succeed, but dispatching TOKEN_INFO (an optional
    // descriptor) throws instead of returning a failed CommandResult; the rest
    // must still be streamed.
    made.api.sendCommand.mockImplementation(async (cmd: unknown) => {
      if (cmd instanceof GetChallengeCommand) return challenge;
      if (cmd instanceof ProvideTLVTransactionInstructionDescriptorCommand) {
        throw new Error("unexpected bug");
      }
      return success;
    });

    const result = await made.task.run();
    expect(isSuccessCommandResult(result)).toBe(true);

    // The structural instruction-info template was still streamed despite the
    // optional TOKEN_INFO dispatch throwing.
    const sent = api.sendCommand.mock.calls.map((c) => c[0]);
    expect(sent.some((c) => c instanceof ProvideInstructionInfoCommand)).toBe(
      true,
    );
  });

  it("returns a failed CommandResult (does not reject) when a structural descriptor's dispatch throws unexpectedly", async () => {
    const made = makeTask([tokenInfoContext()], [instructionInfoContext()]);
    made.api.sendCommand.mockImplementation(async (cmd: unknown) => {
      if (cmd instanceof GetChallengeCommand) return challenge;
      if (cmd instanceof ProvideInstructionInfoCommand) {
        throw new Error("unexpected bug");
      }
      return success;
    });

    const result = await made.task.run();
    expect(isSuccessCommandResult(result)).toBe(false);
  });

  it("returns a failed CommandResult when a structural descriptor (instruction info) fails", async () => {
    const made = makeTask([tokenInfoContext()], [instructionInfoContext()]);
    // Everything succeeds except the structural INSTRUCTION_INFO command.
    made.api.sendCommand.mockImplementation(async (cmd: unknown) => {
      if (cmd instanceof GetChallengeCommand) return challenge;
      if (cmd instanceof ProvideInstructionInfoCommand) {
        return CommandResultFactory({
          error: { _tag: "E", errorCode: 0x6a80, message: "no" } as any,
        });
      }
      return success;
    });

    const result = await made.task.run();
    expect(isSuccessCommandResult(result)).toBe(false);
  });

  // --- New challenge-bound flows ---

  function altResolutionCtx(resolvedAddress: string): ClearSignContext {
    return {
      type: ClearSignContextType.SOLANA_ALT_RESOLUTION,
      payload: { resolvedAddress, descriptor: new Uint8Array([0xaa, 0xbb]) },
      certificate: cert,
    } as any;
  }
  function tokenAccountStateCtx(
    mint: string,
    owner?: string,
  ): ClearSignContext {
    return {
      type: ClearSignContextType.SOLANA_TOKEN_ACCOUNT_STATE,
      payload: { mint, owner, descriptor: new Uint8Array([0xaa, 0xbb]) },
      certificate: cert,
    } as any;
  }
  function tokenInfoCtxFor(mint: string): ClearSignContext {
    return {
      type: ClearSignContextType.SOLANA_TOKEN_INFO,
      payload: { mint, descriptor: { data: "aa", signature: "bb" } },
      certificate: cert,
    } as any;
  }

  it("tokenAccountStates: after streaming TOKEN_ACCOUNT_STATE, fetches and streams TOKEN_INFO for the returned mint", async () => {
    const getContexts = vi.fn(
      async (_input: any, types: ClearSignContextType[]) => {
        if (types[0] === ClearSignContextType.SOLANA_TOKEN_ACCOUNT_STATE)
          return [tokenAccountStateCtx("MINT1")];
        if (types[0] === ClearSignContextType.SOLANA_TOKEN_INFO)
          return [tokenInfoCtxFor("MINT1")];
        return [];
      },
    );
    const { task } = makeTask(
      [],
      [],
      { ...NO_CHALLENGE_BOUND, tokenAccountStates: ["ATA1"] },
      getContexts,
    );

    await task.run();

    expect(getContexts).toHaveBeenCalledWith(
      expect.objectContaining({
        requests: [expect.objectContaining({ tokenAccount: "ATA1" })],
      }),
      [ClearSignContextType.SOLANA_TOKEN_ACCOUNT_STATE],
    );
    expect(getContexts).toHaveBeenCalledWith(
      expect.objectContaining({ mints: ["MINT1"] }),
      [ClearSignContextType.SOLANA_TOKEN_INFO],
    );
  });

  it("tokenAccountStates: streams TOKEN_ACCOUNT_STATE once per account even if the list repeats it", async () => {
    const getContexts = vi.fn(
      async (_input: any, types: ClearSignContextType[]) => {
        if (types[0] === ClearSignContextType.SOLANA_TOKEN_ACCOUNT_STATE)
          return [tokenAccountStateCtx("MINT1")];
        if (types[0] === ClearSignContextType.SOLANA_TOKEN_INFO)
          return [tokenInfoCtxFor("MINT1")];
        return [];
      },
    );
    const { task } = makeTask(
      [],
      [],
      { ...NO_CHALLENGE_BOUND, tokenAccountStates: ["ATA1", "ATA1"] },
      getContexts,
    );

    await task.run();

    // The device rejects a second TOKEN_ACCOUNT_STATE for the same account, so
    // the duplicate must never reach it.
    const stateFetches = getContexts.mock.calls.filter(
      (c) => c[1][0] === ClearSignContextType.SOLANA_TOKEN_ACCOUNT_STATE,
    );
    expect(stateFetches).toHaveLength(1);
  });

  it("tokenAccountStates: retries an account whose descriptor never reached the device", async () => {
    const getContexts = vi.fn(
      async (_input: any, types: ClearSignContextType[]) => {
        if (types[0] === ClearSignContextType.SOLANA_TOKEN_ACCOUNT_STATE)
          return [tokenAccountStateCtx("MINT1")];
        if (types[0] === ClearSignContextType.SOLANA_TOKEN_INFO)
          return [tokenInfoCtxFor("MINT1")];
        return [];
      },
    );
    const made = makeTask(
      [],
      [],
      { ...NO_CHALLENGE_BOUND, tokenAccountStates: ["ATA1", "ATA1"] },
      getContexts,
    );
    // The first GET CHALLENGE fails, so nothing is streamed for that attempt;
    // every later one succeeds.
    let challengeCount = 0;
    made.api.sendCommand.mockImplementation(async (cmd: unknown) => {
      if (cmd instanceof GetChallengeCommand) {
        challengeCount += 1;
        return challengeCount === 1
          ? CommandResultFactory({
              error: { _tag: "E", errorCode: 0x6a80, message: "no" } as any,
            })
          : challenge;
      }
      return success;
    });

    await made.task.run();

    // The failed attempt must not consume the account: the second reference
    // still fetches and streams it.
    const stateFetches = getContexts.mock.calls.filter(
      (c) => c[1][0] === ClearSignContextType.SOLANA_TOKEN_ACCOUNT_STATE,
    );
    expect(stateFetches).toHaveLength(1);
    expect(stateFetches[0]![0]).toEqual(
      expect.objectContaining({
        requests: [expect.objectContaining({ tokenAccount: "ATA1" })],
      }),
    );
  });

  it("mintAltRefs: streams ALT_RESOLUTION then fetches TOKEN_INFO for the resolved address", async () => {
    const getContexts = vi.fn(
      async (_input: any, types: ClearSignContextType[]) => {
        if (types[0] === ClearSignContextType.SOLANA_ALT_RESOLUTION)
          return [altResolutionCtx("MINT2")];
        if (types[0] === ClearSignContextType.SOLANA_TOKEN_INFO)
          return [tokenInfoCtxFor("MINT2")];
        return [];
      },
    );
    const { task } = makeTask(
      [],
      [],
      {
        ...NO_CHALLENGE_BOUND,
        tokenAccountStateAltRefs: [],
        mintAltRefs: [{ altAddress: "ALT1", entryIndex: 0 }],
      },
      getContexts,
    );

    await task.run();

    expect(getContexts).toHaveBeenCalledWith(
      expect.objectContaining({
        requests: [
          expect.objectContaining({ altAddress: "ALT1", entryIndex: 0 }),
        ],
      }),
      [ClearSignContextType.SOLANA_ALT_RESOLUTION],
    );
    expect(getContexts).toHaveBeenCalledWith(
      expect.objectContaining({ mints: ["MINT2"] }),
      [ClearSignContextType.SOLANA_TOKEN_INFO],
    );
  });

  it("tokenAmountAltRefs: tries TOKEN_INFO first; on miss falls back to TOKEN_ACCOUNT_STATE + TOKEN_INFO", async () => {
    // ALT resolves to "ATA2" (an ATA, not a mint). TOKEN_INFO for "ATA2" misses;
    // TOKEN_ACCOUNT_STATE returns mint "MINT3"; TOKEN_INFO for "MINT3" succeeds.
    const getContexts = vi.fn(
      async (input: any, types: ClearSignContextType[]) => {
        if (types[0] === ClearSignContextType.SOLANA_ALT_RESOLUTION)
          return [altResolutionCtx("ATA2")];
        if (types[0] === ClearSignContextType.SOLANA_TOKEN_INFO)
          return input?.mints?.[0] === "MINT3"
            ? [tokenInfoCtxFor("MINT3")]
            : [];
        if (types[0] === ClearSignContextType.SOLANA_TOKEN_ACCOUNT_STATE)
          return [tokenAccountStateCtx("MINT3")];
        return [];
      },
    );
    const { task } = makeTask(
      [],
      [],
      {
        ...NO_CHALLENGE_BOUND,
        tokenAmountAltRefs: [{ altAddress: "ALT2", entryIndex: 1 }],
      },
      getContexts,
    );

    await task.run();

    // ALT_RESOLUTION fetched for the ALT ref
    expect(getContexts).toHaveBeenCalledWith(
      expect.objectContaining({
        requests: [
          expect.objectContaining({ altAddress: "ALT2", entryIndex: 1 }),
        ],
      }),
      [ClearSignContextType.SOLANA_ALT_RESOLUTION],
    );
    // TOKEN_INFO attempted first for resolved address "ATA2" (optimistic mint path)
    expect(getContexts).toHaveBeenCalledWith(
      expect.objectContaining({ mints: ["ATA2"] }),
      [ClearSignContextType.SOLANA_TOKEN_INFO],
    );
    // TOKEN_ACCOUNT_STATE fallback for "ATA2"
    expect(getContexts).toHaveBeenCalledWith(
      expect.objectContaining({
        requests: [expect.objectContaining({ tokenAccount: "ATA2" })],
      }),
      [ClearSignContextType.SOLANA_TOKEN_ACCOUNT_STATE],
    );
    // TOKEN_INFO fetched for the attested mint "MINT3"
    expect(getContexts).toHaveBeenCalledWith(
      expect.objectContaining({ mints: ["MINT3"] }),
      [ClearSignContextType.SOLANA_TOKEN_INFO],
    );
  });

  it("tokenAmountAltRefs: resolved address is directly a mint, streams TOKEN_INFO without an ATA fallback", async () => {
    const getContexts = vi.fn(
      async (_input: any, types: ClearSignContextType[]) => {
        if (types[0] === ClearSignContextType.SOLANA_ALT_RESOLUTION)
          return [altResolutionCtx("MINT_DIRECT")];
        if (types[0] === ClearSignContextType.SOLANA_TOKEN_INFO)
          return [tokenInfoCtxFor("MINT_DIRECT")];
        return [];
      },
    );
    const { task } = makeTask(
      [],
      [],
      {
        ...NO_CHALLENGE_BOUND,
        tokenAmountAltRefs: [{ altAddress: "ALT2", entryIndex: 1 }],
      },
      getContexts,
    );

    await task.run();

    expect(getContexts).toHaveBeenCalledWith(
      expect.objectContaining({ mints: ["MINT_DIRECT"] }),
      [ClearSignContextType.SOLANA_TOKEN_INFO],
    );
    // No ATA fallback: resolved directly as a mint.
    const stateFetches = getContexts.mock.calls.filter(
      (c) => c[1]?.[0] === ClearSignContextType.SOLANA_TOKEN_ACCOUNT_STATE,
    );
    expect(stateFetches).toHaveLength(0);
  });

  it("tokenAmountAltRefs: skips a resolved address whose mint was already streamed", async () => {
    const getContexts = vi.fn(
      async (_input: any, types: ClearSignContextType[]) =>
        types[0] === ClearSignContextType.SOLANA_ALT_RESOLUTION
          ? [altResolutionCtx("MINT_SEEN")]
          : [],
    );
    const { task } = makeTask(
      [tokenInfoCtxFor("MINT_SEEN")],
      [],
      {
        ...NO_CHALLENGE_BOUND,
        tokenAmountAltRefs: [{ altAddress: "ALT2", entryIndex: 1 }],
      },
      getContexts,
    );

    await task.run();

    // Already streamed from the pool: no TOKEN_INFO/TOKEN_ACCOUNT_STATE probe.
    const tokenInfoCalls = getContexts.mock.calls.filter(
      (c) => c[1]?.[0] === ClearSignContextType.SOLANA_TOKEN_INFO,
    );
    expect(tokenInfoCalls).toHaveLength(0);
  });

  it("returns the owners attested by every TOKEN_ACCOUNT_STATE sent", async () => {
    const getContexts = vi.fn(
      async (input: any, types: ClearSignContextType[]) => {
        if (types[0] === ClearSignContextType.SOLANA_ALT_RESOLUTION)
          return [altResolutionCtx("ATA2")];
        if (types[0] === ClearSignContextType.SOLANA_TOKEN_ACCOUNT_STATE) {
          const tokenAccount = input.requests[0].tokenAccount as string;
          return [
            tokenAccountStateCtx(
              "MINT1",
              tokenAccount === "ATA3" ? undefined : `OWNER_${tokenAccount}`,
            ),
          ];
        }
        if (types[0] === ClearSignContextType.SOLANA_TOKEN_INFO)
          return [tokenInfoCtxFor("MINT1")];
        return [];
      },
    );
    const { task } = makeTask(
      [],
      [],
      {
        ...NO_CHALLENGE_BOUND,
        tokenAccountStates: ["ATA1", "ATA3"],
        tokenAccountStateAltRefs: [{ altAddress: "ALT2", entryIndex: 0 }],
      },
      getContexts,
    );

    const result = await task.run();

    expect(result).toEqual(
      CommandResultFactory({
        data: {
          tokenAccountOwners: { ATA1: "OWNER_ATA1", ATA2: "OWNER_ATA2" },
        },
      }),
    );
  });

  it("returns only the owners of TOKEN_ACCOUNT_STATE descriptors the device accepted", async () => {
    // One accepted and one rejected account on each of the three paths that
    // send a TOKEN_ACCOUNT_STATE: direct, TOKEN_AMOUNT.TOKEN ALT fallback, and
    // TOKEN_ACCOUNT_STATE ALT refs.
    const REJECTED = 0xee;
    const resolved: Record<string, string> = {
      ALT_A: "OK2",
      ALT_B: "BAD2",
      ALT_C: "OK3",
      ALT_D: "BAD3",
    };
    const getContexts = vi.fn(
      async (input: any, types: ClearSignContextType[]) => {
        const request = input.requests?.[0];
        if (types[0] === ClearSignContextType.SOLANA_ALT_RESOLUTION)
          return [altResolutionCtx(resolved[request.altAddress]!)];
        if (types[0] === ClearSignContextType.SOLANA_TOKEN_ACCOUNT_STATE) {
          const tokenAccount = request.tokenAccount as string;
          return [
            {
              type: ClearSignContextType.SOLANA_TOKEN_ACCOUNT_STATE,
              payload: {
                mint: `MINT_${tokenAccount}`,
                owner: `OWNER_${tokenAccount}`,
                descriptor: new Uint8Array([
                  tokenAccount.startsWith("BAD") ? REJECTED : 0xaa,
                ]),
              },
              certificate: cert,
            } as any,
          ];
        }
        if (
          types[0] === ClearSignContextType.SOLANA_TOKEN_INFO &&
          input.mints[0].startsWith("MINT_")
        )
          return [tokenInfoCtxFor(input.mints[0])];
        return [];
      },
    );
    const { task, api } = makeTask(
      [],
      [],
      {
        ...NO_CHALLENGE_BOUND,
        tokenAccountStates: ["OK1", "BAD1"],
        tokenAmountAltRefs: [
          { altAddress: "ALT_A", entryIndex: 0 },
          { altAddress: "ALT_B", entryIndex: 0 },
        ],
        tokenAccountStateAltRefs: [
          { altAddress: "ALT_C", entryIndex: 0 },
          { altAddress: "ALT_D", entryIndex: 0 },
        ],
      },
      getContexts,
    );
    api.sendCommand.mockImplementation(async (cmd: unknown) => {
      if (cmd instanceof GetChallengeCommand) return challenge;
      if (
        cmd instanceof ProvideTokenAccountStateCommand &&
        cmd.args.payload.includes(REJECTED)
      ) {
        return CommandResultFactory({
          error: new InvalidStatusWordError("rejected"),
        });
      }
      return success;
    });

    const result = await task.run();

    expect(result).toEqual(
      CommandResultFactory({
        data: {
          tokenAccountOwners: {
            OK1: "OWNER_OK1",
            OK2: "OWNER_OK2",
            OK3: "OWNER_OK3",
          },
        },
      }),
    );
  });

  it("tokenAccountStateAltRefs: streams ALT_RESOLUTION, then TOKEN_ACCOUNT_STATE, then TOKEN_INFO for the attested mint", async () => {
    // The RESOLVE case: the state payload is the point (it seeds the device's
    // mint map), so no TOKEN_INFO is probed on the resolved address itself.
    const getContexts = vi.fn(
      async (_input: any, types: ClearSignContextType[]) => {
        if (types[0] === ClearSignContextType.SOLANA_ALT_RESOLUTION)
          return [altResolutionCtx("ATA3")];
        if (types[0] === ClearSignContextType.SOLANA_TOKEN_ACCOUNT_STATE)
          return [tokenAccountStateCtx("MINT4")];
        if (types[0] === ClearSignContextType.SOLANA_TOKEN_INFO)
          return [tokenInfoCtxFor("MINT4")];
        return [];
      },
    );
    const { task } = makeTask(
      [],
      [],
      {
        ...NO_CHALLENGE_BOUND,
        tokenAccountStateAltRefs: [{ altAddress: "ALT3", entryIndex: 2 }],
      },
      getContexts,
    );

    await task.run();

    expect(getContexts).toHaveBeenCalledWith(
      expect.objectContaining({
        requests: [
          expect.objectContaining({ altAddress: "ALT3", entryIndex: 2 }),
        ],
      }),
      [ClearSignContextType.SOLANA_ALT_RESOLUTION],
    );
    expect(getContexts).toHaveBeenCalledWith(
      expect.objectContaining({
        requests: [expect.objectContaining({ tokenAccount: "ATA3" })],
      }),
      [ClearSignContextType.SOLANA_TOKEN_ACCOUNT_STATE],
    );
    expect(getContexts).toHaveBeenCalledWith(
      expect.objectContaining({ mints: ["MINT4"] }),
      [ClearSignContextType.SOLANA_TOKEN_INFO],
    );
    // Never probed as a mint: that is the tokenAmountAltRefs order, and here it
    // would spend a CAL round-trip on an address known to be a token account.
    expect(getContexts).not.toHaveBeenCalledWith(
      expect.objectContaining({ mints: ["ATA3"] }),
      [ClearSignContextType.SOLANA_TOKEN_INFO],
    );
  });

  it("tokenAccountStateAltRefs: with no attested state, falls back to TOKEN_INFO for the resolved address", async () => {
    // The address was not a token account after all (a MINT_ASSOC mint, say).
    // This fallback is what lets build() strip the entry from mintAltRefs and
    // tokenAmountAltRefs.
    const getContexts = vi.fn(
      async (_input: any, types: ClearSignContextType[]) => {
        if (types[0] === ClearSignContextType.SOLANA_ALT_RESOLUTION)
          return [altResolutionCtx("MINT5")];
        if (types[0] === ClearSignContextType.SOLANA_TOKEN_ACCOUNT_STATE)
          return [];
        if (types[0] === ClearSignContextType.SOLANA_TOKEN_INFO)
          return [tokenInfoCtxFor("MINT5")];
        return [];
      },
    );
    const { task } = makeTask(
      [],
      [],
      {
        ...NO_CHALLENGE_BOUND,
        tokenAccountStateAltRefs: [{ altAddress: "ALT4", entryIndex: 0 }],
      },
      getContexts,
    );

    await task.run();

    expect(getContexts).toHaveBeenCalledWith(
      expect.objectContaining({ mints: ["MINT5"] }),
      [ClearSignContextType.SOLANA_TOKEN_INFO],
    );
  });

  it("tokenAccountStateAltRefs: skips an account whose TOKEN_ACCOUNT_STATE already reached the device", async () => {
    // The same ATA can be named directly by one instruction and through an ALT
    // by another; the device rejects the second TOKEN_ACCOUNT_STATE.
    const getContexts = vi.fn(
      async (_input: any, types: ClearSignContextType[]) => {
        if (types[0] === ClearSignContextType.SOLANA_ALT_RESOLUTION)
          return [altResolutionCtx("ATA6")];
        if (types[0] === ClearSignContextType.SOLANA_TOKEN_ACCOUNT_STATE)
          return [tokenAccountStateCtx("MINT6")];
        if (types[0] === ClearSignContextType.SOLANA_TOKEN_INFO)
          return [tokenInfoCtxFor("MINT6")];
        return [];
      },
    );
    const { task } = makeTask(
      [],
      [],
      {
        ...NO_CHALLENGE_BOUND,
        tokenAccountStates: ["ATA6"],
        tokenAccountStateAltRefs: [{ altAddress: "ALT5", entryIndex: 4 }],
      },
      getContexts,
    );

    await task.run();

    const stateFetches = getContexts.mock.calls.filter(
      (c) => c[1]?.[0] === ClearSignContextType.SOLANA_TOKEN_ACCOUNT_STATE,
    );
    expect(stateFetches).toHaveLength(1);
    const mintFetches = getContexts.mock.calls.filter(
      (c) => c[1]?.[0] === ClearSignContextType.SOLANA_TOKEN_INFO,
    );
    expect(mintFetches).toHaveLength(1);
  });

  it("trustedNameAltRefs: fetches TRUSTED_NAME for the address the plain altResolutions loop resolves", async () => {
    const getContexts = vi.fn(
      async (_input: any, types: ClearSignContextType[]) => {
        if (types[0] === ClearSignContextType.SOLANA_ALT_RESOLUTION)
          return [altResolutionCtx("RESOLVED_ADDR")];
        return [];
      },
    );
    const { task } = makeTask(
      [],
      [],
      {
        ...NO_CHALLENGE_BOUND,
        altResolutions: [{ altAddress: "ALT9", entryIndex: 7 }],
        trustedNameAltRefs: [{ altAddress: "ALT9", entryIndex: 7 }],
      },
      getContexts,
    );

    await task.run();

    expect(getContexts).toHaveBeenCalledWith(
      expect.objectContaining({
        requests: [
          expect.objectContaining({
            address: "RESOLVED_ADDR",
            types: ["token", "smart_contract"],
            sources: ["crypto_asset_list"],
          }),
        ],
      }),
      [ClearSignContextType.SOLANA_TRUSTED_NAME],
    );
  });

  it("trustedNameAltRefs: dedupes against a statically-named trustedNames address", async () => {
    const getContexts = vi.fn(
      async (_input: any, types: ClearSignContextType[]) => {
        if (types[0] === ClearSignContextType.SOLANA_ALT_RESOLUTION)
          return [altResolutionCtx("SAME")];
        return [];
      },
    );
    const { task } = makeTask(
      [],
      [],
      {
        ...NO_CHALLENGE_BOUND,
        trustedNames: ["SAME"],
        altResolutions: [{ altAddress: "ALT10", entryIndex: 0 }],
        trustedNameAltRefs: [{ altAddress: "ALT10", entryIndex: 0 }],
      },
      getContexts,
    );

    await task.run();

    const trustedNameCalls = getContexts.mock.calls.filter(
      (c) => c[1]?.[0] === ClearSignContextType.SOLANA_TRUSTED_NAME,
    );
    expect(trustedNameCalls).toHaveLength(1);
  });

  it("trustedNameAltRefs: an ALT ref that is not a trusted-name target fetches no TRUSTED_NAME", async () => {
    const getContexts = vi.fn(
      async (_input: any, types: ClearSignContextType[]) => {
        if (types[0] === ClearSignContextType.SOLANA_ALT_RESOLUTION)
          return [altResolutionCtx("UNRELATED")];
        return [];
      },
    );
    const { task } = makeTask(
      [],
      [],
      {
        ...NO_CHALLENGE_BOUND,
        altResolutions: [{ altAddress: "ALT11", entryIndex: 0 }],
      },
      getContexts,
    );

    await task.run();

    const trustedNameCalls = getContexts.mock.calls.filter(
      (c) => c[1]?.[0] === ClearSignContextType.SOLANA_TRUSTED_NAME,
    );
    expect(trustedNameCalls).toHaveLength(0);
  });

  // --- G-051 pinning warnings on unresolved descriptors ---

  it("tokenAccountStates: warns when TOKEN_ACCOUNT_STATE fetch returns no descriptor at all", async () => {
    const getContexts = vi.fn(async () => []);
    const { task, logger } = makeTask(
      [],
      [],
      { ...NO_CHALLENGE_BOUND, tokenAccountStates: ["ATA1"] },
      getContexts,
    );

    await task.run();

    expect(logger.warn).toHaveBeenCalledWith(
      "[run] TOKEN_ACCOUNT_STATE fetch returned no descriptor; instruction may be pinned",
      { data: { tokenAccount: "ATA1" } },
    );
  });

  it("mintAltRefs: warns and skips when ALT_RESOLUTION fetch returns no descriptor", async () => {
    const getContexts = vi.fn(
      async (_input: any, _types: ClearSignContextType[]) => [],
    );
    const { task, logger } = makeTask(
      [],
      [],
      {
        ...NO_CHALLENGE_BOUND,
        mintAltRefs: [{ altAddress: "ALT1", entryIndex: 0 }],
      },
      getContexts,
    );

    await task.run();

    expect(logger.warn).toHaveBeenCalledWith(
      "[run] ALT_RESOLUTION fetch failed for a MINT_ASSOC ref; instruction may be pinned",
      { data: { altAddress: "ALT1", entryIndex: 0 } },
    );
    const tokenInfoCalls = getContexts.mock.calls.filter(
      (c) => c[1]?.[0] === ClearSignContextType.SOLANA_TOKEN_INFO,
    );
    expect(tokenInfoCalls).toHaveLength(0);
  });

  it("mintAltRefs: warns and skips when ALT_RESOLUTION resolves to no address", async () => {
    const getContexts = vi.fn(
      async (_input: any, types: ClearSignContextType[]) => {
        if (types[0] === ClearSignContextType.SOLANA_ALT_RESOLUTION)
          return [altResolutionCtx(undefined as unknown as string)];
        return [];
      },
    );
    const { task, logger } = makeTask(
      [],
      [],
      {
        ...NO_CHALLENGE_BOUND,
        mintAltRefs: [{ altAddress: "ALT1", entryIndex: 0 }],
      },
      getContexts,
    );

    await task.run();

    expect(logger.warn).toHaveBeenCalledWith(
      "[run] ALT_RESOLUTION for a MINT_ASSOC ref resolved to no address; instruction may be pinned",
      { data: { altAddress: "ALT1", entryIndex: 0 } },
    );
  });

  it("tokenAmountAltRefs: warns and skips when ALT_RESOLUTION fetch returns no descriptor", async () => {
    const getContexts = vi.fn(async () => []);
    const { task, logger } = makeTask(
      [],
      [],
      {
        ...NO_CHALLENGE_BOUND,
        tokenAmountAltRefs: [{ altAddress: "ALT2", entryIndex: 1 }],
      },
      getContexts,
    );

    await task.run();

    expect(logger.warn).toHaveBeenCalledWith(
      "[run] ALT_RESOLUTION fetch failed for a TOKEN_AMOUNT.TOKEN ref; instruction may be pinned",
      { data: { altAddress: "ALT2", entryIndex: 1 } },
    );
  });

  it("tokenAmountAltRefs: warns when the resolved ATA's TOKEN_ACCOUNT_STATE fetch fails", async () => {
    const getContexts = vi.fn(
      async (_input: any, types: ClearSignContextType[]) => {
        if (types[0] === ClearSignContextType.SOLANA_ALT_RESOLUTION)
          return [altResolutionCtx("ATA2")];
        // TOKEN_INFO misses (not a mint) and TOKEN_ACCOUNT_STATE misses too.
        return [];
      },
    );
    const { task, logger } = makeTask(
      [],
      [],
      {
        ...NO_CHALLENGE_BOUND,
        tokenAmountAltRefs: [{ altAddress: "ALT2", entryIndex: 1 }],
      },
      getContexts,
    );

    await task.run();

    expect(logger.warn).toHaveBeenCalledWith(
      "[run] TOKEN_ACCOUNT_STATE fetch failed for a resolved TOKEN_AMOUNT.TOKEN ATA; instruction may be pinned",
      { data: { tokenAccount: "ATA2" } },
    );
  });

  it("tokenAmountAltRefs: warns when the attested state carries no mint", async () => {
    const getContexts = vi.fn(
      async (_input: any, types: ClearSignContextType[]) => {
        if (types[0] === ClearSignContextType.SOLANA_ALT_RESOLUTION)
          return [altResolutionCtx("ATA2")];
        if (types[0] === ClearSignContextType.SOLANA_TOKEN_ACCOUNT_STATE)
          return [tokenAccountStateCtx(undefined as unknown as string)];
        return [];
      },
    );
    const { task, logger } = makeTask(
      [],
      [],
      {
        ...NO_CHALLENGE_BOUND,
        tokenAmountAltRefs: [{ altAddress: "ALT2", entryIndex: 1 }],
      },
      getContexts,
    );

    await task.run();

    expect(logger.warn).toHaveBeenCalledWith(
      "[run] TOKEN_ACCOUNT_STATE for a resolved TOKEN_AMOUNT.TOKEN ATA carried no mint; instruction may be pinned",
      { data: { tokenAccount: "ATA2" } },
    );
  });

  it("tokenAmountAltRefs: warns when TOKEN_INFO fetch fails for the attested mint", async () => {
    const getContexts = vi.fn(
      async (_input: any, types: ClearSignContextType[]) => {
        if (types[0] === ClearSignContextType.SOLANA_ALT_RESOLUTION)
          return [altResolutionCtx("ATA2")];
        if (types[0] === ClearSignContextType.SOLANA_TOKEN_ACCOUNT_STATE)
          return [tokenAccountStateCtx("MINT3")];
        // TOKEN_INFO: optimistic probe on "ATA2" misses; the fallback probe
        // on the attested mint "MINT3" misses too.
        return [];
      },
    );
    const { task, logger } = makeTask(
      [],
      [],
      {
        ...NO_CHALLENGE_BOUND,
        tokenAmountAltRefs: [{ altAddress: "ALT2", entryIndex: 1 }],
      },
      getContexts,
    );

    await task.run();

    expect(logger.warn).toHaveBeenCalledWith(
      "[run] TOKEN_INFO fetch failed for a resolved TOKEN_AMOUNT.TOKEN mint; instruction may be pinned",
      { data: { mint: "MINT3" } },
    );
  });

  it("tokenAccountStateAltRefs: warns and skips when ALT_RESOLUTION fetch returns no descriptor", async () => {
    const getContexts = vi.fn(async () => []);
    const { task, logger } = makeTask(
      [],
      [],
      {
        ...NO_CHALLENGE_BOUND,
        tokenAccountStateAltRefs: [{ altAddress: "ALT5", entryIndex: 4 }],
      },
      getContexts,
    );

    await task.run();

    expect(logger.warn).toHaveBeenCalledWith(
      "[run] ALT_RESOLUTION fetch failed for a TOKEN_ACCOUNT_STATE ref; instruction may be pinned",
      { data: { altAddress: "ALT5", entryIndex: 4 } },
    );
  });

  it("tokenAccountStateAltRefs: warns and skips when ALT_RESOLUTION resolves to no address", async () => {
    const getContexts = vi.fn(
      async (_input: any, types: ClearSignContextType[]) => {
        if (types[0] === ClearSignContextType.SOLANA_ALT_RESOLUTION)
          return [altResolutionCtx(undefined as unknown as string)];
        return [];
      },
    );
    const { task, logger } = makeTask(
      [],
      [],
      {
        ...NO_CHALLENGE_BOUND,
        tokenAccountStateAltRefs: [{ altAddress: "ALT5", entryIndex: 4 }],
      },
      getContexts,
    );

    await task.run();

    expect(logger.warn).toHaveBeenCalledWith(
      "[run] ALT_RESOLUTION for a TOKEN_ACCOUNT_STATE ref resolved to no address; instruction may be pinned",
      { data: { altAddress: "ALT5", entryIndex: 4 } },
    );
  });

  it("fetchAndStreamTokenInfo: warns when TOKEN_INFO fetch returns no descriptor for a directly-streamed mint", async () => {
    const getContexts = vi.fn(
      async (_input: any, types: ClearSignContextType[]) => {
        if (types[0] === ClearSignContextType.SOLANA_TOKEN_ACCOUNT_STATE)
          return [tokenAccountStateCtx("MINT1")];
        return [];
      },
    );
    const { task, logger } = makeTask(
      [],
      [],
      { ...NO_CHALLENGE_BOUND, tokenAccountStates: ["ATA1"] },
      getContexts,
    );

    await task.run();

    expect(logger.warn).toHaveBeenCalledWith(
      "[run] TOKEN_INFO fetch returned no descriptor; instruction may be pinned",
      { data: { mint: "MINT1" } },
    );
  });

  it("returns a failed CommandResult when the device rejects GENERIC PREVIEW", async () => {
    const made = makeTask([], []);
    made.api.sendCommand.mockResolvedValue(
      CommandResultFactory({
        error: { _tag: "E", errorCode: 0x6a80, message: "no" } as any,
      }),
    );

    const result = await made.task.run();
    expect(isSuccessCommandResult(result)).toBe(false);
  });
});
