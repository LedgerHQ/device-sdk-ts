import { isSuccessCommandResult } from "@api/command/model/CommandResult";
import { ApduResponse } from "@api/device-session/ApduResponse";

import { GetDeviceNameCommand } from "./GetDeviceNameCommand";

const GET_DEVICE_NAME_APDU = new Uint8Array([0xe0, 0xd2, 0x00, 0x00, 0x00]);

describe("GetDeviceNameCommand", () => {
  const command = new GetDeviceNameCommand();

  it("should be named 'getDeviceName'", () => {
    expect(command.name).toBe("getDeviceName");
  });

  it("should return the correct APDU", () => {
    expect(command.getApdu().getRawApdu()).toStrictEqual(GET_DEVICE_NAME_APDU);
  });

  it("should parse the device name", () => {
    const result = command.parseResponse(
      new ApduResponse({
        statusCode: new Uint8Array([0x90, 0x00]),
        data: new TextEncoder().encode("My Nano"),
      }),
    );
    expect(isSuccessCommandResult(result) && result.data).toStrictEqual({
      name: "My Nano",
    });
  });

  it("should decode non-ASCII names as UTF-8", () => {
    const result = command.parseResponse(
      new ApduResponse({
        statusCode: new Uint8Array([0x90, 0x00]),
        data: new TextEncoder().encode("Ledger é"),
      }),
    );
    expect(isSuccessCommandResult(result) && result.data.name).toBe("Ledger é");
  });

  it.each([[[0x6d, 0x07]], [[0x66, 0x11]]])(
    "should return an empty name when not onboarded (%j)",
    (statusCode) => {
      const result = command.parseResponse(
        new ApduResponse({
          statusCode: new Uint8Array(statusCode),
          data: new Uint8Array([]),
        }),
      );
      expect(isSuccessCommandResult(result) && result.data).toStrictEqual({
        name: "",
      });
    },
  );

  it("should return an error when the device is locked", () => {
    const result = command.parseResponse(
      new ApduResponse({
        statusCode: new Uint8Array([0x55, 0x15]),
        data: new Uint8Array([]),
      }),
    );
    expect(isSuccessCommandResult(result)).toBe(false);
  });
});
