import { type BtcLegacyAppBinder } from "@internal/app-binder/BtcLegacyAppBinder";

import { SignMessageUseCase } from "./SignMessageUseCase";

describe("SignMessageUseCase", () => {
  const signMessage = vi.fn();
  const appBinder = { signMessage } as unknown as BtcLegacyAppBinder<string>;

  beforeEach(() => {
    signMessage.mockReset();
  });

  it("should call the app binder with the default options", () => {
    const expected = Symbol("result");
    signMessage.mockReturnValue(expected);

    const result = new SignMessageUseCase(appBinder).execute(
      "44'/2'/0'/0/0",
      "Hello",
    );

    expect(signMessage).toHaveBeenCalledWith({
      derivationPath: "44'/2'/0'/0/0",
      message: "Hello",
      skipOpenApp: false,
    });
    expect(result).toBe(expected);
  });

  it("should forward skipOpenApp", () => {
    new SignMessageUseCase(appBinder).execute("44'/2'/0'/0/0", "Hello", {
      skipOpenApp: true,
    });

    expect(signMessage).toHaveBeenCalledWith({
      derivationPath: "44'/2'/0'/0/0",
      message: "Hello",
      skipOpenApp: true,
    });
  });
});
