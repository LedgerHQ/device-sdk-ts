import {
  DeviceActionStatus,
  type DeviceManagementKit,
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
  const channel = { type: "create" } as const;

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
  const kitWithoutRootId = builder.build({
    mode: lkrpV2Modes.KEYPAIR,
    keyPair: {} as MemberKeyPair,
  });

  describe.each(Object.entries(kits))("%s mode", (_, kit) => {
    it.each<
      [string, () => ExecuteDeviceActionReturnType<unknown, unknown, unknown>]
    >([
      ["authenticate", () => kit.authenticate()],
      ["addMembers", () => kit.addMembers({ streamPath, members: [] })],
      ["removeMembers", () => kit.removeMembers({ streamPath, memberIds: [] })],
      ["closeStream", () => kit.closeStream({ streamPath })],
      ["getMembers", () => kit.getMembers({ streamPath })],
      ["deleteTree", () => kit.deleteTree()],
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
  });

  it.each([
    ["device", kits.device, LKRPV2NotImplementedError],
    ["keypair", kits.keypair, LKRPV2UnsupportedModeError],
  ])(
    "createTree in %s mode ends with the expected error",
    async (_mode, kit, error) => {
      const state = await lastValueFrom(kit.createTree().observable);

      expect(state.status).toBe(DeviceActionStatus.Error);
      expect("error" in state && state.error).toBeInstanceOf(error);
    },
  );

  it.each([
    ["device", kits.device, LKRPV2UnsupportedModeError],
    ["keypair", kits.keypair, LKRPV2NotImplementedError],
  ])(
    "getEncryptionKey in %s mode returns the expected error",
    async (_mode, kit, error) => {
      const result = await kit.getEncryptionKey({ streamPath });

      expect(isSuccessDmkResult(result)).toBe(false);
      expect("error" in result && result.error).toBeInstanceOf(error);
    },
  );

  describe("pairing", () => {
    const calls: [
      string,
      (
        kit: typeof kitWithoutRootId,
      ) => ExecuteDeviceActionReturnType<unknown, unknown, unknown>,
    ][] = [
      [
        "requestMembership",
        (kit) =>
          kit.requestMembership({
            channel,
            streamPath,
            name: "name",
            permissions: 0,
          }),
      ],
      [
        "acceptMembershipRequest",
        (kit) => kit.acceptMembershipRequest({ channel, streamPath }),
      ],
    ];

    describe.each(calls)("%s", (_name, call) => {
      it.each([
        ["without a rootId", kitWithoutRootId],
        ["with a rootId", kits.keypair],
      ])(
        "ends with a not implemented error in keypair mode %s",
        async (_, kit) => {
          const state = await lastValueFrom(call(kit).observable);

          expect(state.status).toBe(DeviceActionStatus.Error);
          expect("error" in state && state.error).toBeInstanceOf(
            LKRPV2NotImplementedError,
          );
        },
      );

      it("ends with an unsupported mode error in device mode", async () => {
        const state = await lastValueFrom(call(kits.device).observable);

        expect(state.status).toBe(DeviceActionStatus.Error);
        expect("error" in state && state.error).toBeInstanceOf(
          LKRPV2UnsupportedModeError,
        );
      });
    });
  });
});
