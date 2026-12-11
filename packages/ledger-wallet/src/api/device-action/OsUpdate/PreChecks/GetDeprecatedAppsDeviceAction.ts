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

import { getOsVersion } from "@api/device-action/OsUpdate/Shared/Substeps/GetOsVersion";
import { goToDashboard } from "@api/device-action/OsUpdate/Shared/Substeps/GoToDashboard";
import { listInstalledApps } from "@api/device-action/OsUpdate/Shared/Substeps/ListInstalledApps";
import { waitForAppAndVersion } from "@api/device-action/OsUpdate/Shared/Substeps/WaitForAppAndVersion";

import { getDeprecatedApps } from "./Substeps/GetDeprecatedApps";
import {
  type GetDeprecatedAppsDAError,
  type GetDeprecatedAppsDAInput,
  type GetDeprecatedAppsDAIntermediateValue,
  type GetDeprecatedAppsDAInternalState,
  type GetDeprecatedAppsDAOutput,
  GetDeprecatedAppsSteps,
} from "./types";

export class GetDeprecatedAppsDeviceAction extends XStateDeviceAction<
  GetDeprecatedAppsDAOutput,
  GetDeprecatedAppsDAInput,
  GetDeprecatedAppsDAError,
  GetDeprecatedAppsDAIntermediateValue,
  GetDeprecatedAppsDAInternalState
> {
  protected override makeStateMachine(
    internalApi: InternalApi,
  ): DeviceActionStateMachine<
    GetDeprecatedAppsDAOutput,
    GetDeprecatedAppsDAInput,
    GetDeprecatedAppsDAError,
    GetDeprecatedAppsDAIntermediateValue,
    GetDeprecatedAppsDAInternalState
  > {
    type types = StateMachineTypes<
      GetDeprecatedAppsDAOutput,
      GetDeprecatedAppsDAInput,
      GetDeprecatedAppsDAError,
      GetDeprecatedAppsDAIntermediateValue,
      GetDeprecatedAppsDAInternalState
    >;

    return setup({
      types: {
        input: {} as types["input"],
        output: {} as types["output"],
        context: {} as types["context"],
      } as types,
      actors: {
        waitForAppAndVersion: waitForAppAndVersion(
          internalApi,
          this.input.unlockTimeout,
        ),
        goToDashboard: goToDashboard(internalApi, this.input.unlockTimeout),
        getOsVersion: fromPromise(getOsVersion(internalApi)),
        listInstalledApps: listInstalledApps(
          internalApi,
          this.input.unlockTimeout,
        ),
        getDeprecatedApps: fromPromise(getDeprecatedApps(internalApi)),
      },
      guards: {
        isDeviceOnDashboard: ({ context }) =>
          isDashboardName(context._internalState.currentApp),
        hasError: ({ context }) => context._internalState.error !== null,
        // Apps can only be installed on an onboarded device running its final OS
        canHaveInstalledApps: ({ context }) => {
          const { getOsVersionResponse } = context._internalState;
          return (
            getOsVersionResponse?.secureElementFlags.isOnboarded === true &&
            !getOsVersionResponse.isOsu &&
            !getOsVersionResponse.isBootloader
          );
        },
        hasInstalledApps: ({ context }) =>
          context._internalState.installedApps.length > 0,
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
      id: "GetDeprecatedAppsDeviceAction",
      initial: "WaitForAppAndVersion",
      context: ({ input }) => ({
        input: {
          unlockTimeout: input.unlockTimeout,
          targetOsVersion: input.targetOsVersion,
        },
        intermediateValue: {
          requiredUserInteraction: UserInteractionRequired.None,
          step: GetDeprecatedAppsSteps.Idle,
        },
        _internalState: {
          error: null,
          currentApp: null,
          getOsVersionResponse: null,
          installedApps: [],
          deprecatedApps: [],
        },
      }),
      states: {
        WaitForAppAndVersion: {
          entry: assign({
            intermediateValue: (_) => ({
              ..._.context.intermediateValue,
              step: GetDeprecatedAppsSteps.WaitForAppAndVersion,
            }),
          }),
          invoke: {
            src: "waitForAppAndVersion",
            input: ({ context }) => ({
              unlockTimeout: context.input.unlockTimeout,
            }),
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
                _internalState: (_) => {
                  return _.event.output.caseOf<GetDeprecatedAppsDAInternalState>(
                    {
                      Left: (error) => ({
                        ..._.context._internalState,
                        error,
                      }),
                      Right: (output) => ({
                        ..._.context._internalState,
                        currentApp: output.name,
                      }),
                    },
                  );
                },
              }),
              target: "CheckIfDeviceIsOnDashboard",
            },
            onError: {
              actions: "assignErrorFromEvent",
              target: "Error",
            },
          },
        },
        CheckIfDeviceIsOnDashboard: {
          always: [
            {
              guard: "hasError",
              target: "Error",
            },
            {
              guard: "isDeviceOnDashboard",
              target: "GetOsVersion",
            },
            {
              target: "GoToDashboard",
            },
          ],
        },
        GoToDashboard: {
          entry: assign({
            intermediateValue: (_) => ({
              ..._.context.intermediateValue,
              step: GetDeprecatedAppsSteps.GoToDashboard,
            }),
          }),
          invoke: {
            src: "goToDashboard",
            input: ({ context }) => ({
              unlockTimeout: context.input.unlockTimeout,
            }),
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
                _internalState: (_) => {
                  return _.event.output.caseOf<GetDeprecatedAppsDAInternalState>(
                    {
                      Left: (error) => ({
                        ..._.context._internalState,
                        error,
                      }),
                      Right: () => _.context._internalState,
                    },
                  );
                },
              }),
              target: "CheckGoToDashboard",
            },
            onError: {
              actions: "assignErrorFromEvent",
              target: "Error",
            },
          },
        },
        CheckGoToDashboard: {
          always: [
            {
              guard: "hasError",
              target: "Error",
            },
            {
              target: "WaitForAppAndVersion",
            },
          ],
        },
        GetOsVersion: {
          entry: assign({
            intermediateValue: (_) => ({
              ..._.context.intermediateValue,
              step: GetDeprecatedAppsSteps.GetOsVersion,
            }),
          }),
          invoke: {
            src: "getOsVersion",
            onDone: {
              actions: assign({
                _internalState: (_) => {
                  return _.event.output.caseOf<GetDeprecatedAppsDAInternalState>(
                    {
                      Left: (error) => ({
                        ..._.context._internalState,
                        error,
                      }),
                      Right: (getOsVersionResponse) => ({
                        ..._.context._internalState,
                        getOsVersionResponse,
                      }),
                    },
                  );
                },
              }),
              target: "CheckGetOsVersion",
            },
            onError: {
              actions: "assignErrorFromEvent",
              target: "Error",
            },
          },
        },
        CheckGetOsVersion: {
          always: [
            {
              guard: "hasError",
              target: "Error",
            },
            {
              guard: "canHaveInstalledApps",
              target: "ListInstalledApps",
            },
            {
              target: "Success",
            },
          ],
        },
        ListInstalledApps: {
          entry: assign({
            intermediateValue: (_) => ({
              ..._.context.intermediateValue,
              step: GetDeprecatedAppsSteps.ListInstalledApps,
            }),
          }),
          invoke: {
            src: "listInstalledApps",
            input: ({ context }) => ({
              unlockTimeout: context.input.unlockTimeout,
            }),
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
                _internalState: (_) => {
                  return _.event.output.caseOf<GetDeprecatedAppsDAInternalState>(
                    {
                      Left: (error) => ({
                        ..._.context._internalState,
                        error,
                      }),
                      Right: (output) => ({
                        ..._.context._internalState,
                        installedApps: output.installedApps
                          .filter((app) => app.name !== "")
                          .map((app) => app.name),
                      }),
                    },
                  );
                },
              }),
              target: "CheckListInstalledApps",
            },
            onError: {
              actions: "assignErrorFromEvent",
              target: "Error",
            },
          },
        },
        CheckListInstalledApps: {
          always: [
            {
              guard: "hasError",
              target: "Error",
            },
            {
              guard: "hasInstalledApps",
              target: "GetDeprecatedApps",
            },
            {
              target: "Success",
            },
          ],
        },
        GetDeprecatedApps: {
          entry: assign({
            intermediateValue: (_) => ({
              ..._.context.intermediateValue,
              step: GetDeprecatedAppsSteps.GetDeprecatedApps,
            }),
          }),
          invoke: {
            src: "getDeprecatedApps",
            input: ({ context }) => ({
              getOsVersionResponse:
                context._internalState.getOsVersionResponse!,
              targetOsVersion: context.input.targetOsVersion,
              installedApps: context._internalState.installedApps,
            }),
            onDone: {
              actions: assign({
                _internalState: (_) => {
                  return _.event.output.caseOf<GetDeprecatedAppsDAInternalState>(
                    {
                      Left: (error) => ({
                        ..._.context._internalState,
                        error,
                      }),
                      Right: (deprecatedApps) => ({
                        ..._.context._internalState,
                        deprecatedApps,
                      }),
                    },
                  );
                },
              }),
              target: "CheckGetDeprecatedApps",
            },
            onError: {
              actions: "assignErrorFromEvent",
              target: "Error",
            },
          },
        },
        CheckGetDeprecatedApps: {
          always: [
            {
              guard: "hasError",
              target: "Error",
            },
            {
              target: "Success",
            },
          ],
        },
        Success: {
          type: "final",
        },
        Error: {
          type: "final",
        },
      },
      output: ({ context }) =>
        context._internalState.error !== null
          ? Left(context._internalState.error)
          : Right(context._internalState.deprecatedApps),
    });
  }
}
