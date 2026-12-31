import { isSuccessCommandResult } from "@api/command/model/CommandResult";
import { ApduResponse } from "@api/device-session/ApduResponse";

import { SetDeviceNameCommand } from "./SetDeviceNameCommand";

describe("SetDeviceNameCommand", () => {
  const command = new SetDeviceNameCommand({ name: "Nano" });

  it("should be named 'setDeviceName'", () => {
    expect(command.name).toBe("setDeviceName");
  });

  it("should return the correct APDU", () => {
    expect(command.getApdu().getRawApdu()).toStrictEqual(
      new Uint8Array([0xe0, 0xd4, 0x00, 0x00, 0x04, 0x4e, 0x61, 0x6e, 0x6f]),
    );
  });

  it("should succeed on 0x9000", () => {
    const result = command.parseResponse(
      new ApduResponse({
        statusCode: new Uint8Array([0x90, 0x00]),
        data: new Uint8Array([]),
      }),
    );
    expect(isSuccessCommandResult(result)).toBe(true);
  });

  it("should return an ActionRefusedError when the user refuses", () => {
    const result = command.parseResponse(
      new ApduResponse({
        statusCode: new Uint8Array([0x55, 0x01]),
        data: new Uint8Array([]),
      }),
    );
    expect(!isSuccessCommandResult(result) && result.error).toMatchObject({
      _tag: "ActionRefusedError",
    });
  });
});
