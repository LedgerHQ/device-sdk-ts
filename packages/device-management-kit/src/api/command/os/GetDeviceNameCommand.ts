import { type Apdu } from "@api/apdu/model/Apdu";
import { ApduBuilder, type ApduBuilderArgs } from "@api/apdu/utils/ApduBuilder";
import { ApduParser } from "@api/apdu/utils/ApduParser";
import { type Command } from "@api/command/Command";
import {
  type CommandResult,
  CommandResultFactory,
} from "@api/command/model/CommandResult";
import { CommandUtils } from "@api/command/utils/CommandUtils";
import { GlobalCommandErrorHandler } from "@api/command/utils/GlobalCommandError";
import { type ApduResponse } from "@api/device-session/ApduResponse";

/**
 * Status words returned by a device that has not been onboarded yet, for which
 * no name is set.
 */
const NOT_ONBOARDED_STATUS_WORDS = [0x6d07, 0x6611];

export type GetDeviceNameResponse = {
  /**
   * The name of the device. Empty when the device has not been onboarded yet.
   */
  readonly name: string;
};

export type GetDeviceNameCommandResult = CommandResult<GetDeviceNameResponse>;

/**
 * Command to get the name of the device.
 * An empty name is returned when the device is not onboarded.
 */
export class GetDeviceNameCommand
  implements Command<GetDeviceNameResponse, void>
{
  readonly name = "getDeviceName";
  readonly args = undefined;

  getApdu(): Apdu {
    const getDeviceNameArgs: ApduBuilderArgs = {
      cla: 0xe0,
      ins: 0xd2,
      p1: 0x00,
      p2: 0x00,
    };
    return new ApduBuilder(getDeviceNameArgs).build();
  }

  parseResponse(apduResponse: ApduResponse): GetDeviceNameCommandResult {
    const statusCode =
      (apduResponse.statusCode[0]! << 8) | apduResponse.statusCode[1]!;
    if (NOT_ONBOARDED_STATUS_WORDS.includes(statusCode)) {
      return CommandResultFactory({ data: { name: "" } });
    }
    if (!CommandUtils.isSuccessResponse(apduResponse)) {
      return CommandResultFactory({
        error: GlobalCommandErrorHandler.handle(apduResponse),
      });
    }
    const parser = new ApduParser(apduResponse);
    const nameBytes = parser.extractFieldByLength(
      parser.getUnparsedRemainingLength(),
    );
    return CommandResultFactory({
      data: { name: new TextDecoder().decode(nameBytes) },
    });
  }
}
