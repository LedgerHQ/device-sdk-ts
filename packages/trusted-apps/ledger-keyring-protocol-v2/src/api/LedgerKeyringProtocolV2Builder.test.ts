import {
  DeviceActionStatus,
  type DeviceManagementKit,
  type DmkResult,
  type ExecuteDeviceActionReturnType,
  isSuccessDmkResult,
} from "@ledgerhq/device-management-kit";
import { lastValueFrom } from "rxjs";

import { type MemberKeyPair } from "@api/crypto/MemberKeyPair";
import { type LedgerKeyringProtocolV2 } from "@api/LedgerKeyringProtocolV2";
import {
  type LKRPV2Error,
  LKRPV2NotImplementedError,
  LKRPV2TreeNotFoundError,
  LKRPV2UnsupportedModeError,
} from "@api/model/Errors";

import {
  LedgerKeyringProtocolV2Builder,
  lkrpV2Modes,
} from "./LedgerKeyringProtocolV2Builder";

const streamPath = [0, 16];
const channel = { type: "create" } as const;

describe("LedgerKeyringProtocolV2Builder", () => {
  const builder = new LedgerKeyringProtocolV2Builder({
    config: { baseUrl: "https://lkrp.example", apiKey: "api-key" },
  });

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
    keypairWithoutRootId: builder.build({
      mode: lkrpV2Modes.KEYPAIR,
      keyPair: {} as MemberKeyPair,
    }),
  };

  describe("keypair kit with a rootId", () => {
    it.each(treeCalls(kits.keypair))(
      "%s device action ends with a not implemented error",
      async (_name, call) => {
        await expectDeviceActionError(call(), LKRPV2NotImplementedError);
      },
    );
  });

  // `createTree` does not set the rootId of a device kit yet.
  describe.each([
    ["device", kits.device],
    ["keypair", kits.keypairWithoutRootId],
  ])("%s kit without a rootId", (_mode, kit) => {
    it.each(treeCalls(kit))(
      "%s device action ends with a tree not found error",
      async (_name, call) => {
        await expectDeviceActionError(call(), LKRPV2TreeNotFoundError);
      },
    );
  });

  it.each([
    ["device", kits.device, LKRPV2UnsupportedModeError],
    ["keypair", kits.keypair, LKRPV2NotImplementedError],
    [
      "keypair without a rootId",
      kits.keypairWithoutRootId,
      LKRPV2TreeNotFoundError,
    ],
  ])(
    "getEncryptionKey in %s mode returns the expected error",
    async (_mode, kit, error) => {
      await expectResultError(kit.getEncryptionKey({ streamPath }), error);
    },
  );

  it.each([
    ["device", kits.device, LKRPV2NotImplementedError],
    ["keypair", kits.keypair, LKRPV2UnsupportedModeError],
  ])(
    "createTree in %s mode ends with the expected error",
    async (_mode, kit, error) => {
      await expectDeviceActionError(kit.createTree(), error);
    },
  );

  describe("pairing", () => {
    it.each([
      ["with a rootId", kits.keypair],
      ["without a rootId", kits.keypairWithoutRootId],
    ])(
      "requestMembership ends with a not implemented error in a keypair kit %s",
      async (_, kit) => {
        await expectDeviceActionError(
          requestMembership(kit),
          LKRPV2NotImplementedError,
        );
      },
    );

    it.each([
      ["with a rootId", kits.keypair, LKRPV2NotImplementedError],
      ["without a rootId", kits.keypairWithoutRootId, LKRPV2TreeNotFoundError],
    ])(
      "acceptMembershipRequest ends with the expected error in a keypair kit %s",
      async (_, kit, error) => {
        await expectDeviceActionError(
          kit.acceptMembershipRequest({ channel, streamPath }),
          error,
        );
      },
    );

    it.each<[string, (kit: LedgerKeyringProtocolV2) => DeviceAction]>([
      ["requestMembership", requestMembership],
      [
        "acceptMembershipRequest",
        (kit) => kit.acceptMembershipRequest({ channel, streamPath }),
      ],
    ])(
      "%s ends with an unsupported mode error in device mode",
      async (_name, call) => {
        await expectDeviceActionError(
          call(kits.device),
          LKRPV2UnsupportedModeError,
        );
      },
    );
  });
});

type DeviceAction = ExecuteDeviceActionReturnType<unknown, unknown, unknown>;

// The device actions that work on the tree of the kit, in both modes.
function treeCalls(
  kit: LedgerKeyringProtocolV2,
): [string, () => DeviceAction][] {
  return [
    ["authenticate", () => kit.authenticate()],
    ["addMembers", () => kit.addMembers({ streamPath, members: [] })],
    ["removeMembers", () => kit.removeMembers({ streamPath, memberIds: [] })],
    ["closeStream", () => kit.closeStream({ streamPath })],
    ["getMembers", () => kit.getMembers({ streamPath })],
    ["deleteTree", () => kit.deleteTree()],
  ];
}

function requestMembership(kit: LedgerKeyringProtocolV2): DeviceAction {
  return kit.requestMembership({
    channel,
    streamPath,
    name: "name",
    permissions: 0,
  });
}

async function expectDeviceActionError(
  deviceAction: DeviceAction,
  error: new () => LKRPV2Error,
) {
  const state = await lastValueFrom(deviceAction.observable);

  expect(state.status).toBe(DeviceActionStatus.Error);
  expect("error" in state && state.error).toBeInstanceOf(error);
}

async function expectResultError(
  promise: Promise<DmkResult<unknown, unknown>>,
  error: new () => LKRPV2Error,
) {
  const result = await promise;

  expect(isSuccessDmkResult(result)).toBe(false);
  expect("error" in result && result.error).toBeInstanceOf(error);
}
