import {
  type DeviceManagementKit,
  type DeviceSessionId,
} from "@ledgerhq/device-management-kit";

import { type MemberKeyPair } from "@api/crypto/MemberKeyPair";
import { type LedgerKeyringProtocolV2 } from "@api/LedgerKeyringProtocolV2";
import { type LKRPEnv } from "@api/model/Env";
import { type SecureKeyStore } from "@api/SecureKeyStore";
import { DefaultLedgerKeyringProtocolV2 } from "@internal/DefaultLedgerKeyringProtocolV2";

export type LKRPV2Config = {
  env?: LKRPEnv;
  baseUrl?: string;
};

export const lkrpV2Modes = Object.freeze({
  DEVICE: "device",
  KEYPAIR: "keypair",
} as const);

export type LKRPV2Mode =
  | { mode: typeof lkrpV2Modes.DEVICE; sessionId: DeviceSessionId }
  | {
      mode: typeof lkrpV2Modes.KEYPAIR;
      keyPair: MemberKeyPair;
      rootId: string;
    };

export class LedgerKeyringProtocolV2Builder {
  private readonly dmk: DeviceManagementKit;
  private readonly applicationId: number;
  private readonly config?: LKRPV2Config;
  private secureKeyStore?: SecureKeyStore;

  constructor(args: {
    dmk: DeviceManagementKit;
    applicationId: number;
    config?: LKRPV2Config;
  }) {
    this.dmk = args.dmk;
    this.applicationId = args.applicationId;
    this.config = args.config;
  }

  withSecureKeyStore(store: SecureKeyStore): LedgerKeyringProtocolV2Builder {
    this.secureKeyStore = store;
    return this;
  }

  build(mode: LKRPV2Mode): LedgerKeyringProtocolV2 {
    return new DefaultLedgerKeyringProtocolV2({
      dmk: this.dmk,
      applicationId: this.applicationId,
      config: this.config,
      secureKeyStore: this.secureKeyStore,
      mode,
    });
  }
}
