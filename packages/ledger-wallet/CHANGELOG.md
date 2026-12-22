# @ledgerhq/dmk-ledger-wallet

## 0.12.0

### Minor Changes

- [#2330](https://github.com/LedgerHQ/device-sdk-ts/pull/2330) [`016f9be`](https://github.com/LedgerHQ/device-sdk-ts/commit/016f9bef63e9e5ddd61de10bb3933fa360ba4faf) Thanks [@benruseau](https://github.com/benruseau)! - Add a skipDeprecatedApps input to CreateBackupDeviceAction to leave deprecated apps out of the backup

### Patch Changes

- [#2338](https://github.com/LedgerHQ/device-sdk-ts/pull/2338) [`84c4761`](https://github.com/LedgerHQ/device-sdk-ts/commit/84c4761618d977a710792179ad20b0c3397d4083) Thanks [@benruseau](https://github.com/benruseau)! - Fix the app storage count sent to the master consent of RestoreBackupDeviceAction to count apps with data instead of apps without data

## 0.11.0

### Minor Changes

- [#2313](https://github.com/LedgerHQ/device-sdk-ts/pull/2313) [`818bcc6`](https://github.com/LedgerHQ/device-sdk-ts/commit/818bcc65ea577ec40a3c4eb5f81c12e5d74e87ec) Thanks [@benruseau](https://github.com/benruseau)! - Add the GetDeprecatedApps device action returning the installed apps deprecated on the target OS version

### Patch Changes

- [#2312](https://github.com/LedgerHQ/device-sdk-ts/pull/2312) [`27712de`](https://github.com/LedgerHQ/device-sdk-ts/commit/27712de4165766c111012fe1f1f5fa5ec090d5d1) Thanks [@benruseau](https://github.com/benruseau)! - Temporarily bypass app storage backup during OS update backup

- [#2311](https://github.com/LedgerHQ/device-sdk-ts/pull/2311) [`6257ed0`](https://github.com/LedgerHQ/device-sdk-ts/commit/6257ed0a02f0a99d68b72b25a0242e362153724f) Thanks [@benruseau](https://github.com/benruseau)! - Temporarily bypass master consent during OS update restore

## 0.10.0

### Minor Changes

- [#2215](https://github.com/LedgerHQ/device-sdk-ts/pull/2215) [`3f3acd3`](https://github.com/LedgerHQ/device-sdk-ts/commit/3f3acd3dcdf83e975f83aea2e214419cec21df5a) Thanks [@benruseau](https://github.com/benruseau)! - Expose the final firmware name in the OS update path, keeping provider suffixes such as -il3

### Patch Changes

- Updated dependencies [[`3f3acd3`](https://github.com/LedgerHQ/device-sdk-ts/commit/3f3acd3dcdf83e975f83aea2e214419cec21df5a)]:
  - @ledgerhq/device-management-kit@1.13.0

## 0.9.0

### Minor Changes

- [#2166](https://github.com/LedgerHQ/device-sdk-ts/pull/2166) [`3e1c7dc`](https://github.com/LedgerHQ/device-sdk-ts/commit/3e1c7dc7a6956cdce301602d074b4b9f8e130151) Thanks [@benruseau](https://github.com/benruseau)! - Restore backup DA completes with an out of memory status when the app storage restore (0x6733) or the custom lock screen upload (0x5102) runs out of memory. The restore apps storage DA output is now `{ appsStorageResults, isOutOfMemory }` and lists every app with storage, apps not restored being reported with `restoredAppStorage: false`

### Patch Changes

- [#2066](https://github.com/LedgerHQ/device-sdk-ts/pull/2066) [`c9653f1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c9653f1881baa8faa3c4cd60026d4c3fb83faae0) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Exclude test files from the published package

- Updated dependencies [[`c9653f1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c9653f1881baa8faa3c4cd60026d4c3fb83faae0), [`3e1c7dc`](https://github.com/LedgerHQ/device-sdk-ts/commit/3e1c7dc7a6956cdce301602d074b4b9f8e130151), [`194dfcc`](https://github.com/LedgerHQ/device-sdk-ts/commit/194dfcc3e3eed4866831ec2132d87f3625b79bca)]:
  - @ledgerhq/device-management-kit@1.11.1

## 0.8.0

### Minor Changes

- [#2115](https://github.com/LedgerHQ/device-sdk-ts/pull/2115) [`b1be015`](https://github.com/LedgerHQ/device-sdk-ts/commit/b1be01553270e217a913a2f6048d594059333a3f) Thanks [@benruseau](https://github.com/benruseau)! - Restore the Security Key app and its data in a first pass of the RestoreBackup DA, before the other apps

- [#2112](https://github.com/LedgerHQ/device-sdk-ts/pull/2112) [`9c21922`](https://github.com/LedgerHQ/device-sdk-ts/commit/9c2192281b769893e354ed55c32d0e5dbd171363) Thanks [@benruseau](https://github.com/benruseau)! - Add `restoreStatus` (full, partial, out of memory) to the RestoreBackup DA output. Running out of memory while installing the language pack or the apps now stops the restore with this status instead of ending in error

## 0.7.1

### Patch Changes

- [#1963](https://github.com/LedgerHQ/device-sdk-ts/pull/1963) [`f952894`](https://github.com/LedgerHQ/device-sdk-ts/commit/f952894b08b3a7d45f71a9bde7797f27f9c2062f) Thanks [@benruseau](https://github.com/benruseau)! - Hide redundant confirm load/commit image interactions during custom lock screen upload in RestoreBackup when master consent is granted

## 0.7.0

### Minor Changes

- [#1939](https://github.com/LedgerHQ/device-sdk-ts/pull/1939) [`31ff2a4`](https://github.com/LedgerHQ/device-sdk-ts/commit/31ff2a4b12769206f470193bd1cafbbb60b0ff5e) Thanks [@benruseau](https://github.com/benruseau)! - `FlashMcuDeviceAction` now returns whether it flashed the MCU or the bootloader. A `target` of `"mcu"` ends the flash loop; `"bootloader"` is followed by another flash.

### Patch Changes

- Updated dependencies [[`9f5fe55`](https://github.com/LedgerHQ/device-sdk-ts/commit/9f5fe55d03a8029405288d3336019c57b0475250)]:
  - @ledgerhq/device-management-kit@1.11.0

## 0.6.0

### Minor Changes

- [#1901](https://github.com/LedgerHQ/device-sdk-ts/pull/1901) [`b5fc8f0`](https://github.com/LedgerHQ/device-sdk-ts/commit/b5fc8f0d39bfe71741265a4be220eb59b8625e71) Thanks [@benruseau](https://github.com/benruseau)! - Add a bootloader recovery mode to `FlashMcuDeviceAction`. `FlashMcuDAInput` now
  takes a `mode`: `{ mode: "osUpdate", finalFirmware }` keeps the previous
  behaviour, while `{ mode: "bootloaderRecovery" }` resolves the MCU from what the
  device reports, for a device stuck in bootloader mode with no known update path.

The forced MCU versions are now per mode, matching the two legacy flows: an OS
update only aliases a bootloader reporting no version, and resolves everything
else from the MCU catalog constrained by the firmware being installed, while a
recovery keeps the full set of hops. An OS update on a device reporting
bootloader `0.6`, `0.7` or `0.9` previously skipped the catalog and ignored the
final firmware.

### Patch Changes

- Updated dependencies [[`f4a3bee`](https://github.com/LedgerHQ/device-sdk-ts/commit/f4a3beea6aa3c3764771fbb01caee16c0d2becb7), [`856461c`](https://github.com/LedgerHQ/device-sdk-ts/commit/856461cb582efdcb52ddd371797a646ee20264fe), [`acd0c05`](https://github.com/LedgerHQ/device-sdk-ts/commit/acd0c050d9fbf6f306cd4bf43ad3594272da6b20), [`762139e`](https://github.com/LedgerHQ/device-sdk-ts/commit/762139ee3348882aef30bc17a07328b697c9725f)]:
  - @ledgerhq/device-management-kit@1.9.1

## 0.5.0

### Minor Changes

- [#1772](https://github.com/LedgerHQ/device-sdk-ts/pull/1772) [`0b1a06a`](https://github.com/LedgerHQ/device-sdk-ts/commit/0b1a06aebbcad7904a8401cd7c61b017075d871e) Thanks [@benruseau](https://github.com/benruseau)! - Export os update Backup type

## 0.4.0

### Minor Changes

- [#1627](https://github.com/LedgerHQ/device-sdk-ts/pull/1627) [`221cb79`](https://github.com/LedgerHQ/device-sdk-ts/commit/221cb79340eee27b0364e27db2b80e7dfef1b163) Thanks [@benruseau](https://github.com/benruseau)! - Add `RestoreAppsStorageDeviceAction`, restoring per-app storage backups (produced by `CreateBackupDeviceAction`) onto a device, one app at a time, gracefully skipping apps whose restore consent is rejected by the user.

- [#1707](https://github.com/LedgerHQ/device-sdk-ts/pull/1707) [`64db15b`](https://github.com/LedgerHQ/device-sdk-ts/commit/64db15b31aca763b9c2f3d44acc5ba2012a03be6) Thanks [@benruseau](https://github.com/benruseau)! - Adds ResolveOsUpdatePathDeviceAction

- [#1598](https://github.com/LedgerHQ/device-sdk-ts/pull/1598) [`575457e`](https://github.com/LedgerHQ/device-sdk-ts/commit/575457e53cfd6d59e6a273b897d4262b18d1611b) Thanks [@benruseau](https://github.com/benruseau)! - Complete OS update backup creation by collecting language, app storage, and custom lock screen data after ensuring the device is on the dashboard. The device action now returns the generated `Backup` directly instead of saving it internally.

- [#1727](https://github.com/LedgerHQ/device-sdk-ts/pull/1727) [`79c2060`](https://github.com/LedgerHQ/device-sdk-ts/commit/79c2060dd9ddf9872a73c24518a7875bf03a3f61) Thanks [@benruseau](https://github.com/benruseau)! - Add `FlashMcuDeviceAction`.

- [#1634](https://github.com/LedgerHQ/device-sdk-ts/pull/1634) [`911eb1d`](https://github.com/LedgerHQ/device-sdk-ts/commit/911eb1d9945aecd1b0f323a802ad0585e36f8da4) Thanks [@benruseau](https://github.com/benruseau)! - Add `RestoreBackupDeviceAction` to restore a backup previously produced by `CreateBackupDeviceAction`: requests master consent, reinstalls the language pack, apps and their storage, and re-uploads the custom lock screen.

- [#1721](https://github.com/LedgerHQ/device-sdk-ts/pull/1721) [`3f2f0cd`](https://github.com/LedgerHQ/device-sdk-ts/commit/3f2f0cddb28cd4b5fb142e27e983ac59110e17f1) Thanks [@benruseau](https://github.com/benruseau)! - Add `InstallOsUpdateDeviceAction`, installing a single OS update on the device

- [#1622](https://github.com/LedgerHQ/device-sdk-ts/pull/1622) [`72eb0a4`](https://github.com/LedgerHQ/device-sdk-ts/commit/72eb0a484a43ad9195afe059b406d6941aeb8c10) Thanks [@benruseau](https://github.com/benruseau)! - Add OS update backup/restore commands and tasks (`BackupAppStorageCommand`, `GetAppStorageInfoCommand`, `CommitRestoreAppStorageCommand`, `InitRestoreAppStorageCommand`, `RequestMasterConsentCommand`, `RestoreAppStorageCommand`, `BackupAppStorageTask`, `RestoreAppStorageTask`), moved here from `@ledgerhq/device-management-kit`.

- [#1684](https://github.com/LedgerHQ/device-sdk-ts/pull/1684) [`e54d63b`](https://github.com/LedgerHQ/device-sdk-ts/commit/e54d63b3aec00dbdff97c0aaa983025d21d8cc81) Thanks [@benruseau](https://github.com/benruseau)! - Add `CleanDeviceDeviceAction`, uninstalling all installed apps, deleting the installed language pack, and removing the custom lock screen in a single flow.

### Patch Changes

- [#1613](https://github.com/LedgerHQ/device-sdk-ts/pull/1613) [`95e2ce0`](https://github.com/LedgerHQ/device-sdk-ts/commit/95e2ce06155042764ee2ea8a8a0a9edab4366da5) Thanks [@benruseau](https://github.com/benruseau)! - Update usage of `BackupStorageCommand` following its rename to `BackupAppStorageCommand` in `@ledgerhq/device-management-kit`.

- Updated dependencies [[`f5b3738`](https://github.com/LedgerHQ/device-sdk-ts/commit/f5b3738b3ffca4d6ced75497f50b494777a9c073), [`e946c4f`](https://github.com/LedgerHQ/device-sdk-ts/commit/e946c4fddcc770b32f9cf95a84cf7047bf14a06f), [`72eb0a4`](https://github.com/LedgerHQ/device-sdk-ts/commit/72eb0a484a43ad9195afe059b406d6941aeb8c10), [`911eb1d`](https://github.com/LedgerHQ/device-sdk-ts/commit/911eb1d9945aecd1b0f323a802ad0585e36f8da4), [`79c2060`](https://github.com/LedgerHQ/device-sdk-ts/commit/79c2060dd9ddf9872a73c24518a7875bf03a3f61), [`9552e82`](https://github.com/LedgerHQ/device-sdk-ts/commit/9552e829121e9d428c49084136744152c08c0b1c), [`3c071ba`](https://github.com/LedgerHQ/device-sdk-ts/commit/3c071ba2023b1f35e8dc28e4e9d46a46c582b568), [`57ddf0b`](https://github.com/LedgerHQ/device-sdk-ts/commit/57ddf0ba8ac2503f92d1bfb9c8f936a7a402da4a), [`fadb5c2`](https://github.com/LedgerHQ/device-sdk-ts/commit/fadb5c24d1bb7ce588f2d26d6fbc5692f5b29e95), [`575457e`](https://github.com/LedgerHQ/device-sdk-ts/commit/575457e53cfd6d59e6a273b897d4262b18d1611b), [`37ba2fd`](https://github.com/LedgerHQ/device-sdk-ts/commit/37ba2fd5583ab6477442627f182c2d493858a3b0), [`221cb79`](https://github.com/LedgerHQ/device-sdk-ts/commit/221cb79340eee27b0364e27db2b80e7dfef1b163), [`3f2f0cd`](https://github.com/LedgerHQ/device-sdk-ts/commit/3f2f0cddb28cd4b5fb142e27e983ac59110e17f1), [`c7ce54e`](https://github.com/LedgerHQ/device-sdk-ts/commit/c7ce54e5658266d0c1c3d3d76a820f82b6cdcd0a), [`95e2ce0`](https://github.com/LedgerHQ/device-sdk-ts/commit/95e2ce06155042764ee2ea8a8a0a9edab4366da5), [`bbab1db`](https://github.com/LedgerHQ/device-sdk-ts/commit/bbab1dbb4704f89506d0780d2ce0a044992a31d6)]:
  - @ledgerhq/device-management-kit@1.8.0

## 0.3.0

### Minor Changes

- [#1411](https://github.com/LedgerHQ/device-sdk-ts/pull/1411) [`36105c4`](https://github.com/LedgerHQ/device-sdk-ts/commit/36105c4b319e9be5983958bed4031efdddefca01) Thanks [@benruseau](https://github.com/benruseau)! - Add backup device action

### Patch Changes

- Updated dependencies [[`d26b6c4`](https://github.com/LedgerHQ/device-sdk-ts/commit/d26b6c4717eff4d1c9b4e0c7d197b438e15c010b)]:
  - @ledgerhq/device-management-kit@1.5.1

## 0.2.0

### Minor Changes

- [#1262](https://github.com/LedgerHQ/device-sdk-ts/pull/1262) [`447f6d1`](https://github.com/LedgerHQ/device-sdk-ts/commit/447f6d14f615aaa123500da21c6812fbe68e4e7f) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Implement utils for Custom Lock Screen

- [#1263](https://github.com/LedgerHQ/device-sdk-ts/pull/1263) [`f6ed8e9`](https://github.com/LedgerHQ/device-sdk-ts/commit/f6ed8e90341c8063eb3ae14274d85d0fe827c366) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - New package for Ledger Wallet device actions

  This package provides advanced device actions specifically designed for Ledger Wallet applications. It extends the capabilities of `@ledgerhq/device-management-kit` with specialized functionality that is only needed by Ledger Wallet products.

- [#1262](https://github.com/LedgerHQ/device-sdk-ts/pull/1262) [`b63acfa`](https://github.com/LedgerHQ/device-sdk-ts/commit/b63acfad259df50e824b8eab08d305eed1b0f888) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Implement Custom Lock Screen device actions

- [#1262](https://github.com/LedgerHQ/device-sdk-ts/pull/1262) [`0031856`](https://github.com/LedgerHQ/device-sdk-ts/commit/0031856a68ad10a461bbefe43d134a897c736ef2) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add Custom Lock Screen device actions and image processing utilities

  **Device Actions:**

  - `UploadCustomLockScreenDeviceAction`: Upload custom lock screen images to device
  - `DownloadCustomLockScreenDeviceAction`: Download current lock screen image from device
  - `RemoveCustomLockScreenDeviceAction`: Remove custom lock screen from device

  **Image Processing Utilities:**

  - Fitting algorithms (cover) for Stax and Flex screen dimensions
  - Grayscale dithering (Floyd-Steinberg, Atkinson, Reduced Atkinson)
  - Device-specific encoding/decoding for Stax and Flex screens

- [#1268](https://github.com/LedgerHQ/device-sdk-ts/pull/1268) [`f4aa45f`](https://github.com/LedgerHQ/device-sdk-ts/commit/f4aa45fd5b2d582b7c76fa69862f88f473dc26f7) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add BackgroundImage commands for custom lock screen management

  New commands: CreateBackgroundImageCommand, UploadBackgroundImageChunkCommand, CommitBackgroundImageCommand, GetBackgroundImageHashCommand, FetchBackgroundImageChunkCommand, DeleteBackgroundImageCommand

### Patch Changes

- Updated dependencies [[`974e0f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/974e0f8789d711e3be8966d4b19f3128bf70bb28), [`974e0f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/974e0f8789d711e3be8966d4b19f3128bf70bb28), [`c97b5c0`](https://github.com/LedgerHQ/device-sdk-ts/commit/c97b5c08f7d096e8c2a1c1ec8140fe47379d6289), [`b63acfa`](https://github.com/LedgerHQ/device-sdk-ts/commit/b63acfad259df50e824b8eab08d305eed1b0f888), [`0031856`](https://github.com/LedgerHQ/device-sdk-ts/commit/0031856a68ad10a461bbefe43d134a897c736ef2), [`80f7372`](https://github.com/LedgerHQ/device-sdk-ts/commit/80f737276d5e9a3cda58e548f454fa2114384efd), [`974e0f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/974e0f8789d711e3be8966d4b19f3128bf70bb28)]:
  - @ledgerhq/device-management-kit@1.1.0
