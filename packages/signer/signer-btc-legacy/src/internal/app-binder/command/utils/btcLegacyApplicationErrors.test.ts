import {
  BTC_LEGACY_APP_ERRORS,
  BtcLegacyAppCommandError,
  BtcLegacyAppCommandErrorFactory,
} from "./btcLegacyApplicationErrors";

describe("BtcLegacyAppCommandErrorFactory", () => {
  it("should create a BtcLegacyAppCommandError from a status word", () => {
    const error = BtcLegacyAppCommandErrorFactory({
      ...BTC_LEGACY_APP_ERRORS["6985"],
      errorCode: "6985",
    });

    expect(error).toBeInstanceOf(BtcLegacyAppCommandError);
    expect(error).toMatchObject({
      _tag: "BtcLegacyAppCommandError",
      errorCode: "6985",
      message: "UserRejectedError",
    });
  });
});
