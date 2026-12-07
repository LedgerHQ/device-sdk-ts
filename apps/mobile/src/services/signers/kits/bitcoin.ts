import { hexToBytes, method, type SignerKit } from "_services/signers/types";
import {
  DefaultDescriptorTemplate,
  DefaultWallet,
  RegisteredWallet,
  SignerBtcBuilder,
  WalletPolicy,
} from "@ledgerhq/device-signer-kit-bitcoin";

const DERIVATION_PATH = "84'/0'/0'";
const MULTISIG_TEMPLATE = "wsh(sortedmulti(2,@0/**,@1/**))";
const MULTISIG_KEYS =
  "[76223a6e/48'/1'/0'/2']tpubDE7NQymr4AFtewpAsWtnreyq9ghkzQBXpCZjWLFVRAvnbf7vya2eMTvT2fPapNqL8SuVvLQdbUbMfWLVDCZKnsEBqp6UK93QEzL8Ck23AwF,[f5acc2fd/48'/1'/0'/2']tpubDFAqEGNyad35aBCKUAXbQGDjdVhNueno5ZZVEn3sQbW5ci457gLR7HyTmHBg93oourBssgUxuWz1jX5uhc1qaqFo9VsybY1J5FuedLfm4dK";

const splitKeys = (keys: string) =>
  keys
    .split(",")
    .map(key => key.trim())
    .filter(key => key !== "");

const defaultWallet = (path: string, template: string) =>
  new DefaultWallet(path, template as DefaultDescriptorTemplate);

export const bitcoin: SignerKit = {
  title: "Bitcoin",
  build: ({ dmk, sessionId }) => {
    const signer = new SignerBtcBuilder({ dmk, sessionId }).build();
    return [
      method({
        title: "Get extended public key",
        description:
          "Perform all the actions necessary to get a btc extended public key",
        initialValues: {
          derivationPath: DERIVATION_PATH,
          checkOnDevice: false,
          skipOpenApp: false,
        },
        run: ({ derivationPath, checkOnDevice, skipOpenApp }) =>
          signer.getExtendedPublicKey(derivationPath, {
            checkOnDevice,
            skipOpenApp,
          }),
      }),
      method({
        title: "Get master fingerprint",
        description:
          "Get the master fingerprint of the wallet (4-byte identifier derived from the master public key)",
        initialValues: { skipOpenApp: false },
        run: ({ skipOpenApp }) => signer.getMasterFingerprint({ skipOpenApp }),
      }),
      method({
        title: "Register wallet",
        description:
          "Register a custom wallet policy on the device (e.g., multisig). Returns an HMAC for future use.",
        initialValues: {
          name: "My Multisig",
          descriptorTemplate: MULTISIG_TEMPLATE,
          keys: MULTISIG_KEYS,
          skipOpenApp: false,
        },
        run: ({ name, descriptorTemplate, keys, skipOpenApp }) =>
          signer.registerWallet(
            new WalletPolicy(name, descriptorTemplate, splitKeys(keys)),
            { skipOpenApp },
          ),
      }),
      method({
        title: "Get wallet address",
        description:
          "Perform all the actions necessary to get the device's Bitcoin wallet address",
        initialValues: {
          descriptorTemplate: DefaultDescriptorTemplate.NATIVE_SEGWIT as string,
          derivationPath: DERIVATION_PATH,
          addressIndex: 0,
          change: false,
          checkOnDevice: false,
          skipOpenApp: false,
        },
        run: ({
          descriptorTemplate,
          derivationPath,
          addressIndex,
          change,
          checkOnDevice,
          skipOpenApp,
        }) =>
          signer.getWalletAddress(
            defaultWallet(derivationPath, descriptorTemplate),
            addressIndex,
            { checkOnDevice, change, skipOpenApp },
          ),
      }),
      method({
        title: "Get wallet address (Registered Wallet)",
        description:
          "Get an address from a registered wallet policy (e.g., multisig). Requires the HMAC from wallet registration.",
        initialValues: {
          name: "My Multisig",
          descriptorTemplate: MULTISIG_TEMPLATE,
          keys: MULTISIG_KEYS,
          hmac: "",
          checkOnDevice: false,
          change: false,
          addressIndex: 0,
          skipOpenApp: false,
        },
        run: ({
          name,
          descriptorTemplate,
          keys,
          hmac,
          checkOnDevice,
          change,
          addressIndex,
          skipOpenApp,
        }) =>
          signer.getWalletAddress(
            new RegisteredWallet(
              name,
              descriptorTemplate,
              splitKeys(keys),
              hexToBytes(hmac, "The HMAC"),
            ),
            addressIndex,
            { checkOnDevice, change, skipOpenApp },
          ),
      }),
      method({
        title: "Sign message",
        description:
          "Perform all the actions necessary to sign a message with the device",
        initialValues: {
          derivationPath: DERIVATION_PATH,
          message: "Hello World",
          skipOpenApp: false,
        },
        run: ({ derivationPath, message, skipOpenApp }) =>
          signer.signMessage(derivationPath, message, { skipOpenApp }),
      }),
      method({
        title: "Sign psbt",
        description:
          "Perform all the actions necessary to sign a PSBT with the device",
        initialValues: {
          descriptorTemplate: DefaultDescriptorTemplate.NATIVE_SEGWIT as string,
          path: DERIVATION_PATH,
          psbt: "",
          skipOpenApp: false,
        },
        run: ({ descriptorTemplate, path, psbt, skipOpenApp }) =>
          signer.signPsbt(defaultWallet(path, descriptorTemplate), psbt, {
            skipOpenApp,
          }),
      }),
      method({
        title: "Sign transaction",
        description:
          "Perform all the actions necessary to sign a PSBT with the device and extract transaction",
        initialValues: {
          descriptorTemplate: DefaultDescriptorTemplate.NATIVE_SEGWIT as string,
          path: DERIVATION_PATH,
          psbt: "",
          skipOpenApp: false,
        },
        run: ({ descriptorTemplate, path, psbt, skipOpenApp }) =>
          signer.signTransaction(
            defaultWallet(path, descriptorTemplate),
            psbt,
            {
              skipOpenApp,
            },
          ),
      }),
    ];
  },
};
