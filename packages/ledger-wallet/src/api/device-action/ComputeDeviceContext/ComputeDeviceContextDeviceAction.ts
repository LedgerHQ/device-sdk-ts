import {
  type DeviceActionStateMachine,
  type InternalApi,
  isDashboardName,
  type StateMachineTypes,
  UserInteractionRequired,
  XStateDeviceAction,
} from "@ledgerhq/device-management-kit";
import { Left, Right } from "purify-ts";
import { assign, fromPromise, setup } from "xstate";

import { isCustomLockScreenSupported } from "@api/customLockScreenUtils/screenSpecs";
import { getOsVersion } from "@api/device-action/OsUpdate/Shared/Substeps/GetOsVersion";
import { goToDashboard } from "@api/device-action/OsUpdate/Shared/Substeps/GoToDashboard";
import { waitForAppAndVersion } from "@api/device-action/OsUpdate/Shared/Substeps/WaitForAppAndVersion";

import { genuineCheck } from "./Substeps/GenuineCheck";
import { getCustomLockScreenInfo } from "./Substeps/GetCustomLockScreenInfo";
import { getDeviceMetadata } from "./Substeps/GetDeviceMetadata";
import { getDeviceName } from "./Substeps/GetDeviceName";
import { resolveOsUpdatePath } from "./Substeps/ResolveOsUpdatePath";
import { buildDeviceContext } from "./buildDeviceContext";
import { ComputeDeviceContextError } from "./ComputeDeviceContextDeviceActionErrors";
import {
  type ComputeDeviceContextDAError,
  type ComputeDeviceContextDAInput,
  type ComputeDeviceContextDAIntermediateValue,
  type ComputeDeviceContextDAInternalState,
  type ComputeDeviceContextDAOutput,
  ComputeDeviceContextSteps,
} from "./types";

const DEFAULT_UNLOCK_TIMEOUT_MS = 60_000;

/**
 * Compute the whole device context needed by My Ledger: model, name, storage,
 * firmware and available OS updates, languages, apps and custom lock screen.
 *
 * Returns `{ outcome: "ready", context }` for an unlocked, seeded and genuine
 * device, or `{ outcome: "blocked", reason }` when the device cannot be used
 * (not seeded, bootloader mode, OSU mode or counterfeit).
 * A device that is locked or disconnects results in the matching required
 * interaction or error, so that the caller can retry.
 */
export class ComputeDeviceContextDeviceAction extends XStateDeviceAction<
  ComputeDeviceContextDAOutput,
  ComputeDeviceContextDAInput,
  ComputeDeviceContextDAError,
  ComputeDeviceContextDAIntermediateValue,
  ComputeDeviceContextDAInternalState
> {
  protected override makeStateMachine(
    internalApi: InternalApi,
  ): DeviceActionStateMachine<
    ComputeDeviceContextDAOutput,
    ComputeDeviceContextDAInput,
    ComputeDeviceContextDAError,
    ComputeDeviceContextDAIntermediateValue,
    ComputeDeviceContextDAInternalState
  > {
    type types = StateMachineTypes<
      ComputeDeviceContextDAOutput,
      ComputeDeviceContextDAInput,
      ComputeDeviceContextDAError,
      ComputeDeviceContextDAIntermediateValue,
      ComputeDeviceContextDAInternalState
    >;

    const unlockTimeout = this.input.unlockTimeout ?? DEFAULT_UNLOCK_TIMEOUT_MS;
    const deviceModel = internalApi.getDeviceModel();

    return setup({
      types: {
        input: {} as types["input"],
        output: {} as types["output"],
        context: {} as types["context"],
      } as types,
      actors: {
        waitForAppAndVersion: waitForAppAndVersion(internalApi, unlockTimeout),
        goToDashboard: goToDashboard(internalApi, unlockTimeout),
        getOsVersion: fromPromise(getOsVersion(internalApi)),
        genuineCheck: genuineCheck(internalApi, unlockTimeout),
        getDeviceName: fromPromise(getDeviceName(internalApi)),
        getDeviceMetadata: getDeviceMetadata(internalApi, unlockTimeout),
        getCustomLockScreenInfo: getCustomLockScreenInfo(
          internalApi,
          unlockTimeout,
        ),
        resolveOsUpdatePath: resolveOsUpdatePath(internalApi, unlockTimeout),
      },
      guards: {
        isDeviceOnDashboard: ({ context }) =>
          isDashboardName(context._internalState.currentApp),
        hasError: ({ context }) => context._internalState.error !== null,
        isBlocked: ({ context }) =>
          context._internalState.blockedReason !== null,
        supportsCustomLockScreen: () =>
          isCustomLockScreenSupported(deviceModel.id),
      },
      actions: {
        assignErrorFromEvent: assign({
          _internalState: (_) => ({
            ..._.context._internalState,
            error: _.event["error"], // NOTE: should never happen
          }),
        }),
      },
    }).createMachine({
      id: "ComputeDeviceContextDeviceAction",
      initial: "WaitForAppAndVersion",
      context: ({ input }) => ({
        input: { unlockTimeout: input.unlockTimeout },
        intermediateValue: {
          requiredUserInteraction: UserInteractionRequired.None,
          step: ComputeDeviceContextSteps.Idle,
        },
        _internalState: {
          error: null,
          currentApp: null,
          getOsVersionResponse: null,
          blockedReason: null,
          name: null,
          metadata: null,
          customLockScreen: null,
          osUpdates: [],
        },
      }),
      states: {
        WaitForAppAndVersion: {
          entry: assign({
            intermediateValue: (_) => ({
              ..._.context.intermediateValue,
              step: ComputeDeviceContextSteps.WaitForAppAndVersion,
            }),
          }),
          invoke: {
            src: "waitForAppAndVersion",
            input: () => ({ unlockTimeout }),
            onSnapshot: {
              actions: assign({
                intermediateValue: (_) => ({
                  ..._.event.snapshot.context.intermediateValue,
                  step: _.context.intermediateValue.step,
                }),
              }),
            },
            onDone: {
              actions: assign({
                _internalState: (_) =>
                  _.event.output.caseOf<ComputeDeviceContextDAInternalState>({
                    Left: (error) => ({ ..._.context._internalState, error }),
                    Right: (output) => ({
                      ..._.context._internalState,
                      currentApp: output.name,
                    }),
                  }),
              }),
              target: "CheckIfDeviceIsOnDashboard",
            },
            onError: { actions: "assignErrorFromEvent", target: "Error" },
          },
        },
        CheckIfDeviceIsOnDashboard: {
          always: [
            { guard: "hasError", target: "Error" },
            { guard: "isDeviceOnDashboard", target: "GetOsVersion" },
            { target: "GoToDashboard" },
          ],
        },
        GoToDashboard: {
          entry: assign({
            intermediateValue: (_) => ({
              ..._.context.intermediateValue,
              step: ComputeDeviceContextSteps.GoToDashboard,
            }),
          }),
          invoke: {
            src: "goToDashboard",
            input: () => ({ unlockTimeout }),
            onSnapshot: {
              actions: assign({
                intermediateValue: (_) => ({
                  ..._.event.snapshot.context.intermediateValue,
                  step: _.context.intermediateValue.step,
                }),
              }),
            },
            onDone: {
              actions: assign({
                _internalState: (_) =>
                  _.event.output.caseOf<ComputeDeviceContextDAInternalState>({
                    Left: (error) => ({ ..._.context._internalState, error }),
                    Right: () => _.context._internalState,
                  }),
              }),
              target: "CheckGoToDashboard",
            },
            onError: { actions: "assignErrorFromEvent", target: "Error" },
          },
        },
        CheckGoToDashboard: {
          always: [
            { guard: "hasError", target: "Error" },
            { target: "WaitForAppAndVersion" },
          ],
        },
        GetOsVersion: {
          entry: assign({
            intermediateValue: (_) => ({
              ..._.context.intermediateValue,
              step: ComputeDeviceContextSteps.GetOsVersion,
            }),
          }),
          invoke: {
            src: "getOsVersion",
            onDone: {
              actions: assign({
                _internalState: (_) =>
                  _.event.output.caseOf<ComputeDeviceContextDAInternalState>({
                    Left: (error) => ({ ..._.context._internalState, error }),
                    Right: (getOsVersionResponse) => ({
                      ..._.context._internalState,
                      getOsVersionResponse,
                      blockedReason: getOsVersionResponse.isBootloader
                        ? "bootloader_mode"
                        : getOsVersionResponse.isOsu
                          ? "osu_mode"
                          : !getOsVersionResponse.secureElementFlags.isOnboarded
                            ? "unseeded"
                            : null,
                    }),
                  }),
              }),
              target: "CheckGetOsVersion",
            },
            onError: { actions: "assignErrorFromEvent", target: "Error" },
          },
        },
        CheckGetOsVersion: {
          always: [
            { guard: "hasError", target: "Error" },
            { guard: "isBlocked", target: "Blocked" },
            { target: "GenuineCheck" },
          ],
        },
        GenuineCheck: {
          entry: assign({
            intermediateValue: (_) => ({
              ..._.context.intermediateValue,
              step: ComputeDeviceContextSteps.GenuineCheck,
            }),
          }),
          invoke: {
            src: "genuineCheck",
            input: () => ({ unlockTimeout }),
            onSnapshot: {
              actions: assign({
                intermediateValue: (_) => ({
                  ..._.event.snapshot.context.intermediateValue,
                  step: _.context.intermediateValue.step,
                }),
              }),
            },
            onDone: {
              actions: assign({
                _internalState: (_) =>
                  _.event.output.caseOf<ComputeDeviceContextDAInternalState>({
                    Left: (error) => ({ ..._.context._internalState, error }),
                    Right: ({ isGenuine }) => ({
                      ..._.context._internalState,
                      blockedReason: isGenuine ? null : "counterfeit",
                    }),
                  }),
              }),
              target: "CheckGenuineCheck",
            },
            onError: { actions: "assignErrorFromEvent", target: "Error" },
          },
        },
        CheckGenuineCheck: {
          always: [
            { guard: "hasError", target: "Error" },
            { guard: "isBlocked", target: "Blocked" },
            { target: "GetDeviceName" },
          ],
        },
        GetDeviceName: {
          entry: assign({
            intermediateValue: (_) => ({
              ..._.context.intermediateValue,
              step: ComputeDeviceContextSteps.GetDeviceName,
            }),
          }),
          invoke: {
            src: "getDeviceName",
            onDone: {
              actions: assign({
                // The name is not essential: fall back to the model name
                _internalState: (_) => ({
                  ..._.context._internalState,
                  name: _.event.output.caseOf({
                    Left: () => deviceModel.productName,
                    Right: (name) =>
                      name === "" ? deviceModel.productName : name,
                  }),
                }),
              }),
              target: "GetDeviceMetadata",
            },
            onError: { actions: "assignErrorFromEvent", target: "Error" },
          },
        },
        GetDeviceMetadata: {
          entry: assign({
            intermediateValue: (_) => ({
              ..._.context.intermediateValue,
              step: ComputeDeviceContextSteps.GetDeviceMetadata,
            }),
          }),
          invoke: {
            src: "getDeviceMetadata",
            input: () => ({ unlockTimeout }),
            onSnapshot: {
              actions: assign({
                intermediateValue: (_) => ({
                  ..._.event.snapshot.context.intermediateValue,
                  step: _.context.intermediateValue.step,
                }),
              }),
            },
            onDone: {
              actions: assign({
                _internalState: (_) =>
                  _.event.output.caseOf<ComputeDeviceContextDAInternalState>({
                    Left: (error) => ({ ..._.context._internalState, error }),
                    Right: (metadata) => ({
                      ..._.context._internalState,
                      metadata,
                    }),
                  }),
              }),
              target: "CheckGetDeviceMetadata",
            },
            onError: { actions: "assignErrorFromEvent", target: "Error" },
          },
        },
        CheckGetDeviceMetadata: {
          always: [
            { guard: "hasError", target: "Error" },
            {
              guard: "supportsCustomLockScreen",
              target: "GetCustomLockScreenInfo",
            },
            { target: "ResolveOsUpdatePath" },
          ],
        },
        GetCustomLockScreenInfo: {
          entry: assign({
            intermediateValue: (_) => ({
              ..._.context.intermediateValue,
              step: ComputeDeviceContextSteps.GetCustomLockScreenInfo,
            }),
          }),
          invoke: {
            src: "getCustomLockScreenInfo",
            input: () => ({ unlockTimeout }),
            onSnapshot: {
              actions: assign({
                intermediateValue: (_) => ({
                  ..._.event.snapshot.context.intermediateValue,
                  step: _.context.intermediateValue.step,
                }),
              }),
            },
            onDone: {
              actions: assign({
                _internalState: (_) =>
                  _.event.output.caseOf<ComputeDeviceContextDAInternalState>({
                    Left: (error) => ({ ..._.context._internalState, error }),
                    Right: (customLockScreen) => ({
                      ..._.context._internalState,
                      customLockScreen,
                    }),
                  }),
              }),
              target: "CheckGetCustomLockScreenInfo",
            },
            onError: { actions: "assignErrorFromEvent", target: "Error" },
          },
        },
        CheckGetCustomLockScreenInfo: {
          always: [
            { guard: "hasError", target: "Error" },
            { target: "ResolveOsUpdatePath" },
          ],
        },
        ResolveOsUpdatePath: {
          entry: assign({
            intermediateValue: (_) => ({
              ..._.context.intermediateValue,
              step: ComputeDeviceContextSteps.ResolveOsUpdatePath,
            }),
          }),
          invoke: {
            src: "resolveOsUpdatePath",
            input: () => ({ unlockTimeout }),
            onSnapshot: {
              actions: assign({
                intermediateValue: (_) => ({
                  ..._.event.snapshot.context.intermediateValue,
                  step: _.context.intermediateValue.step,
                }),
              }),
            },
            onDone: {
              actions: assign({
                _internalState: (_) =>
                  _.event.output.caseOf<ComputeDeviceContextDAInternalState>({
                    Left: (error) => ({ ..._.context._internalState, error }),
                    Right: (osUpdates) => ({
                      ..._.context._internalState,
                      osUpdates,
                    }),
                  }),
              }),
              target: "CheckResolveOsUpdatePath",
            },
            onError: { actions: "assignErrorFromEvent", target: "Error" },
          },
        },
        CheckResolveOsUpdatePath: {
          always: [
            { guard: "hasError", target: "Error" },
            { target: "Success" },
          ],
        },
        Blocked: { type: "final" },
        Success: { type: "final" },
        Error: { type: "final" },
      },
      output: ({ context }) => {
        const { error, blockedReason, name, metadata, customLockScreen } =
          context._internalState;
        if (error !== null) {
          return Left(error);
        }
        if (blockedReason !== null) {
          return Right({ outcome: "blocked", reason: blockedReason });
        }
        if (name === null || metadata === null) {
          return Left(
            new ComputeDeviceContextError("Device context is incomplete"),
          );
        }
        return Right({
          outcome: "ready",
          context: buildDeviceContext({
            deviceModel,
            name,
            metadata,
            customLockScreen: customLockScreen ?? {
              hasCustomLockScreen: false,
            },
            osUpdates: context._internalState.osUpdates,
          }),
        });
      },
    });
  }
}
