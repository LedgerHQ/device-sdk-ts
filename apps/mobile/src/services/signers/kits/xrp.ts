import { hexToBytes, method, type SignerKit } from "_services/signers/types";
import { ContextModuleChainID } from "@ledgerhq/context-module";
import { Curve, SignerXrpBuilder } from "@ledgerhq/device-signer-kit-xrp";

const DERIVATION_PATH = "44'/144'/0'/0/0";

export const xrp: SignerKit = {
  title: "Xrp",
  build: ({ dmk, sessionId, originToken, contextModule }) => {
    const signer = new SignerXrpBuilder({ dmk, sessionId, originToken })
      .withContextModule(contextModule(ContextModuleChainID.Xrp))
      .build();
    return [
      method({
        title: "Get App Config",
        description: "Get the app configuration from the device",
        initialValues: { skipOpenApp: false },
        run: ({ skipOpenApp }) => signer.getAppConfig({ skipOpenApp }),
      }),
      method({
        title: "Get Address",
        description: "Get an address from the device",
        initialValues: {
          derivationPath: DERIVATION_PATH,
          checkOnDevice: false,
          returnChainCode: false,
          skipOpenApp: false,
          curve: Curve.Secp256k1 as string,
        },
        run: ({
          derivationPath,
          checkOnDevice,
          returnChainCode,
          skipOpenApp,
          curve,
        }) =>
          signer.getAddress(derivationPath, {
            checkOnDevice,
            returnChainCode,
            skipOpenApp,
            curve: curve as Curve,
          }),
      }),
      method({
        title: "Sign Transaction",
        description: "Sign a transaction with the device",
        initialValues: {
          derivationPath: DERIVATION_PATH,
          transaction: "",
          skipOpenApp: false,
          curve: Curve.Secp256k1 as string,
        },
        run: ({ derivationPath, transaction, skipOpenApp, curve }) =>
          signer.signTransaction(
            derivationPath,
            hexToBytes(transaction, "The transaction"),
            { skipOpenApp, curve: curve as Curve },
          ),
      }),
    ];
  },
};
