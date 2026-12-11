import { type DeviceManagementKit } from "@ledgerhq/device-management-kit";
import { describe, expect, it } from "vitest";

import { type MemberKeyPair } from "@api/crypto/MemberKeyPair";
import { lkrpV2Modes } from "@api/LedgerKeyringProtocolV2Builder";

import { makeContainer } from "./di";
import { externalTypes } from "./externalTypes";

describe("makeContainer", () => {
  const config = { baseUrl: "https://lkrp.example", apiKey: "api-key" };

  it("binds the dmk in device mode", () => {
    const dmk = {} as DeviceManagementKit;
    const container = makeContainer({
      config,
      mode: { mode: lkrpV2Modes.DEVICE, dmk, sessionId: "session-id" },
    });

    expect(container.get(externalTypes.Dmk)).toBe(dmk);
  });

  it("does not bind the dmk in keypair mode", () => {
    const container = makeContainer({
      config,
      mode: {
        mode: lkrpV2Modes.KEYPAIR,
        keyPair: {} as MemberKeyPair,
        rootId: "root-id",
      },
    });

    expect(container.isBound(externalTypes.Dmk)).toBe(false);
  });
});
