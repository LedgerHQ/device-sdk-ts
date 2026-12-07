import {
  fromPromise,
  hexToBytes,
  method,
  type SignerKit,
} from "_services/signers/types";
import {
  base64StringToBuffer,
  bufferToBase64String,
  bufferToHexaString,
} from "@ledgerhq/device-management-kit";
import {
  Curve,
  LedgerKeyringProtocolBuilder,
  LKRPEnv,
  NobleCryptoService,
  Permissions,
} from "@ledgerhq/device-trusted-app-kit-ledger-keyring-protocol";

const LEDGER_SYNC_APPID = 16;

export const ledgerKeyringProtocol: SignerKit = {
  title: "Ledger Keyring Protocol",
  build: ({ dmk, sessionId }) => {
    const app = new LedgerKeyringProtocolBuilder({
      dmk,
      applicationId: LEDGER_SYNC_APPID,
      env: LKRPEnv.STAGING,
    }).build();
    const cryptoService = new NobleCryptoService();
    return [
      method({
        title: "Authenticate",
        description:
          "Authenticate as an LKRP member. Without a trustchainId, the device is used. An empty private key is a new random one. Permissions is a bit mask (OWNER = 4294967295).",
        initialValues: {
          privateKey: "",
          clientName: "DMK Mobile Sample",
          trustchainId: "",
          permissions: (Permissions.OWNER & ~Permissions.CAN_ADD_BLOCK) >>> 0,
        },
        run: ({ privateKey, clientName, trustchainId, permissions }) =>
          app.authenticate({
            keyPair: cryptoService.importKeyPair(
              privateKey
                ? hexToBytes(privateKey, "The private key")
                : crypto.getRandomValues(new Uint8Array(32)),
              Curve.K256,
            ),
            clientName,
            permissions,
            trustchainId,
            sessionId,
          }),
      }),
      method({
        title: "Encrypt",
        description:
          "Encrypt a UTF8 encoded message, using the extended private key from the trustchain",
        initialValues: { encryptionKey: "", data: "" },
        run: ({ encryptionKey, data }) =>
          fromPromise(async () =>
            bufferToHexaString(
              await app.encryptData(
                hexToBytes(encryptionKey, "The encryption key"),
                new TextEncoder().encode(data),
              ),
            ),
          ),
      }),
      method({
        title: "Decrypt",
        description:
          "Decrypt an encrypted UTF8 encoded message, using the extended private key from the trustchain",
        initialValues: { encryptionKey: "", data: "" },
        run: ({ encryptionKey, data }) =>
          fromPromise(async () =>
            new TextDecoder().decode(
              await app.decryptData(
                hexToBytes(encryptionKey, "The encryption key"),
                hexToBytes(data, "The data"),
              ),
            ),
          ),
      }),
      method({
        title: "Decrypt Base64",
        description:
          "Decrypt arbitrary base64 encoded binary data, using the extended private key from the trustchain",
        initialValues: { encryptionKey: "", data: "" },
        run: ({ encryptionKey, data }) =>
          fromPromise(async () => {
            const encrypted = base64StringToBuffer(data);
            if (encrypted === null) throw new Error("The data is not base64");
            return bufferToBase64String(
              await app.decryptData(
                hexToBytes(encryptionKey, "The encryption key"),
                encrypted,
              ),
            );
          }),
      }),
    ];
  },
};
