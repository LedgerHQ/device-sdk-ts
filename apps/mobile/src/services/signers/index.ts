import { bitcoin } from "./kits/bitcoin";
import { dogecoin, litecoin } from "./kits/bitcoinLegacy";
import { contacts } from "./kits/contacts";
import { ethereum } from "./kits/ethereum";
import { ledgerKeyringProtocol } from "./kits/ledgerKeyringProtocol";
import { ledgerWallet } from "./kits/ledgerWallet";
import { solana } from "./kits/solana";
import { xrp } from "./kits/xrp";
import { type SignerKit } from "./types";

/** The kits of the Signers tab, in the desktop sample's order. */
export const SIGNER_KITS: SignerKit[] = [
  ethereum,
  bitcoin,
  litecoin,
  dogecoin,
  solana,
  xrp,
  contacts,
  ledgerWallet,
  ledgerKeyringProtocol,
];

export { buildContextModule } from "./contextModule";
export * from "./types";
