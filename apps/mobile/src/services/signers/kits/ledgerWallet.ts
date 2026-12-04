import { hexToBytes, method, type SignerKit } from "_services/signers/types";
import {
  DownloadCustomLockScreenDeviceAction,
  GetCustomLockScreenInfoDeviceAction,
  isCustomLockScreenSupported,
  RemoveCustomLockScreenDeviceAction,
  UploadCustomLockScreenDeviceAction,
} from "@ledgerhq/dmk-ledger-wallet";

const UNLOCK_TIMEOUT = 60 * 1000;

export const ledgerWallet: SignerKit = {
  title: "Ledger Wallet",
  build: ({ dmk, sessionId }) => {
    const { modelId } = dmk.getConnectedDevice({ sessionId });
    if (!isCustomLockScreenSupported(modelId)) return [];
    return [
      method({
        title: "Upload Custom Lock Screen (Hex)",
        description:
          "Upload a custom lock screen image from its processed data in the device format (hex)",
        initialValues: { imageDataHex: "", unlockTimeout: UNLOCK_TIMEOUT },
        run: ({ imageDataHex, unlockTimeout }) =>
          dmk.executeDeviceAction({
            sessionId,
            deviceAction: new UploadCustomLockScreenDeviceAction({
              input: {
                imageData: hexToBytes(imageDataHex, "The image data"),
                unlockTimeout,
              },
            }),
          }),
      }),
      method({
        title: "Fetch Custom Lock Screen",
        description:
          "Retrieve the current custom lock screen image from the device, unless it matches the backup hash",
        initialValues: {
          backupHash: "",
          allowedEmpty: false,
          unlockTimeout: UNLOCK_TIMEOUT,
        },
        run: ({ backupHash, allowedEmpty, unlockTimeout }) =>
          dmk.executeDeviceAction({
            sessionId,
            deviceAction: new DownloadCustomLockScreenDeviceAction({
              input: {
                backupHash: backupHash || undefined,
                allowedEmpty,
                unlockTimeout,
              },
            }),
          }),
      }),
      method({
        title: "Get Custom Lock Screen Info",
        description:
          "Get whether the device has a custom lock screen, its size in bytes and its hash",
        initialValues: { unlockTimeout: UNLOCK_TIMEOUT },
        run: ({ unlockTimeout }) =>
          dmk.executeDeviceAction({
            sessionId,
            deviceAction: new GetCustomLockScreenInfoDeviceAction({
              input: { unlockTimeout },
            }),
          }),
      }),
      method({
        title: "Remove Custom Lock Screen",
        description:
          "Remove the custom lock screen image from the device, restoring the default lock screen",
        initialValues: { unlockTimeout: UNLOCK_TIMEOUT },
        run: ({ unlockTimeout }) =>
          dmk.executeDeviceAction({
            sessionId,
            deviceAction: new RemoveCustomLockScreenDeviceAction({
              input: { unlockTimeout },
            }),
          }),
      }),
    ];
  },
};
