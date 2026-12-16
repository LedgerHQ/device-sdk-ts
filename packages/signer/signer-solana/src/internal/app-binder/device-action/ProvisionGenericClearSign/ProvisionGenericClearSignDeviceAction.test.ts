import { type ContextModule } from "@ledgerhq/context-module";
import {
  CommandResultFactory,
  type DeviceActionState,
  DeviceActionStatus,
  DeviceModelId,
  DeviceSessionStateType,
  DeviceStatus,
} from "@ledgerhq/device-management-kit";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  type ProvisionGenericClearSignDAError,
  type ProvisionGenericClearSignDAInput,
  type ProvisionGenericClearSignDAIntermediateValue,
  type ProvisionGenericClearSignDAOutput,
} from "@api/app-binder/ProvisionGenericClearSignDeviceActionTypes";
import { SolanaAppCommandError } from "@internal/app-binder/command/utils/SolanaApplicationErrors";
import { makeDeviceActionInternalApiMock } from "@internal/app-binder/device-action/__test-utils__/makeInternalApi";

import { ProvisionGenericClearSignDeviceAction } from "./ProvisionGenericClearSignDeviceAction";

const defaultDerivation = "44'/501'/0'/0'";
const exampleTx = new Uint8Array([0xde, 0xad, 0xbe, 0xef]);
const contextModuleStub = { getContexts: vi.fn() } as unknown as ContextModule;

let apiMock: ReturnType<typeof makeDeviceActionInternalApiMock>;
let buildMock: ReturnType<typeof vi.fn>;
let provideMock: ReturnType<typeof vi.fn>;
let finalizeMock: ReturnType<typeof vi.fn>;

function extractDeps() {
  return {
    buildGenericClearSignContext: buildMock,
    provideGenericClearSignContext: provideMock,
    finalizeGenericClearSign: finalizeMock,
  };
}

const input: ProvisionGenericClearSignDAInput = {
  derivationPath: defaultDerivation,
  transaction: exampleTx,
  contextModule: contextModuleStub,
};

function run(
  onComplete: (
    states: DeviceActionState<
      ProvisionGenericClearSignDAOutput,
      ProvisionGenericClearSignDAError,
      ProvisionGenericClearSignDAIntermediateValue
    >[],
  ) => void,
  onError: (e: unknown) => void,
) {
  const action = new ProvisionGenericClearSignDeviceAction({ input });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  vi.spyOn(action, "extractDependencies").mockReturnValue(extractDeps() as any);
  const { observable } = action._execute(apiMock);
  const states: DeviceActionState<
    ProvisionGenericClearSignDAOutput,
    ProvisionGenericClearSignDAError,
    ProvisionGenericClearSignDAIntermediateValue
  >[] = [];
  observable.subscribe({
    next: (s) => states.push(s),
    error: onError,
    complete: () => onComplete(states),
  });
}

describe("ProvisionGenericClearSignDeviceAction", () => {
  beforeEach(() => {
    apiMock = makeDeviceActionInternalApiMock();
    apiMock.getDeviceSessionState.mockReturnValue({
      sessionStateType: DeviceSessionStateType.ReadyWithoutSecureChannel,
      deviceStatus: DeviceStatus.CONNECTED,
      installedApps: [],
      currentApp: { name: "Solana", version: "1.18.0" },
      deviceModelId: DeviceModelId.NANO_X,
      isSecureConnectionAllowed: true,
    });
    buildMock = vi.fn().mockResolvedValue({
      mode: "full",
      poolContexts: [],
      instructionInfoContexts: [],

      unrecognizedProgramIds: [],
      staleDescriptor: false,
    });
    provideMock = vi
      .fn()
      .mockResolvedValue(
        CommandResultFactory({ data: { tokenAccountOwners: {} } }),
      );
    finalizeMock = vi
      .fn()
      .mockResolvedValue(CommandResultFactory({ data: undefined }));
  });

  it("build (recognised) then provide then finalize then prepared", () =>
    new Promise<void>((resolve, reject) => {
      run((states) => {
        try {
          expect(buildMock).toHaveBeenCalled();
          expect(provideMock).toHaveBeenCalled();
          expect(finalizeMock).toHaveBeenCalled();
          const last = states[states.length - 1]!;
          expect(last.status).toBe(DeviceActionStatus.Completed);
          expect(
            last.status === DeviceActionStatus.Completed && last.output,
          ).toEqual(expect.objectContaining({ status: "prepared" }));
          resolve();
        } catch (e) {
          reject(e);
        }
      }, reject);
    }));

  it("outputs the token account owners attested while providing", () =>
    new Promise<void>((resolve, reject) => {
      provideMock.mockResolvedValue(
        CommandResultFactory({
          data: { tokenAccountOwners: { TokenAcc: "Owner" } },
        }),
      );
      run((states) => {
        try {
          const last = states[states.length - 1]!;
          expect(
            last.status === DeviceActionStatus.Completed && last.output,
          ).toEqual(
            expect.objectContaining({
              status: "prepared",
              tokenAccountOwners: { TokenAcc: "Owner" },
            }),
          );
          resolve();
        } catch (e) {
          reject(e);
        }
      }, reject);
    }));

  it("build mode none then degraded (no provide, no finalize)", () =>
    new Promise<void>((resolve, reject) => {
      buildMock.mockResolvedValue({
        mode: "none",
        poolContexts: [],
        instructionInfoContexts: [],

        unrecognizedProgramIds: [],
        staleDescriptor: false,
      });
      run((states) => {
        try {
          expect(provideMock).not.toHaveBeenCalled();
          expect(finalizeMock).not.toHaveBeenCalled();
          const last = states[states.length - 1]!;
          expect(
            last.status === DeviceActionStatus.Completed && last.output,
          ).toEqual(expect.objectContaining({ status: "degraded" }));
          resolve();
        } catch (e) {
          reject(e);
        }
      }, reject);
    }));

  it("build mode none with staleDescriptor propagates it to the output", () =>
    new Promise<void>((resolve, reject) => {
      buildMock.mockResolvedValue({
        mode: "none",
        poolContexts: [],
        instructionInfoContexts: [],
        unrecognizedProgramIds: [],
        staleDescriptor: true,
      });
      run((states) => {
        try {
          expect(provideMock).not.toHaveBeenCalled();
          expect(finalizeMock).not.toHaveBeenCalled();
          const last = states[states.length - 1]!;
          expect(
            last.status === DeviceActionStatus.Completed && last.output,
          ).toEqual(
            expect.objectContaining({
              status: "degraded",
              staleDescriptor: true,
            }),
          );
          resolve();
        } catch (e) {
          reject(e);
        }
      }, reject);
    }));

  it("build mode full without staleDescriptor reports it false on the output", () =>
    new Promise<void>((resolve, reject) => {
      run((states) => {
        try {
          const last = states[states.length - 1]!;
          expect(
            last.status === DeviceActionStatus.Completed && last.output,
          ).toEqual(expect.objectContaining({ staleDescriptor: false }));
          resolve();
        } catch (e) {
          reject(e);
        }
      }, reject);
    }));

  it("provide fails then degraded (no finalize)", () =>
    new Promise<void>((resolve, reject) => {
      provideMock.mockResolvedValue(
        CommandResultFactory({
          error: new SolanaAppCommandError({
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            ...({ errorCode: "6982", message: "streaming failed" } as any),
          }),
        }),
      );
      run((states) => {
        try {
          expect(finalizeMock).not.toHaveBeenCalled();
          const last = states[states.length - 1]!;
          expect(
            last.status === DeviceActionStatus.Completed && last.output,
          ).toEqual(expect.objectContaining({ status: "degraded" }));
          resolve();
        } catch (e) {
          reject(e);
        }
      }, reject);
    }));

  it("provide throws then degraded (no finalize)", () =>
    new Promise<void>((resolve, reject) => {
      provideMock.mockRejectedValue(new Error("stream boom"));
      run((states) => {
        try {
          expect(finalizeMock).not.toHaveBeenCalled();
          const last = states[states.length - 1]!;
          expect(
            last.status === DeviceActionStatus.Completed && last.output,
          ).toEqual(expect.objectContaining({ status: "degraded" }));
          resolve();
        } catch (e) {
          reject(e);
        }
      }, reject);
    }));

  it("finalize descriptor-validity error then degraded", () =>
    new Promise<void>((resolve, reject) => {
      finalizeMock.mockResolvedValue(
        CommandResultFactory({
          error: new SolanaAppCommandError({
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            ...({ errorCode: "6a80", message: "incomplete" } as any),
          }),
        }),
      );
      run((states) => {
        try {
          expect(finalizeMock).toHaveBeenCalled();
          const last = states[states.length - 1]!;
          expect(
            last.status === DeviceActionStatus.Completed && last.output,
          ).toEqual(expect.objectContaining({ status: "degraded" }));
          resolve();
        } catch (e) {
          reject(e);
        }
      }, reject);
    }));

  it("build throws then degraded (no provide, no finalize)", () =>
    new Promise<void>((resolve, reject) => {
      buildMock.mockRejectedValue(new Error("context module error"));
      run((states) => {
        try {
          expect(provideMock).not.toHaveBeenCalled();
          expect(finalizeMock).not.toHaveBeenCalled();
          const last = states[states.length - 1]!;
          expect(
            last.status === DeviceActionStatus.Completed && last.output,
          ).toEqual(expect.objectContaining({ status: "degraded" }));
          resolve();
        } catch (e) {
          reject(e);
        }
      }, reject);
    }));

  it("finalize throws then degraded", () =>
    new Promise<void>((resolve, reject) => {
      finalizeMock.mockRejectedValue(new Error("transport error"));
      run((states) => {
        try {
          expect(finalizeMock).toHaveBeenCalled();
          const last = states[states.length - 1]!;
          expect(
            last.status === DeviceActionStatus.Completed && last.output,
          ).toEqual(expect.objectContaining({ status: "degraded" }));
          resolve();
        } catch (e) {
          reject(e);
        }
      }, reject);
    }));
});
