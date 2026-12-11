import {
  DeviceActionStatus,
  type DeviceManagementKit,
} from "@ledgerhq/device-management-kit";
import { lastValueFrom } from "rxjs";
import { describe, expect, it } from "vitest";

import { type MemberKeyPair } from "@api/crypto/MemberKeyPair";
import { lkrpV2Modes } from "@api/LedgerKeyringProtocolV2Builder";
import { LKRPV2NotImplementedError } from "@api/model/Errors";
import { treeTypes } from "@internal/tree/di/treeTypes";
import { type RootIdStore } from "@internal/tree/model/RootIdStore";
import {
  type UseCase,
  useCasesTypes,
} from "@internal/use-cases/di/useCasesTypes";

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

  it("seeds the rootId store with the rootId of a keypair kit", () => {
    const container = makeContainer({
      config,
      mode: {
        mode: lkrpV2Modes.KEYPAIR,
        keyPair: {} as MemberKeyPair,
        rootId: "root-id",
      },
    });

    expect(container.get<RootIdStore>(treeTypes.RootIdStore).get()).toBe(
      "root-id",
    );
  });

  it("starts a device kit without a rootId", () => {
    const container = makeContainer({
      config,
      mode: {
        mode: lkrpV2Modes.DEVICE,
        dmk: {} as DeviceManagementKit,
        sessionId: "session-id",
      },
    });

    expect(
      container.get<RootIdStore>(treeTypes.RootIdStore).get(),
    ).toBeUndefined();
  });

  it("shares the rootId store with the use cases", async () => {
    const container = makeContainer({
      config,
      mode: {
        mode: lkrpV2Modes.DEVICE,
        dmk: {} as DeviceManagementKit,
        sessionId: "session-id",
      },
    });

    container.get<RootIdStore>(treeTypes.RootIdStore).set("root-id");
    const getMembers = container.get<UseCase<"getMembers">>(
      useCasesTypes.GetMembersUseCase,
    );
    const state = await lastValueFrom(
      getMembers.execute({ streamPath: [0, 16] }).observable,
    );

    expect("error" in state && state.error).toBeInstanceOf(
      LKRPV2NotImplementedError,
    );
    expect(state.status).toBe(DeviceActionStatus.Error);
  });
});
