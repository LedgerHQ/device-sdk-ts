import { type HarnessServer } from "../harnessServer";
import { SignerKitDriver } from "./SignerKitDriver";

// The desktop's wallet types, which pick the descriptor and the account path.
const WALLETS: Record<string, { descriptorTemplate: string; path: string }> = {
  Legacy: { descriptorTemplate: "pkh(@0/**)", path: "44'/0'/0'" },
  "Nested Segwit": { descriptorTemplate: "sh(wpkh(@0/**))", path: "49'/0'/0'" },
  "Native Segwit": { descriptorTemplate: "wpkh(@0/**)", path: "84'/0'/0'" },
  Taproot: { descriptorTemplate: "tr(@0/**)", path: "86'/0'/0'" },
};

/** Drives the Bitcoin signer in the Signers tab, like the desktop's driver. */
export class BtcSignerDriver extends SignerKitDriver {
  constructor(harness: HarnessServer) {
    super(harness, "Bitcoin");
  }

  getExtendedPublicKey(): Promise<void> {
    return this.run("Get extended public key");
  }

  /** The first receive address of a `walletType` wallet, e.g. "Taproot". */
  getWalletAddress(walletType: string): Promise<void> {
    const wallet = WALLETS[walletType];
    if (!wallet) throw new Error(`Unknown wallet type ${walletType}`);
    return this.run("Get wallet address", {
      fields: {
        descriptorTemplate: wallet.descriptorTemplate,
        derivationPath: wallet.path,
      },
    });
  }

  /** Signs the default message, "Hello World". */
  signMessage(): Promise<void> {
    return this.run("Sign message");
  }

  /** Signs `psbt`, in base64, with the default native segwit wallet. */
  signPsbt(psbt: string): Promise<void> {
    return this.run("Sign psbt", { fields: { psbt } });
  }
}
