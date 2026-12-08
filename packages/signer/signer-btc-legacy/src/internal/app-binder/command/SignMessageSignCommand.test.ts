import {
  ApduResponse,
  CommandResultFactory,
  hexaStringToBuffer,
  InvalidStatusWordError,
} from "@ledgerhq/device-management-kit";

import {
  BTC_LEGACY_ERRORS,
  BtcLegacyAppCommandError,
} from "@internal/app-binder/command/utils/btcLegacyApplicationErrors";

import { LegacySignMessageSignCommand } from "./SignMessageSignCommand";

const toHex = (bytes: Uint8Array) => Buffer.from(bytes).toString("hex");
const ok = (data: string) =>
  new ApduResponse({
    statusCode: Uint8Array.of(0x90, 0x00),
    data: hexaStringToBuffer(data)!,
  });

describe("LegacySignMessageSignCommand", () => {
  it("should build the APDU", () => {
    expect(
      toHex(
        new LegacySignMessageSignCommand(BTC_LEGACY_ERRORS)
          .getApdu()
          .getRawApdu(),
      ),
    ).toBe("e04e80000100");
  });

  it.each([
    [
      "padded r",
      "3145022100ae54c6caa3e152d743b5cbe01907e017fb8fe29ccff8a0f95c5f9e052ff145910220371b7a915b41cb377bfdb85b0b741ec1e4286c3b59c746ad12a12c382df52947",
      {
        v: 1,
        r: "0xae54c6caa3e152d743b5cbe01907e017fb8fe29ccff8a0f95c5f9e052ff14591",
        s: "0x371b7a915b41cb377bfdb85b0b741ec1e4286c3b59c746ad12a12c382df52947",
      },
    ],
    [
      "31-byte r",
      "3143021f6a221e0a218230ee4e0c366e5aa6d7bf38ccb6c753a591b59d4b085f7c448f022045da620b27e093dd2752a4d110c93d57a888760ae07096eab633458da5b72034",
      {
        v: 1,
        r: "0x006a221e0a218230ee4e0c366e5aa6d7bf38ccb6c753a591b59d4b085f7c448f",
        s: "0x45da620b27e093dd2752a4d110c93d57a888760ae07096eab633458da5b72034",
      },
    ],
    [
      "30-byte s",
      "3143022100d8969e59e3d3d44915e5a8f6d38387c1bd73080c7b871eac23dbd46333091275021e5e4d3bf60a6598a06f8e086629df821b0cc802e0a0f3155668a1d8a42e79",
      {
        v: 1,
        r: "0xd8969e59e3d3d44915e5a8f6d38387c1bd73080c7b871eac23dbd46333091275",
        s: "0x00005e4d3bf60a6598a06f8e086629df821b0cc802e0a0f3155668a1d8a42e79",
      },
    ],
  ])(
    "should parse a signature with a %s on 32 bytes",
    (_, response, signature) => {
      const result = new LegacySignMessageSignCommand(
        BTC_LEGACY_ERRORS,
      ).parseResponse(ok(response));
      expect(result).toStrictEqual(CommandResultFactory({ data: signature }));
    },
  );

  it.each(["", "30060201010201"])(
    "should reject a truncated signature %s",
    (data) => {
      const result = new LegacySignMessageSignCommand(
        BTC_LEGACY_ERRORS,
      ).parseResponse(ok(data));
      expect(result).toStrictEqual(
        CommandResultFactory({
          error: new InvalidStatusWordError("Invalid signature"),
        }),
      );
    },
  );

  it("should map a rejection", () => {
    const result = new LegacySignMessageSignCommand(
      BTC_LEGACY_ERRORS,
    ).parseResponse(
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
