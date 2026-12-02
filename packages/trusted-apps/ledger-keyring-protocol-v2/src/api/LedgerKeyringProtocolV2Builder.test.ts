import { type DeviceManagementKit } from "@ledgerhq/device-management-kit";

import { type MemberKeyPair } from "@api/crypto/MemberKeyPair";
import { LKRPV2NotImplementedError } from "@api/model/Errors";

import {
  LedgerKeyringProtocolV2Builder,
  lkrpV2Modes,
} from "./LedgerKeyringProtocolV2Builder";

describe("LedgerKeyringProtocolV2Builder", () => {
  const builder = new LedgerKeyringProtocolV2Builder({
    dmk: {} as DeviceManagementKit,
    applicationId: 16,
  });

  const kits = {
    device: builder.build({
      mode: lkrpV2Modes.DEVICE,
      sessionId: "session-id",
    }),
    keypair: builder.build({
      mode: lkrpV2Modes.KEYPAIR,
      keyPair: {} as MemberKeyPair,
      rootId: "root-id",
    }),
  };

  describe.each(Object.entries(kits))("%s mode", (_, kit) => {
    it.each([
      ["authenticate", () => kit.authenticate()],
      ["addMembers", () => kit.addMembers({ members: [] })],
      ["removeMembers", () => kit.removeMembers({ memberIds: [] })],
      ["closeStream", () => kit.closeStream()],
      ["getMembers", () => kit.getMembers()],
      ["deleteTrustchain", () => kit.deleteTrustchain()],
      ["encryptData", () => kit.encryptData(new Uint8Array())],
      ["decryptData", () => kit.decryptData(new Uint8Array())],
    ])("%s returns a not implemented error", async (_name, call) => {
      const result = await call();

      expect(result.extract()).toBeInstanceOf(LKRPV2NotImplementedError);
    });
  });
});
