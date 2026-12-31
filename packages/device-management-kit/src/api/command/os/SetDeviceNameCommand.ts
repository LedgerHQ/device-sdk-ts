import { type Apdu } from "@api/apdu/model/Apdu";
import { ApduBuilder, type ApduBuilderArgs } from "@api/apdu/utils/ApduBuilder";
import { type Command } from "@api/command/Command";
import {
  type CommandResult,
  CommandResultFactory,
} from "@api/command/model/CommandResult";
import { CommandUtils } from "@api/command/utils/CommandUtils";
import { GlobalCommandErrorHandler } from "@api/command/utils/GlobalCommandError";
import { type ApduResponse } from "@api/device-session/ApduResponse";

export type SetDeviceNameArgs = {
  /**
   * The new name of the device. The maximum length depends on the device
   * firmware and is not enforced by this command.
   */
  readonly name: string;
};

export type SetDeviceNameCommandResult = CommandResult<void>;

/**
 * Command to set the name of the device.
 * The user has to confirm the change on the device, a refusal results in an
 * `ActionRefusedError`.
 */
export class SetDeviceNameCommand implements Command<void, SetDeviceNameArgs> {
  readonly name = "setDeviceName";
  readonly args: SetDeviceNameArgs;

  constructor(args: SetDeviceNameArgs) {
    this.args = args;
  }

  getApdu(): Apdu {
    const setDeviceNameArgs: ApduBuilderArgs = {
      cla: 0xe0,
      ins: 0xd4,
      p1: 0x00,
      p2: 0x00,
    };
    return new ApduBuilder(setDeviceNameArgs)
      .addBufferToData(new TextEncoder().encode(this.args.name))
      .build();
  }

  parseResponse(apduResponse: ApduResponse): SetDeviceNameCommandResult {
    if (CommandUtils.isSuccessResponse(apduResponse)) {
      return CommandResultFactory({ data: undefined });
    }
    return CommandResultFactory({
      error: GlobalCommandErrorHandler.handle(apduResponse),
    });
  }
}
