import { hexToBytes, method, type SignerKit } from "_services/signers/types";
import { ContextModuleChainID } from "@ledgerhq/context-module";
import { base64StringToBuffer } from "@ledgerhq/device-management-kit";
import {
  SignerSolanaBuilder,
  SignMessageVersion,
} from "@ledgerhq/device-signer-kit-solana";
import bs58 from "bs58";

const DERIVATION_PATH = "44'/501'/0'/0'";
const SOLANA_RPC_URL = "https://solana.coin.ledger.com";

export const solana: SignerKit = {
  title: "Solana",
  build: ({ dmk, sessionId, originToken, contextModule }) => {
    const signer = new SignerSolanaBuilder({
      dmk,
      sessionId,
      originToken,
      solanaRPCURL: SOLANA_RPC_URL,
    })
      .withContextModule(contextModule(ContextModuleChainID.Solana))
      .build();
    return [
      method({
        title: "Get address",
        description:
          "Perform all the actions necessary to get a Solana address from the device",
        initialValues: {
          derivationPath: DERIVATION_PATH,
          checkOnDevice: false,
          skipOpenApp: false,
        },
        run: ({ derivationPath, checkOnDevice, skipOpenApp }) =>
          signer.getAddress(derivationPath, { checkOnDevice, skipOpenApp }),
      }),
      method({
        title: "Sign transaction",
        description:
          "Perform all the actions necessary to sign a Solana transaction with the device (base64 of tx.serialize() or tx.serializeMessage())",
        initialValues: {
          derivationPath: DERIVATION_PATH,
          transaction: "",
          skipOpenApp: false,
          delayed: false,
          tokenAddress: "",
          mintAddress: "",
          tokenInternalId: "",
          createATAAddress: "",
          createATAMintAddress: "",
        },
        run: ({
          derivationPath,
          transaction,
          skipOpenApp,
          delayed,
          tokenAddress,
          mintAddress,
          tokenInternalId,
          createATAAddress,
          createATAMintAddress,
        }) => {
          const serialized = base64StringToBuffer(transaction);
          if (serialized === null) {
            throw new Error("The transaction is not base64");
          }
          const createATA =
            createATAAddress && createATAMintAddress
              ? { address: createATAAddress, mintAddress: createATAMintAddress }
              : undefined;
          const hasResolutionContext =
            tokenAddress || mintAddress || tokenInternalId || createATA;
          return signer.signTransaction(derivationPath, serialized, {
            ...(hasResolutionContext && {
              transactionResolutionContext: {
                tokenAddress: tokenAddress || undefined,
                mintAddress: mintAddress || undefined,
                tokenInternalId: tokenInternalId || undefined,
                createATA,
              },
            }),
            skipOpenApp,
            delayed,
          });
        },
      }),
      method({
        title: "Sign off chain message",
        description:
          "Perform all the actions necessary to sign a solana off-chain message from the device (version: v0, v1, legacy or raw)",
        initialValues: {
          derivationPath: DERIVATION_PATH,
          message: "Hello World",
          version: SignMessageVersion.V0 as string,
          skipOpenApp: false,
          appDomain: "",
          signers: "",
        },
        run: ({
          derivationPath,
          message,
          version,
          skipOpenApp,
          appDomain,
          signers,
        }) => {
          const payload =
            version === SignMessageVersion.Raw
              ? hexToBytes(message.replace(/\s/g, ""), "The raw message")
              : message;
          const extraSigners =
            version === SignMessageVersion.V1 && signers.trim()
              ? signers
                  .split(",")
                  .map(signerKey => signerKey.trim())
                  .filter(Boolean)
                  .map(signerKey => bs58.decode(signerKey))
              : undefined;
          return signer.signMessage(derivationPath, payload, {
            version: version as SignMessageVersion,
            skipOpenApp,
            appDomain:
              version === SignMessageVersion.V0 && appDomain
                ? appDomain
                : undefined,
            signers: extraSigners,
          });
        },
      }),
      method({
        title: "Get app configuration",
        description:
          "Perform all the actions necessary to get the Solana app configuration from the device",
        initialValues: {},
        run: () => signer.getAppConfiguration(),
      }),
    ];
  },
};
