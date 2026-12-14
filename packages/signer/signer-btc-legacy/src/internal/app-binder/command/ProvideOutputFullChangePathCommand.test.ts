import {
  ApduResponse,
  CommandResultFactory,
} from "@ledgerhq/device-management-kit";

import { BtcLegacyAppCommandError } from "@internal/app-binder/command/utils/btcLegacyApplicationErrors";

import { ProvideOutputFullChangePathCommand } from "./ProvideOutputFullChangePathCommand";

const toHex = (bytes: Uint8Array) => Buffer.from(bytes).toString("hex");

describe("ProvideOutputFullChangePathCommand", () => {
  it("should send the change path", () => {
    const command = new ProvideOutputFullChangePathCommand({
      derivationPath: "44'/2'/0'/1/0",
    });
    expect(toHex(command.getApdu().getRawApdu())).toBe(
      "e04aff0015058000002c80000002800000000000000100000000",
    );
  });

  it("should map an app error", () => {
    const result = new ProvideOutputFullChangePathCommand({
      derivationPath: "44'/2'/0'/1/0",
    }).parseResponse(
      new ApduResponse({
        statusCode: Uint8Array.of(0x6a, 0x80),
        data: new Uint8Array(),
      }),
    );
    expect(result).toStrictEqual(
      CommandResultFactory({
        error: new BtcLegacyAppCommandError({
          message: "IncorrectDataError",
          errorCode: "6a80",
        }),
      }),
    );
  });
});
