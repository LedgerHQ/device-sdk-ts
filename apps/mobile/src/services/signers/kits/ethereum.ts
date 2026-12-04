import { hexToBytes, method, type SignerKit } from "_services/signers/types";
import { ContextModuleChainID } from "@ledgerhq/context-module";
import {
  SignerEthBuilder,
  type TypedData,
} from "@ledgerhq/device-signer-kit-ethereum";

const DERIVATION_PATH = "44'/60'/0'/0/0";

const PERMIT = `{"domain":{"name":"USD Coin","verifyingContract":"0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48","chainId":1,"version":"2"},"primaryType":"Permit","message":{"deadline":1718992051,"nonce":0,"spender":"0x111111125421ca6dc452d289314280a0f8842a65","owner":"0x6cbcd73cd8e8a42844662f0a0e76d7f79afd933d","value":"115792089237316195423570985008687907853269984665640564039457584007913129639935"},"types":{"EIP712Domain":[{"name":"name","type":"string"},{"name":"version","type":"string"},{"name":"chainId","type":"uint256"},{"name":"verifyingContract","type":"address"}],"Permit":[{"name":"owner","type":"address"},{"name":"spender","type":"address"},{"name":"value","type":"uint256"},{"name":"nonce","type":"uint256"},{"name":"deadline","type":"uint256"}]}}`;

export const ethereum: SignerKit = {
  title: "Ethereum",
  build: ({ dmk, sessionId, originToken, contextModule }) => {
    const signer = new SignerEthBuilder({ dmk, sessionId, originToken })
      .withContextModule(contextModule(ContextModuleChainID.Ethereum))
      .build();
    return [
      method({
        title: "Verify safe address",
        description:
          "Perform all the actions necessary to verify a safe address on the device",
        initialValues: {
          safeContractAddress: "",
          chainId: 1,
          skipOpenApp: false,
        },
        run: ({ safeContractAddress, chainId, skipOpenApp }) =>
          signer.verifySafeAddress(safeContractAddress, {
            chainId,
            skipOpenApp,
          }),
      }),
      method({
        title: "Get address",
        description:
          "Perform all the actions necessary to get an ethereum address from the device",
        initialValues: {
          derivationPath: DERIVATION_PATH,
          chainId: "",
          checkOnDevice: false,
          returnChainCode: false,
          skipOpenApp: false,
        },
        run: ({
          derivationPath,
          chainId,
          checkOnDevice,
          returnChainCode,
          skipOpenApp,
        }) =>
          signer.getAddress(derivationPath, {
            ...(checkOnDevice &&
            chainId !== "" &&
            !Number.isNaN(Number(chainId))
              ? { chainId: Number(chainId) }
              : {}),
            checkOnDevice,
            returnChainCode,
            skipOpenApp,
          }),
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
        title: "Sign transaction",
        description:
          "Perform all the actions necessary to sign a transaction with the device (serialized unsigned TX, hex)",
        initialValues: {
          derivationPath: DERIVATION_PATH,
          transaction: "",
          skipOpenApp: false,
        },
        run: ({ derivationPath, transaction, skipOpenApp }) =>
          signer.signTransaction(
            derivationPath,
            hexToBytes(transaction, "The transaction"),
            { skipOpenApp },
          ),
      }),
      method({
        title: "Sign typed message",
        description:
          "Perform all the actions necessary to sign a typed message on the device",
        initialValues: {
          derivationPath: DERIVATION_PATH,
          message: PERMIT,
          skipOpenApp: false,
        },
        run: ({ derivationPath, message, skipOpenApp }) =>
          signer.signTypedData(
            derivationPath,
            JSON.parse(message) as TypedData,
            {
              skipOpenApp,
            },
          ),
      }),
      method({
        title: "Sign Delegation Authorization",
        description:
          "Perform all the actions necessary to sign an EIP 7702 Delegation Authorization with the device",
        initialValues: {
          derivationPath: DERIVATION_PATH,
          nonce: 0,
          contractAddress: "0x",
          chainId: 1,
        },
        run: ({ derivationPath, nonce, contractAddress, chainId }) =>
          signer.signDelegationAuthorization(
            derivationPath,
            chainId,
            contractAddress,
            nonce,
          ),
      }),
    ];
  },
};
