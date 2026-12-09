import {
  DeviceActionStatus,
  type DeviceManagementKit,
  type DmkResult,
  type ExecuteDeviceActionReturnType,
  isSuccessDmkResult,
} from "@ledgerhq/device-management-kit";
import { lastValueFrom } from "rxjs";

import { type MemberKeyPair } from "@api/crypto/MemberKeyPair";
import {
  LKRPV2NotImplementedError,
  LKRPV2UnsupportedModeError,
} from "@api/model/Errors";

import {
  LedgerKeyringProtocolV2Builder,
  lkrpV2Modes,
} from "./LedgerKeyringProtocolV2Builder";

describe("LedgerKeyringProtocolV2Builder", () => {
  const builder = new LedgerKeyringProtocolV2Builder({
    config: { baseUrl: "https://lkrp.example", apiKey: "api-key" },
  });
  const streamPath = [0, 16];

  const kits = {
    device: builder.build({
      mode: lkrpV2Modes.DEVICE,
      dmk: {} as DeviceManagementKit,
      sessionId: "session-id",
    }),
    keypair: builder.build({
      mode: lkrpV2Modes.KEYPAIR,
      keyPair: {} as MemberKeyPair,
      rootId: "root-id",
    }),
  };

  describe.each(Object.entries(kits))("%s mode", (_, kit) => {
    it.each<
      [string, () => ExecuteDeviceActionReturnType<unknown, unknown, unknown>]
    >([
      ["authenticate", () => kit.authenticate()],
      ["addMembers", () => kit.addMembers({ streamPath, members: [] })],
      ["removeMembers", () => kit.removeMembers({ streamPath, memberIds: [] })],
      ["closeStream", () => kit.closeStream({ streamPath })],
      ["getMembers", () => kit.getMembers({ streamPath })],
      ["deleteTrustchain", () => kit.deleteTrustchain()],
    ])(
      "%s device action ends with a not implemented error",
      async (_name, call) => {
        const state = await lastValueFrom(call().observable);

        expect(state.status).toBe(DeviceActionStatus.Error);
        expect("error" in state && state.error).toBeInstanceOf(
          LKRPV2NotImplementedError,
        );
      },
    );

    it.each<[string, () => Promise<DmkResult<unknown, unknown>>]>([
      [
        "getEncryptionKey",
        () => kit.getEncryptionKey({ keyPairs: [], streamPath }),
      ],
    ])("%s returns a not implemented error", async (_name, call) => {
      const result = await call();

      expect(isSuccessDmkResult(result)).toBe(false);
      expect("error" in result && result.error).toBeInstanceOf(
        LKRPV2NotImplementedError,
      );
    });
  });

  it.each([
    ["device", kits.device, LKRPV2NotImplementedError],
    ["keypair", kits.keypair, LKRPV2UnsupportedModeError],
  ])(
    "createTrustchain in %s mode ends with the expected error",
    async (_mode, kit, error) => {
      const state = await lastValueFrom(kit.createTrustchain().observable);

      expect(state.status).toBe(DeviceActionStatus.Error);
      expect("error" in state && state.error).toBeInstanceOf(error);
    },
  );
});
