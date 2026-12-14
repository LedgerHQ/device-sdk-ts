import {
  ApduResponse,
  CommandResultFactory,
} from "@ledgerhq/device-management-kit";

import { BtcLegacyAppCommandError } from "@internal/app-binder/command/utils/btcLegacyApplicationErrors";

import { SignMessagePrepareCommand } from "./SignMessagePrepareCommand";

const toHex = (bytes: Uint8Array) => Buffer.from(bytes).toString("hex");

describe("SignMessagePrepareCommand", () => {
  const chunk = Uint8Array.of(0x01, 0x02);

  it.each([
    [true, "e04e0001020102"],
    [false, "e04e0080020102"],
  ])("should build the APDU of a first chunk %s", (isFirstChunk, apdu) => {
    const command = new SignMessagePrepareCommand({ chunk, isFirstChunk });
    expect(toHex(command.getApdu().getRawApdu())).toBe(apdu);
  });

  it("should map a rejection", () => {
    const result = new SignMessagePrepareCommand({
      chunk,
      isFirstChunk: true,
    }).parseResponse(
      new ApduResponse({
        statusCode: Uint8Array.of(0x69, 0x85),
        data: new Uint8Array(),
      }),
    );
    expect(result).toStrictEqual(
      CommandResultFactory({
        error: new BtcLegacyAppCommandError({
          message: "UserRejectedError",
          errorCode: "6985",
        }),
      }),
    );
  });
});
