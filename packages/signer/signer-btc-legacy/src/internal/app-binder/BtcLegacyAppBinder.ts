import {
  CallTaskInAppDeviceAction,
  type CommandErrorResult,
  DeviceActionStatus,
  type DeviceManagementKit,
  type DeviceSessionId,
  type ExecuteDeviceActionReturnType,
  type InternalApi,
  type LoggerPublisherService,
  SendCommandInAppDeviceAction,
  UserInteractionRequired,
} from "@ledgerhq/device-management-kit";
import { inject, injectable } from "inversify";
import { of } from "rxjs";

import { type GetAddressDAReturnType } from "@api/app-binder/GetAddressDeviceActionTypes";
import { type GetExtendedPublicKeyDAReturnType } from "@api/app-binder/GetExtendedPublicKeyDeviceActionTypes";
import { type SignMessageDAReturnType } from "@api/app-binder/SignMessageDeviceActionTypes";
import { type SignTransactionDAReturnType } from "@api/app-binder/SignTransactionDeviceActionTypes";
import { type AddressFormat } from "@api/model/AddressOptions";
import { type LegacyCreateTransactionArg } from "@api/model/CreateTransactionArg";
import { type LegacyCoinProfile } from "@api/model/LegacyCoinProfile";
import { GetAddressCommand } from "@internal/app-binder/command/GetAddressCommand";
import { type BtcLegacyErrorCodes } from "@internal/app-binder/command/utils/btcLegacyApplicationErrors";
import { appBinderTypes } from "@internal/app-binder/di/appBinderTypes";
import {
  GetExtendedPublicKeyTask,
  validateExtendedPublicKeyPath,
} from "@internal/app-binder/task/GetExtendedPublicKeyTask";
import {
  SignMessageTask,
  validateSignMessageArgs,
} from "@internal/app-binder/task/SignMessageTask";
import { type SignTransactionTask } from "@internal/app-binder/task/SignTransactionTask";
import { externalTypes } from "@internal/externalTypes";

@injectable()
export class BtcLegacyAppBinder {
  constructor(
    @inject(externalTypes.Dmk) private readonly dmk: DeviceManagementKit,
    @inject(externalTypes.SessionId)
    private readonly sessionId: DeviceSessionId,
    @inject(externalTypes.Profile)
    private readonly profile: LegacyCoinProfile,
    @inject(appBinderTypes.SignTransactionTask)
    private readonly signTransactionTask: SignTransactionTask,
    @inject(externalTypes.DmkLoggerFactory)
    private readonly dmkLoggerFactory: (tag: string) => LoggerPublisherService,
  ) {}

  getAddress(args: {
    derivationPath: string;
    checkOnDevice: boolean;
    skipOpenApp: boolean;
    addressFormat?: AddressFormat;
  }): GetAddressDAReturnType {
    return this.dmk.executeDeviceAction({
      sessionId: this.sessionId,
      deviceAction: new SendCommandInAppDeviceAction({
        input: {
          command: new GetAddressCommand(args),
          appName: this.profile.appName,
          requiredUserInteraction: args.checkOnDevice
            ? UserInteractionRequired.VerifyAddress
            : UserInteractionRequired.None,
          skipOpenApp: args.skipOpenApp,
        },
        logger: this.dmkLoggerFactory("GetAddressCommand"),
      }),
    });
  }

  getExtendedPublicKey(args: {
    derivationPath: string;
    skipOpenApp: boolean;
  }): GetExtendedPublicKeyDAReturnType {
    const pathError = validateExtendedPublicKeyPath(args.derivationPath);
    if (pathError !== undefined) {
      return this.reject(pathError);
    }

    return this.dmk.executeDeviceAction({
      sessionId: this.sessionId,
      deviceAction: new CallTaskInAppDeviceAction({
        input: {
          task: async (internalApi: InternalApi) =>
            new GetExtendedPublicKeyTask(internalApi, {
              derivationPath: args.derivationPath,
              profile: this.profile,
            }).run(),
          appName: this.profile.appName,
          requiredUserInteraction: UserInteractionRequired.None,
          skipOpenApp: args.skipOpenApp,
        },
        logger: this.dmkLoggerFactory("GetExtendedPublicKeyTask"),
      }),
    });
  }

  signTransaction(args: {
    transaction: LegacyCreateTransactionArg;
    skipOpenApp: boolean;
  }): SignTransactionDAReturnType {
    const error = this.signTransactionTask.validate(args.transaction);
    if (error !== undefined) {
      return this.reject(error);
    }

    return this.dmk.executeDeviceAction({
      sessionId: this.sessionId,
      deviceAction: new CallTaskInAppDeviceAction({
        input: {
          task: async (internalApi: InternalApi) =>
            this.signTransactionTask.run(internalApi, args.transaction),
          appName: this.profile.appName,
          requiredUserInteraction: UserInteractionRequired.SignTransaction,
          skipOpenApp: args.skipOpenApp,
        },
        logger: this.dmkLoggerFactory("SignTransactionTask"),
      }),
    });
  }

  signMessage(args: {
    derivationPath: string;
    message: string | Uint8Array;
    skipOpenApp: boolean;
  }): SignMessageDAReturnType {
    const argsError = validateSignMessageArgs(
      args.derivationPath,
      args.message,
    );
    if (argsError !== undefined) {
      return this.reject(argsError);
    }

    return this.dmk.executeDeviceAction({
      sessionId: this.sessionId,
      deviceAction: new CallTaskInAppDeviceAction({
        input: {
          task: async (internalApi: InternalApi) =>
            new SignMessageTask(internalApi, {
              derivationPath: args.derivationPath,
              message: args.message,
            }).run(),
          appName: this.profile.appName,
          requiredUserInteraction: UserInteractionRequired.SignPersonalMessage,
          skipOpenApp: args.skipOpenApp,
        },
        logger: this.dmkLoggerFactory("SignMessageTask"),
      }),
    });
  }

  // Fails without running a device action, so that invalid arguments are
  // rejected before the app is opened and the user is prompted.
  private reject<Output, IntermediateValue>(
    error: CommandErrorResult<BtcLegacyErrorCodes>["error"],
  ): ExecuteDeviceActionReturnType<
    Output,
    CommandErrorResult<BtcLegacyErrorCodes>["error"],
    IntermediateValue
  > {
    return {
      observable: of({ status: DeviceActionStatus.Error, error }),
      cancel: () => undefined,
    };
  }
}
