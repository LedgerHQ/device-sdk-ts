import {
  bufferToHexaString,
  type Command,
  hexaStringToBuffer,
  type InternalApi,
  InvalidStatusWordError,
} from "@ledgerhq/device-management-kit";

import { LITECOIN_PROFILE } from "@api/profiles/litecoinProfile";
import {
  BtcLegacyAppCommandError,
  type BtcLegacyErrorCodes,
} from "@internal/app-binder/command/utils/btcLegacyApplicationErrors";

import { SignMessageTask } from "./SignMessageTask";

const MESSAGE = "Hello Ledger, sign this message with the legacy Litecoin app.";

// hw-app-btc's signMessage on the Litecoin app 2.4.13, Speculos default seed.
const EXCHANGES: [apdu: string, response: string][] = [
  [
    "e04e000130058000002c80000002800000000000000000000000003d48656c6c6f204c65646765722c207369676e2074686973206d",
    "009000",
  ],
  [
    "e04e008024657373616765207769746820746865206c6567616379204c697465636f696e206170702e",
    "00009000",
  ],
  [
    "e04e80000100",
    "3145022100ae54c6caa3e152d743b5cbe01907e017fb8fe29ccff8a0f95c5f9e052ff145910220371b7a915b41cb377bfdb85b0b741ec1e4286c3b59c746ad12a12c382df529479000",
  ],
];

const SIGNATURE = {
  v: 1,
  r: "0xae54c6caa3e152d743b5cbe01907e017fb8fe29ccff8a0f95c5f9e052ff14591",
  s: "0x371b7a915b41cb377bfdb85b0b741ec1e4286c3b59c746ad12a12c382df52947",
};

// Answers each command with the recorded response, after checking that its
// APDU is the one hw-app-btc sent at that point.
const replay = (exchanges: [apdu: string, response: string][]) => {
  let index = 0;
  const sendCommand = vi.fn(
    (command: Command<unknown, unknown, BtcLegacyErrorCodes>) => {
      const [apdu, response] = exchanges[index++]!;
      expect(bufferToHexaString(command.getApdu().getRawApdu(), false)).toBe(
        apdu,
      );
      const bytes = hexaStringToBuffer(response)!;
      return Promise.resolve(
        command.parseResponse({
          data: bytes.slice(0, -2),
          statusCode: bytes.slice(-2),
        }),
      );
    },
  );
  return { api: { sendCommand } as unknown as InternalApi, sendCommand };
};

describe("SignMessageTask", () => {
  it.each([
    ["a string", MESSAGE],
    ["bytes", new TextEncoder().encode(MESSAGE)],
  ])("should sign %s as hw-app-btc does", async (_, message) => {
    const { api, sendCommand } = replay(EXCHANGES);

    const result = await new SignMessageTask(api, {
      derivationPath: "44'/2'/0'/0/0",
      message,
      profile: LITECOIN_PROFILE,
    }).run();

    expect(result).toStrictEqual({ status: "SUCCESS", data: SIGNATURE });
    expect(sendCommand).toHaveBeenCalledTimes(EXCHANGES.length);
  });

  it.each([
    [
      "an invalid derivation path",
      "44'/x/0",
      MESSAGE,
      "Invalid derivation path",
    ],
    ["an empty message", "44'/2'/0'/0/0", "", "The message is empty"],
    [
      "a message longer than the app's length field",
      "44'/2'/0'/0/0",
      new Uint8Array(0x10000),
      "The message is longer than 65535 bytes",
    ],
  ])(
    "should reject %s before any APDU",
    async (_, derivationPath, message, error) => {
      const { api, sendCommand } = replay([]);

      const result = await new SignMessageTask(api, {
        derivationPath,
        message,
        profile: LITECOIN_PROFILE,
      }).run();

      expect(result).toStrictEqual({
        status: "ERROR",
        error: new InvalidStatusWordError(error),
      });
      expect(sendCommand).not.toHaveBeenCalled();
    },
  );

  it("should send the length of the longest message", async () => {
    const sendCommand = vi.fn(
      (command: Command<unknown, unknown, BtcLegacyErrorCodes>) =>
        Promise.resolve(
          command.parseResponse({
            data: hexaStringToBuffer(EXCHANGES[2]![1].slice(0, -4))!,
            statusCode: Uint8Array.of(0x90, 0x00),
          }),
        ),
    );

    const result = await new SignMessageTask(
      { sendCommand } as unknown as InternalApi,
      {
        derivationPath: "44'/2'/0'/0/0",
        message: new Uint8Array(0xffff),
        profile: LITECOIN_PROFILE,
      },
    ).run();

    expect(result).toStrictEqual({ status: "SUCCESS", data: SIGNATURE });
    const firstChunk = sendCommand.mock.calls[0]![0].getApdu().data;
    expect(bufferToHexaString(firstChunk.subarray(21, 23), false)).toBe("ffff");
  });

  it("should stop at a rejected chunk", async () => {
    const { api, sendCommand } = replay([[EXCHANGES[0]![0], "6985"]]);

    const result = await new SignMessageTask(api, {
      derivationPath: "44'/2'/0'/0/0",
      message: MESSAGE,
      profile: LITECOIN_PROFILE,
    }).run();

    expect(result).toStrictEqual({
      status: "ERROR",
      error: new BtcLegacyAppCommandError({
        message: "UserRejectedError",
        errorCode: "6985",
      }),
    });
    expect(sendCommand).toHaveBeenCalledTimes(1);
  });

  it("should return a rejected signature", async () => {
    const { api } = replay([
      ...EXCHANGES.slice(0, -1),
      [EXCHANGES[2]![0], "6985"],
    ]);

    const result = await new SignMessageTask(api, {
      derivationPath: "44'/2'/0'/0/0",
      message: MESSAGE,
      profile: LITECOIN_PROFILE,
    }).run();

    expect(result).toStrictEqual({
      status: "ERROR",
      error: new BtcLegacyAppCommandError({
        message: "UserRejectedError",
        errorCode: "6985",
      }),
    });
  });
});
