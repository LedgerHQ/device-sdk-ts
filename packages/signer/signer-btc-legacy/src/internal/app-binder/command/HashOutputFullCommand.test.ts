import {
  ApduResponse,
  CommandResultFactory,
} from "@ledgerhq/device-management-kit";

import { BtcLegacyAppCommandError } from "@internal/app-binder/command/utils/btcLegacyApplicationErrors";

import { HashOutputFullCommand } from "./HashOutputFullCommand";

const toHex = (bytes: Uint8Array) => Buffer.from(bytes).toString("hex");

describe("HashOutputFullCommand", () => {
  const outputChunk = Uint8Array.of(0x01, 0x02);

  it.each([
    [false, "e04a0000020102"],
    [true, "e04a8000020102"],
  ])("should build the APDU of a last chunk %s", (isLastChunk, apdu) => {
    const command = new HashOutputFullCommand({ outputChunk, isLastChunk });
    expect(toHex(command.getApdu().getRawApdu())).toBe(apdu);
  });

  it("should map a rejection", () => {
    const result = new HashOutputFullCommand({
      outputChunk,
      isLastChunk: true,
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
