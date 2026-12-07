import { type DeviceConfig } from "@ledgerhq/device-mockserver-client";
import { describe } from "vitest";

import { expect, SPECULOS, test } from "../../../fixtures";

const STAX_WITH_XRP: DeviceConfig = {
  name: "Ledger Stax",
  device_type: "stax",
  connectivity_type: "USB",
  firmware_version: "1.10.1",
  apps: [
    { name: "BOLOS", version: "1.10.1" },
    { name: "XRP", version: "2.6.1" },
  ],
  masks: [0x33200000],
};

// The desktop spec's payment that fits a single APDU, serialized in hex.
const PAYMENT =
  "12000024000000026140000000000F424068400000000000000C73210324E5F600B52BB3D9246D49C4AB1722BA7F32B7A3E4F9F2B8A1A28B9118CC36C48114784051E8B60F89B51417D1D10AE5B7D8EEAF6CDF8314B5F762798A53D543A014CAF8B297CFF8F2F937E8";

describe.runIf(SPECULOS)("signer xrp: sign transaction", () => {
  test("signs a payment approved on the device screen", async ({
    device,
    xrpSigner,
    speculos,
  }) => {
    const dev = await device.addAndConnect(STAX_WITH_XRP);

    await xrpSigner.open();
    await xrpSigner.signTransaction(PAYMENT);

    const emulator = speculos(dev);
    await emulator.waitReady();
    await emulator.approveSigning();

    // A DER signature: a SEQUENCE (0x30) whose first element is an INTEGER.
    const result = await xrpSigner.lastResult();
    expect(result.status).toBe("completed");
    expect(result.output).toMatch(/^0x30[0-9a-f]{2}02[0-9a-f]+$/i);
  });
});
