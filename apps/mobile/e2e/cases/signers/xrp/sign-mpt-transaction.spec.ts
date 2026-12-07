import { type DeviceConfig } from "@ledgerhq/device-mockserver-client";
import { describe } from "vitest";

import { expect, SPECULOS, test } from "../../../fixtures";

const STAX_WITH_XRP_MPT: DeviceConfig = {
  name: "Ledger Stax",
  device_type: "stax",
  connectivity_type: "USB",
  firmware_version: "1.11.0",
  apps: [
    { name: "BOLOS", version: "1.11.0" },
    { name: "XRP", version: "2.9.0" },
  ],
  masks: [0x33200000],
};

// The desktop spec's payment of 1234 units of LIQUCF, an MPT with a CAL
// descriptor, from the account of the XRP sign transaction spec.
const LIQUCF_ISSUANCE_ID = "06361CB09DBAF9976AB0CFB549A54DC608D1C0DF0AD59EC7";
const MPT_PAYMENT = [
  "120000",
  "2400000002",
  `616000000000000004D2${LIQUCF_ISSUANCE_ID}`,
  "68400000000000000C",
  "73210324E5F600B52BB3D9246D49C4AB1722BA7F32B7A3E4F9F2B8A1A28B9118CC36C4",
  "8114784051E8B60F89B51417D1D10AE5B7D8EEAF6CDF",
  "8314B5F762798A53D543A014CAF8B297CFF8F2F937E8",
].join("");

describe.runIf(SPECULOS)("signer xrp: sign MPT transaction", () => {
  test("clear signs an MPT Payment with the descriptors from CAL", async ({
    device,
    xrpSigner,
    speculos,
  }) => {
    const dev = await device.addAndConnect(STAX_WITH_XRP_MPT);

    await xrpSigner.open();
    await xrpSigner.signTransaction(MPT_PAYMENT);

    const emulator = speculos(dev);
    await emulator.waitReady();
    const screens = await emulator.approveSigning();

    // The ticker on the review proves the CAL descriptor was used.
    expect(screens.join(" ")).toContain("Amount LIQUCF 12.34");
    const result = await xrpSigner.lastResult();
    expect(result.status).toBe("completed");
    expect(result.output).toMatch(/^0x30[0-9a-f]{2}02[0-9a-f]+$/i);
  });
});
