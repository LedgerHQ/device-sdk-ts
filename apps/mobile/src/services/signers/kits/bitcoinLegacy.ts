import { buildTransaction } from "_services/signers/btcLegacyTransaction";
import { method, type SignerKit } from "_services/signers/types";
import {
  type AddressFormat,
  DOGECOIN_PROFILE,
  LITECOIN_PROFILE,
  SignerBtcLegacyBuilder,
} from "@ledgerhq/device-signer-kit-bitcoin-legacy";

// Previous transactions paying the Speculos seed, at output 1: 50 LTC to
// 44'/2'/0'/0/0, and 5,000 DOGE to 44'/3'/0'/0/0.
const LITECOIN_PREVIOUS_TRANSACTION =
  "0100000001423d1f6109a7d9173c218e7bdf5e2a9867c1ad07ee59c5eb1c204da052a0d9db000000006b480f531200a5ce6e67686b3e62f4a1faa3530ba0e12030eed116cdd8c790de4881eac6a223647223afd5b3bcdd4f587177229154ed44af5f3b6bde41864af3910b7995bff7b9ad05bf21021e339148aa57c4d4ccce6e3a0e403817ad1fee0270aaa99367348d3ee807b03effffffff0240ef5a07000000001976a914ba14e4e64c1e23f8b113f1d32d4ec7777e61451488ac0065cd1d000000001976a9146568ad6bf0606de398dc3e28fd1b2601a218bcef88ac00000000";
const DOGECOIN_PREVIOUS_TRANSACTION =
  "0100000001eaa8d810c854b9a614cc52aa9ee0e0c99fdd31ac086a0e61041f0007b7e44430000000006b48cf81c68923784e6e33d1a8f559a8ad75a3952dec6f577c2f9abb0ffe07ae2cf54983e718f733716188ac89ca51dcb3649f245bb31ec0548f2d5ae8d193c7294a3f0a0f56bd615c5621026024f7fc94cc49426df9687f8c146eb04464f3e3d3fa867e408a68738a2a8a1bffffffff0280588d49000000001976a914ba14e4e64c1e23f8b113f1d32d4ec7777e61451488ac00f2052a010000001976a9144fb4f23b006689f3fef238ab8305899250ab750b88ac00000000";

export const litecoin: SignerKit = {
  title: "Litecoin",
  build: ({ dmk, sessionId }) => {
    const signer = new SignerBtcLegacyBuilder({
      dmk,
      sessionId,
      profile: LITECOIN_PROFILE,
    }).build();
    return [
      method({
        title: "Get Address",
        description: "Get a Litecoin address from the device",
        initialValues: {
          derivationPath: "84'/2'/0'/0/0",
          addressFormat: "bech32",
          checkOnDevice: false,
          skipOpenApp: false,
        },
        run: ({ derivationPath, addressFormat, checkOnDevice, skipOpenApp }) =>
          signer.getAddress(derivationPath, {
            addressFormat: addressFormat as AddressFormat,
            checkOnDevice,
            skipOpenApp,
          }),
      }),
      method({
        title: "Get extended public key",
        description: "Get the extended public key of a Litecoin account",
        initialValues: { derivationPath: "84'/2'/0'", skipOpenApp: false },
        run: ({ derivationPath, skipOpenApp }) =>
          signer.getExtendedPublicKey(derivationPath, { skipOpenApp }),
      }),
      method({
        title: "Sign Transaction",
        description:
          "Sign a Litecoin transaction without SegWit inputs, from raw previous transactions",
        initialValues: {
          inputs: `${LITECOIN_PREVIOUS_TRANSACTION}:1`,
          associatedKeysets: "44'/2'/0'/0/0",
          changePath: "",
          outputScriptHex:
            "01c022be1d000000001976a914ba14e4e64c1e23f8b113f1d32d4ec7777e61451488ac",
          lockTime: "0",
          skipOpenApp: false,
        },
        run: values =>
          signer.signTransaction(buildTransaction(values), {
            skipOpenApp: values.skipOpenApp,
          }),
      }),
    ];
  },
};

export const dogecoin: SignerKit = {
  title: "Dogecoin",
  build: ({ dmk, sessionId }) => {
    const signer = new SignerBtcLegacyBuilder({
      dmk,
      sessionId,
      profile: DOGECOIN_PROFILE,
    }).build();
    return [
      method({
        title: "Sign Transaction",
        description:
          "Sign a Dogecoin transaction without SegWit inputs, from raw previous transactions",
        initialValues: {
          inputs: `${DOGECOIN_PREVIOUS_TRANSACTION}:1`,
          associatedKeysets: "44'/3'/0'/0/0",
          changePath: "",
          outputScriptHex:
            "01805b6d29010000001976a914ba14e4e64c1e23f8b113f1d32d4ec7777e61451488ac",
          lockTime: "0",
          skipOpenApp: false,
        },
        run: values =>
          signer.signTransaction(buildTransaction(values), {
            skipOpenApp: values.skipOpenApp,
          }),
      }),
    ];
  },
};
