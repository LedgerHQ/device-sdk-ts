# @ledgerhq/device-signer-kit-ethereum

## 1.20.1

### Patch Changes

- [#2318](https://github.com/LedgerHQ/device-sdk-ts/pull/2318) [`1e08afe`](https://github.com/LedgerHQ/device-sdk-ts/commit/1e08afe41b8393069653f4569b8aa9b2c1ad94d9) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Report EIP-712 V2 signing as the existing SIGN_TYPED_DATA step and remove the SIGN_TYPED_DATA_V2 step, so consumers need no change to track the signature prompt

## 1.20.0

### Minor Changes

- [#2288](https://github.com/LedgerHQ/device-sdk-ts/pull/2288) [`5c7ec16`](https://github.com/LedgerHQ/device-sdk-ts/commit/5c7ec16747f98b02813499d4f4b2911fff6c1fc8) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Clear sign EIP-712 V2 messages that CAL describes: their message info and field descriptors are sent between the values and the signature, each descriptor preceded by the token, NFT, trusted name or enum entry it needs. Messages without a description are still signed raw.

- [#2285](https://github.com/LedgerHQ/device-sdk-ts/pull/2285) [`341bac2`](https://github.com/LedgerHQ/device-sdk-ts/commit/341bac2cda18f2cf7a4dc907e02b3ba71c64f6da) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Sign typed data through the EIP-712 V2 protocol on apps that implement it. V2 delivers the whole type dictionary and the whole value tree as one TLV payload each, then triggers the signature with a bare command, replacing V1's field-by-field streaming. It is raw-only for now, so the device displays every value unformatted and requires blind signing to be enabled.

- [#2308](https://github.com/LedgerHQ/device-sdk-ts/pull/2308) [`1d74432`](https://github.com/LedgerHQ/device-sdk-ts/commit/1d744320931ddce06713555bd0840315bba87c77) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Signing fails explicitly for a field resolved by an ERC-7730 oracle (Trust Service), not supported yet. Maps are now used from Ethereum app 1.25.0, which requires the source of MAP_ENTRY and MAP_REF and refuses a map entry provided twice: an entry looked up by several fields is now provided once

### Patch Changes

- [#2286](https://github.com/LedgerHQ/device-sdk-ts/pull/2286) [`a5e398f`](https://github.com/LedgerHQ/device-sdk-ts/commit/a5e398f87ff42e2101af8077f03a16712d706a57) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Provide the EIP-712 V2 message info and field descriptor contexts with P2 = 02.

- [#2287](https://github.com/LedgerHQ/device-sdk-ts/pull/2287) [`4601b1f`](https://github.com/LedgerHQ/device-sdk-ts/commit/4601b1f482e6927a40713d1e2151762b03665763) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Resolve the EIP-712 V2 paths and primary type hash of a typed message.

- Updated dependencies [[`35d1e9f`](https://github.com/LedgerHQ/device-sdk-ts/commit/35d1e9f8781618ee999676ae509936257ea797b6), [`f28cc6a`](https://github.com/LedgerHQ/device-sdk-ts/commit/f28cc6a263c43fe428f451af57a7d35c3e7cb661)]:
  - @ledgerhq/context-module@2.12.0

## 1.19.1

### Patch Changes

- [#2260](https://github.com/LedgerHQ/device-sdk-ts/pull/2260) [`19993fb`](https://github.com/LedgerHQ/device-sdk-ts/commit/19993fb95f2adcc5b4a2c0e47252e3815fa791df) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Use the UTF-8 byte length when signing personal messages so non-ASCII text is sent in full.

- Updated dependencies [[`76d5a03`](https://github.com/LedgerHQ/device-sdk-ts/commit/76d5a03b5a5bc3f596672fc0eb5b9f8a8cc47870), [`c9653f1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c9653f1881baa8faa3c4cd60026d4c3fb83faae0), [`f98c233`](https://github.com/LedgerHQ/device-sdk-ts/commit/f98c2332184f840a49b412a7ead4d5b47a97b917)]:
  - @ledgerhq/device-contacts-kit@0.6.0
  - @ledgerhq/signer-utils@1.3.1
  - @ledgerhq/device-management-kit@1.14.0

## 1.19.0

### Minor Changes

- [#1718](https://github.com/LedgerHQ/device-sdk-ts/pull/1718) [`58b21a8`](https://github.com/LedgerHQ/device-sdk-ts/commit/58b21a849530fdd8b4424a321e81edbfd3bb26ba) Thanks [@mbertin-ledger](https://github.com/mbertin-ledger)! - Support ERC-7730 v2 maps looked up by the device: provide the MAP_ENTRY matching the key read from the transaction (`PROVIDE MAP ENTRY` APDU `0x3A`) before the field referencing it, and resolve tokens and NFT collections from map entry values. Descriptors using maps are not clear signed on Ethereum app versions older than 1.23.0

- [#2221](https://github.com/LedgerHQ/device-sdk-ts/pull/2221) [`90029af`](https://github.com/LedgerHQ/device-sdk-ts/commit/90029afab912afc72275c31f51ba2d343b2e521c) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Stop sending v1 blind signing reports: each signing now only sends the v2 sign report.

### Patch Changes

- Updated dependencies [[`cc940b8`](https://github.com/LedgerHQ/device-sdk-ts/commit/cc940b8e988ac19ea357dc3c4222502975a1de06), [`db9083e`](https://github.com/LedgerHQ/device-sdk-ts/commit/db9083edf6104d2f0f5ec56111359682b3168974), [`64836fe`](https://github.com/LedgerHQ/device-sdk-ts/commit/64836fe4e2af2dd419baef9c8b3e1e027484fd64), [`5f9f06e`](https://github.com/LedgerHQ/device-sdk-ts/commit/5f9f06ebb3aa7cd7b5a1ecdb89b09e209f544d63), [`90029af`](https://github.com/LedgerHQ/device-sdk-ts/commit/90029afab912afc72275c31f51ba2d343b2e521c), [`5906edc`](https://github.com/LedgerHQ/device-sdk-ts/commit/5906edc769d71a13ec9c5545c1af95234bf05806)]:
  - @ledgerhq/context-module@2.11.0

## 1.18.3

### Patch Changes

- [#2174](https://github.com/LedgerHQ/device-sdk-ts/pull/2174) [`6842ce8`](https://github.com/LedgerHQ/device-sdk-ts/commit/6842ce86543a2a32b4330237213fbe06281a7da0) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Send the descriptor join ID in EIP-712 amount-join filters on Ethereum app 1.23.0 and later

- [#2066](https://github.com/LedgerHQ/device-sdk-ts/pull/2066) [`c9653f1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c9653f1881baa8faa3c4cd60026d4c3fb83faae0) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Exclude test files from the published package

- [#2163](https://github.com/LedgerHQ/device-sdk-ts/pull/2163) [`84a235a`](https://github.com/LedgerHQ/device-sdk-ts/commit/84a235a5522066010ce61bf0521df752a2c05c05) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Reload the typed-data certificate before each EIP-712 filter or token once another certificate replaced it

- [#2183](https://github.com/LedgerHQ/device-sdk-ts/pull/2183) [`1522dee`](https://github.com/LedgerHQ/device-sdk-ts/commit/1522deee6511d9f82ad3700ef0d4bf7729ab9149) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Provide the transaction check again before the blind sign fallback, since the failed sign clears it on the device

- Updated dependencies [[`c9653f1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c9653f1881baa8faa3c4cd60026d4c3fb83faae0), [`fe1e363`](https://github.com/LedgerHQ/device-sdk-ts/commit/fe1e363fcc36ba1462d9cf8b14a32a76582f1aed), [`58b64fa`](https://github.com/LedgerHQ/device-sdk-ts/commit/58b64fa1e280d1e1496d03743b2d9886919c838b), [`52e3862`](https://github.com/LedgerHQ/device-sdk-ts/commit/52e386221447e2068a6ef2f97b7098b109a5b993), [`9568758`](https://github.com/LedgerHQ/device-sdk-ts/commit/95687582a071f25d5eeb362c561225c5d4d30a7c), [`f645a5d`](https://github.com/LedgerHQ/device-sdk-ts/commit/f645a5d68cf21f333ad7acaaaa7ec39415d1e054), [`0f1f603`](https://github.com/LedgerHQ/device-sdk-ts/commit/0f1f603dc354baa5742951445d60ee239deb173b)]:
  - @ledgerhq/context-module@2.9.0
  - @ledgerhq/device-management-kit@1.12.0

## 1.18.2

### Patch Changes

- Require context-module 2.7.0 (sign reporter enabled)

- Updated dependencies [[`ffd105c`](https://github.com/LedgerHQ/device-sdk-ts/commit/ffd105c2b1f271ab7203abff8ab56ab4f344439d)]:
  - @ledgerhq/context-module@2.7.0

## 1.18.1

### Patch Changes

- [#1859](https://github.com/LedgerHQ/device-sdk-ts/pull/1859) [`ecb75ff`](https://github.com/LedgerHQ/device-sdk-ts/commit/ecb75ffc4042a5c2da342706dda13fba3423d308) Thanks [@pvautherin-ledger](https://github.com/pvautherin-ledger)! - Update type for SignTransaction/TypedData factories

- Updated dependencies [[`acf298b`](https://github.com/LedgerHQ/device-sdk-ts/commit/acf298b8deadbed10c516553d4b824015618a0d3), [`ac41ccc`](https://github.com/LedgerHQ/device-sdk-ts/commit/ac41ccc40158ac1edd3493bf88a7d7c25f2c60b9), [`5030e85`](https://github.com/LedgerHQ/device-sdk-ts/commit/5030e85dea4f36a2307609dcabe20eee607f08ab), [`1fe060e`](https://github.com/LedgerHQ/device-sdk-ts/commit/1fe060e78f76b03960c0a23c6bb93fa54cad8915), [`f275d1e`](https://github.com/LedgerHQ/device-sdk-ts/commit/f275d1ea15dc3a4fd58379c47a5219b1f84967de), [`c6a2056`](https://github.com/LedgerHQ/device-sdk-ts/commit/c6a205652ebb21f154b26f6dda2b22d7119ccbaa), [`f4a3bee`](https://github.com/LedgerHQ/device-sdk-ts/commit/f4a3beea6aa3c3764771fbb01caee16c0d2becb7), [`856461c`](https://github.com/LedgerHQ/device-sdk-ts/commit/856461cb582efdcb52ddd371797a646ee20264fe), [`acd0c05`](https://github.com/LedgerHQ/device-sdk-ts/commit/acd0c050d9fbf6f306cd4bf43ad3594272da6b20), [`762139e`](https://github.com/LedgerHQ/device-sdk-ts/commit/762139ee3348882aef30bc17a07328b697c9725f)]:
  - @ledgerhq/device-contacts-kit@0.5.0
  - @ledgerhq/context-module@2.6.0
  - @ledgerhq/device-management-kit@1.9.1

## 1.18.0

### Minor Changes

- [#1822](https://github.com/LedgerHQ/device-sdk-ts/pull/1822) [`118b869`](https://github.com/LedgerHQ/device-sdk-ts/commit/118b869addc7b3fca680a139bd1a51eaecac43b2) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Show a saved contact name in place of the raw recipient address when reviewing a transaction, matched against the address book given to `withAddressBook`. Only the transaction recipient is matched, and a contact the device rejects never costs the signature.

- [#1840](https://github.com/LedgerHQ/device-sdk-ts/pull/1840) [`30100b5`](https://github.com/LedgerHQ/device-sdk-ts/commit/30100b5a19cd977320a18338c08590a7830b58eb) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Provide matching external contacts before signing on prerelease builds of the Ethereum app: the Contacts support check now compares only the release core, so an app reporting e.g. 1.23.0-rc2 against a 1.23.0 minimum is no longer treated as too old

### Patch Changes

- Updated dependencies [[`7e4bc4e`](https://github.com/LedgerHQ/device-sdk-ts/commit/7e4bc4e92c213dcafd34f7f969356bb13d01bf3b), [`6f51c2e`](https://github.com/LedgerHQ/device-sdk-ts/commit/6f51c2eda5321d30690330459f673c8e0a9044a2), [`30100b5`](https://github.com/LedgerHQ/device-sdk-ts/commit/30100b5a19cd977320a18338c08590a7830b58eb), [`943650b`](https://github.com/LedgerHQ/device-sdk-ts/commit/943650b911a9c9a07c3ad29ea2057eb8a4b99c07)]:
  - @ledgerhq/device-contacts-kit@0.4.0
  - @ledgerhq/device-management-kit@1.9.0

## 1.17.0

### Minor Changes

- [#1805](https://github.com/LedgerHQ/device-sdk-ts/pull/1805) [`0908610`](https://github.com/LedgerHQ/device-sdk-ts/commit/0908610b4c98641e98fc236cf5065feaebc2ee65) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Accept an optional EVM address book in SignerEthBuilder via withAddressBook, exposing the EvmAddressBook public model

- [#1775](https://github.com/LedgerHQ/device-sdk-ts/pull/1775) [`a486f4d`](https://github.com/LedgerHQ/device-sdk-ts/commit/a486f4d5df41bcd5fc7c180110f263d316f9b2c1) Thanks [@pvautherin-ledger](https://github.com/pvautherin-ledger)! - Add SignTransactionDeviceActionFactory and SignTypedDataDeviceActionFactory public composable factories that hide internal service wiring (mapper, parser, typed-data parser) from consumers

- [#1798](https://github.com/LedgerHQ/device-sdk-ts/pull/1798) [`20dff30`](https://github.com/LedgerHQ/device-sdk-ts/commit/20dff303681ad5799a540c7b6470e2cfa3dc02a6) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Implement v2 sign-event reporting for Ethereum

### Patch Changes

- Updated dependencies [[`8bd6cf3`](https://github.com/LedgerHQ/device-sdk-ts/commit/8bd6cf3f2ed9b60ede2bce7193d24ac40c9c65ce), [`089b421`](https://github.com/LedgerHQ/device-sdk-ts/commit/089b421cd1d2e7d16d99cfaf145c1776522c5cfb), [`a3de88a`](https://github.com/LedgerHQ/device-sdk-ts/commit/a3de88a7b6720729adec59294f9a793a1afcaff2)]:
  - @ledgerhq/context-module@2.5.0

## 1.16.0

### Minor Changes

- [#1471](https://github.com/LedgerHQ/device-sdk-ts/pull/1471) [`2ac3c1e`](https://github.com/LedgerHQ/device-sdk-ts/commit/2ac3c1e6f817348079c0ba2dd64f30a63c9b4b72) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Adaptation to ContextModule 2.0

### Patch Changes

- Updated dependencies [[`95d1bf8`](https://github.com/LedgerHQ/device-sdk-ts/commit/95d1bf8ea5a122dbb46573dea0b7fb315de8bbfb), [`5da4263`](https://github.com/LedgerHQ/device-sdk-ts/commit/5da4263bf6fa73a5803663a8ba0745a7368d4e36)]:
  - @ledgerhq/context-module@2.0.0
  - @ledgerhq/device-management-kit@1.5.0

## 1.15.1

### Patch Changes

- [#1475](https://github.com/LedgerHQ/device-sdk-ts/pull/1475) [`688ad71`](https://github.com/LedgerHQ/device-sdk-ts/commit/688ad71e53ae8f74e40c91ad5435469a506cb114) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Normalize EIP-712 `domain.chainId` to `number | null` before reporting blind signing events, fixing a "chainId invalid type" error when dapps provide a hex string (e.g. `"0x1"`)

- Updated dependencies [[`b06170e`](https://github.com/LedgerHQ/device-sdk-ts/commit/b06170e14252faddf9b2ff4d96cbb6f83927da4d)]:
  - @ledgerhq/device-management-kit@1.4.1

## 1.15.0

### Minor Changes

- [#1450](https://github.com/LedgerHQ/device-sdk-ts/pull/1450) [`8a44481`](https://github.com/LedgerHQ/device-sdk-ts/commit/8a44481eefe12797a03c7c44cfb6a64fbea7ae1d) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add AccountOwnership context loader for Concordium on-device address verification via trusted metadata service

### Patch Changes

- [#1446](https://github.com/LedgerHQ/device-sdk-ts/pull/1446) [`5e812cf`](https://github.com/LedgerHQ/device-sdk-ts/commit/5e812cf549ac67d0528d3eebd102581fe3187835) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Align Ethereum device action error typing with the DMK task result error contract.

- Updated dependencies [[`c428276`](https://github.com/LedgerHQ/device-sdk-ts/commit/c42827651315a343eee47061c9751d30c4c379b8), [`c371e43`](https://github.com/LedgerHQ/device-sdk-ts/commit/c371e435f066346af656ffe8a0f5a2dcba26eee4), [`106a40f`](https://github.com/LedgerHQ/device-sdk-ts/commit/106a40f18f93d04b0eb2646e4b0f5af748df16d6), [`2d4950f`](https://github.com/LedgerHQ/device-sdk-ts/commit/2d4950f73e2fdb988c1d40a57f5813863457acf2), [`b473783`](https://github.com/LedgerHQ/device-sdk-ts/commit/b4737837cb50a260ff94b0745da3a288a1222999), [`006b63d`](https://github.com/LedgerHQ/device-sdk-ts/commit/006b63da567101999284691e15ed4d49473540e7), [`36105c4`](https://github.com/LedgerHQ/device-sdk-ts/commit/36105c4b319e9be5983958bed4031efdddefca01), [`99734ee`](https://github.com/LedgerHQ/device-sdk-ts/commit/99734ee385bcf94aa5b1b38879cd0bc1a28fa031), [`fc8c132`](https://github.com/LedgerHQ/device-sdk-ts/commit/fc8c132c59e5e0aaa3a9c2563006c32f7093ba34), [`3a86e5c`](https://github.com/LedgerHQ/device-sdk-ts/commit/3a86e5c7d2b33c054344bb2ec79261cc49a2b919)]:
  - @ledgerhq/context-module@1.17.0
  - @ledgerhq/device-management-kit@1.3.0

## 1.14.0

### Minor Changes

- [#1398](https://github.com/LedgerHQ/device-sdk-ts/pull/1398) [`b3a1237`](https://github.com/LedgerHQ/device-sdk-ts/commit/b3a12375828a542e1d7aa7111a8a0362bcb61106) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add blind signing detection and reporting to sign transaction and sign typed data device actions

### Patch Changes

- [#1423](https://github.com/LedgerHQ/device-sdk-ts/pull/1423) [`49fd761`](https://github.com/LedgerHQ/device-sdk-ts/commit/49fd761ed08770c573bd88ad358b87997a4187fe) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Fix duplicate PROXY_INFO send in EIP-712 typed data signing that caused a challenge mismatch error on the device

- Updated dependencies [[`b3a1237`](https://github.com/LedgerHQ/device-sdk-ts/commit/b3a12375828a542e1d7aa7111a8a0362bcb61106), [`3a8cb57`](https://github.com/LedgerHQ/device-sdk-ts/commit/3a8cb572d8884d34af05cbe969dd883bcf1b5add), [`14774e0`](https://github.com/LedgerHQ/device-sdk-ts/commit/14774e003e2ac03077cc6e8978cb94c02d624f02), [`1d58662`](https://github.com/LedgerHQ/device-sdk-ts/commit/1d586621b7a4a2ab6d3940aa6024abc2f6402c33)]:
  - @ledgerhq/signer-utils@1.2.0
  - @ledgerhq/context-module@1.16.0

## 1.13.0

### Minor Changes

- [#1336](https://github.com/LedgerHQ/device-sdk-ts/pull/1336) [`afbcc2b`](https://github.com/LedgerHQ/device-sdk-ts/commit/afbcc2b26785815beb069bf10f6774d342734dae) Thanks [@pdeville-ledger](https://github.com/pdeville-ledger)! - Add device action factories for GetAddress and SignPersonalMessage

### Patch Changes

- [#1347](https://github.com/LedgerHQ/device-sdk-ts/pull/1347) [`ae31fcc`](https://github.com/LedgerHQ/device-sdk-ts/commit/ae31fcc504186452ed86c18dc6f656ac356998a3) Thanks [@pdeville-ledger](https://github.com/pdeville-ledger)! - Extract hardcoded appName string literals into shared APP_NAME constants

## 1.12.0

### Minor Changes

- [#1326](https://github.com/LedgerHQ/device-sdk-ts/pull/1326) [`f42443c`](https://github.com/LedgerHQ/device-sdk-ts/commit/f42443c2fbbcef0d5a563a8ed3bee29e7579885d) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add gated signing support: gate context provision in app-binder tasks, and send PROXY_INFO/GATED_SIGNING only when Ethereum app is 1.22.0 or newer. Add EthAppVersions constants for version thresholds.

- [#1313](https://github.com/LedgerHQ/device-sdk-ts/pull/1313) [`247ef51`](https://github.com/LedgerHQ/device-sdk-ts/commit/247ef51101dc049210d95e6fc193152d6bca6bb5) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add ProvideGatedSigningCommand to send the gating descriptor to the device in TLV mode (CLA=E0, INS=38).

### Patch Changes

- [#1327](https://github.com/LedgerHQ/device-sdk-ts/pull/1327) [`0ffd62d`](https://github.com/LedgerHQ/device-sdk-ts/commit/0ffd62da50e41a6725cde92dd67ff73448a3ecb7) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Fix GetAddress device action return type to use CallTaskInAppDA types instead of SendCommandInAppDA types

- [#1193](https://github.com/LedgerHQ/device-sdk-ts/pull/1193) [`7db6392`](https://github.com/LedgerHQ/device-sdk-ts/commit/7db639274cc57366f2172a7a2b37a3341b7d9654) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Moved ApplicationChecker into SignerUtils

- [#1348](https://github.com/LedgerHQ/device-sdk-ts/pull/1348) [`fe952dd`](https://github.com/LedgerHQ/device-sdk-ts/commit/fe952dd34671c7387a3f0ff95a75588e04179e33) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Trusted name should be provided before EIP712 filter for native sends

- [#1298](https://github.com/LedgerHQ/device-sdk-ts/pull/1298) [`026a706`](https://github.com/LedgerHQ/device-sdk-ts/commit/026a706a6b4b0d001fea365f5b8aa9436a899e91) Thanks [@mbertin-ledger](https://github.com/mbertin-ledger)! - Use chainId only when checkOnDevice is enabled for getAddress

  - getAddress: `chainId` option is ignored when `checkOnDevice` is false; when true, it is sent to the device and used for dynamic network context (e.g. network name and icon).
  - GetAddressCommand: chain ID is included in the APDU only when `checkOnDevice` is true (defaults to 1 when omitted).

- Updated dependencies [[`a2fb7f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/a2fb7f83bc45e6c4c3fdacbd91f67d962960a595), [`f42443c`](https://github.com/LedgerHQ/device-sdk-ts/commit/f42443c2fbbcef0d5a563a8ed3bee29e7579885d), [`0ffd62d`](https://github.com/LedgerHQ/device-sdk-ts/commit/0ffd62da50e41a6725cde92dd67ff73448a3ecb7), [`7db6392`](https://github.com/LedgerHQ/device-sdk-ts/commit/7db639274cc57366f2172a7a2b37a3341b7d9654), [`5f5a61f`](https://github.com/LedgerHQ/device-sdk-ts/commit/5f5a61f06a13540fb013bf748fcc1a25ad16474d), [`09b2291`](https://github.com/LedgerHQ/device-sdk-ts/commit/09b2291bd8883697788606465f0fe41929671b94), [`4dab467`](https://github.com/LedgerHQ/device-sdk-ts/commit/4dab467e3db460c4b47cf5ec38f72e65dcf86b49)]:
  - @ledgerhq/device-management-kit@1.2.0
  - @ledgerhq/context-module@1.15.0
  - @ledgerhq/signer-utils@1.1.3

## 1.11.1

### Patch Changes

- [`5574923`](https://github.com/LedgerHQ/device-sdk-ts/commit/55749232b5da67e5b9528f824b10eeb39e53519e) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Support eip712 clear signing when several descriptors are available

## 1.11.0

### Minor Changes

- [#1255](https://github.com/LedgerHQ/device-sdk-ts/pull/1255) [`4d4a890`](https://github.com/LedgerHQ/device-sdk-ts/commit/4d4a89011c3ec765b1de756fc4894df40e4cfa97) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Remove domain parameter from TransactionOptions and add support for trusted name context in native transfers

### Patch Changes

- [#1287](https://github.com/LedgerHQ/device-sdk-ts/pull/1287) [`0064a75`](https://github.com/LedgerHQ/device-sdk-ts/commit/0064a754831f9d1235555b808e03de7d8b00431b) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Provide dynamic network contexts when building EIP-712 signing context.

- [#1283](https://github.com/LedgerHQ/device-sdk-ts/pull/1283) [`80f7372`](https://github.com/LedgerHQ/device-sdk-ts/commit/80f737276d5e9a3cda58e548f454fa2114384efd) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Improve logger structure in device action logger and unify logger pattern

- [#1114](https://github.com/LedgerHQ/device-sdk-ts/pull/1114) [`974e0f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/974e0f8789d711e3be8966d4b19f3128bf70bb28) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Update InternalApi type in test

- Updated dependencies [[`974e0f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/974e0f8789d711e3be8966d4b19f3128bf70bb28), [`974e0f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/974e0f8789d711e3be8966d4b19f3128bf70bb28), [`8be2767`](https://github.com/LedgerHQ/device-sdk-ts/commit/8be2767b8c46066151a594525f9c29db18313428), [`c97b5c0`](https://github.com/LedgerHQ/device-sdk-ts/commit/c97b5c08f7d096e8c2a1c1ec8140fe47379d6289), [`8e17253`](https://github.com/LedgerHQ/device-sdk-ts/commit/8e17253324ce604ca58e01717b1360243ba8f9aa), [`958dab7`](https://github.com/LedgerHQ/device-sdk-ts/commit/958dab7762604749a8d2faaef4ebae6af1951ddb), [`b63acfa`](https://github.com/LedgerHQ/device-sdk-ts/commit/b63acfad259df50e824b8eab08d305eed1b0f888), [`0031856`](https://github.com/LedgerHQ/device-sdk-ts/commit/0031856a68ad10a461bbefe43d134a897c736ef2), [`80f7372`](https://github.com/LedgerHQ/device-sdk-ts/commit/80f737276d5e9a3cda58e548f454fa2114384efd), [`4d4a890`](https://github.com/LedgerHQ/device-sdk-ts/commit/4d4a89011c3ec765b1de756fc4894df40e4cfa97), [`974e0f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/974e0f8789d711e3be8966d4b19f3128bf70bb28)]:
  - @ledgerhq/device-management-kit@1.1.0
  - @ledgerhq/context-module@1.14.0

## 1.10.0

### Minor Changes

- [#1249](https://github.com/LedgerHQ/device-sdk-ts/pull/1249) [`d15c312`](https://github.com/LedgerHQ/device-sdk-ts/commit/d15c3121e4544116b73b6ed40b01bf84b31a0209) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add logger to signer ETH flows

### Patch Changes

- [#1256](https://github.com/LedgerHQ/device-sdk-ts/pull/1256) [`1b0c772`](https://github.com/LedgerHQ/device-sdk-ts/commit/1b0c772f186359790f35bfcb151eb38b37a3b0fe) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Polish loggers

- Updated dependencies [[`1c5b7e6`](https://github.com/LedgerHQ/device-sdk-ts/commit/1c5b7e65c53aba67d7aa49b03818ecad837e83f2), [`1b0c772`](https://github.com/LedgerHQ/device-sdk-ts/commit/1b0c772f186359790f35bfcb151eb38b37a3b0fe), [`b2c8d80`](https://github.com/LedgerHQ/device-sdk-ts/commit/b2c8d8010d9788715a27d15c54d2cacbf9491b87), [`9b50644`](https://github.com/LedgerHQ/device-sdk-ts/commit/9b506446ed469adb332b73ab847d2dd7406c366c), [`777f003`](https://github.com/LedgerHQ/device-sdk-ts/commit/777f003715cd863b0e4630b132a9e8583276608a)]:
  - @ledgerhq/context-module@1.13.0
  - @ledgerhq/device-management-kit@1.0.1

## 1.9.5

### Patch Changes

- [#1226](https://github.com/LedgerHQ/device-sdk-ts/pull/1226) [`20304ae`](https://github.com/LedgerHQ/device-sdk-ts/commit/20304ae02c28a56c3843bdd3644690294de1d536) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Bump pkgs due to DMK release

- Updated dependencies [[`20304ae`](https://github.com/LedgerHQ/device-sdk-ts/commit/20304ae02c28a56c3843bdd3644690294de1d536)]:
  - @ledgerhq/signer-utils@1.1.2

## 1.9.4

### Patch Changes

- [#1181](https://github.com/LedgerHQ/device-sdk-ts/pull/1181) [`044b764`](https://github.com/LedgerHQ/device-sdk-ts/commit/044b764dba7d0b7e6948a8f2de0c7c5ca7373f72) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Bump patch versions to use ^ instead of \* to avoid duplication in LW and prepare a release

- Updated dependencies [[`044b764`](https://github.com/LedgerHQ/device-sdk-ts/commit/044b764dba7d0b7e6948a8f2de0c7c5ca7373f72), [`b550c02`](https://github.com/LedgerHQ/device-sdk-ts/commit/b550c02bff4ec5cf99d76ee362697bccedc88120)]:
  - @ledgerhq/context-module@1.11.1
  - @ledgerhq/signer-utils@1.1.1
  - @ledgerhq/device-management-kit@0.13.0

## 1.9.3

### Patch Changes

- [#1154](https://github.com/LedgerHQ/device-sdk-ts/pull/1154) [`216cd8b`](https://github.com/LedgerHQ/device-sdk-ts/commit/216cd8b10caafa12688092940b87ac2b61266aba) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Fallback to bling signing if failure occurs at SignTypedData step

- Updated dependencies [[`c79bce9`](https://github.com/LedgerHQ/device-sdk-ts/commit/c79bce92fd0832bbe405e3ef5b452efb6a448a51), [`29d4c1c`](https://github.com/LedgerHQ/device-sdk-ts/commit/29d4c1cafdfe3f365fe90d685bdd3a5bdf87db61), [`eb243bb`](https://github.com/LedgerHQ/device-sdk-ts/commit/eb243bb343ae5f6434c0c33147f9d11b79c8c3ea), [`c723a92`](https://github.com/LedgerHQ/device-sdk-ts/commit/c723a9254ab4f243047602702e762759bc8d03c4)]:
  - @ledgerhq/context-module@1.11.0
  - @ledgerhq/device-management-kit@0.11.2

## 1.9.2

### Patch Changes

- [#1107](https://github.com/LedgerHQ/device-sdk-ts/pull/1107) [`38485bd`](https://github.com/LedgerHQ/device-sdk-ts/commit/38485bd789a0c8f9c4cecdef7fa19e963ad442f9) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add name attribute to all command objects

- Updated dependencies [[`81c0d0c`](https://github.com/LedgerHQ/device-sdk-ts/commit/81c0d0c5efaad26571534f8a04621d51e49e99e4), [`38485bd`](https://github.com/LedgerHQ/device-sdk-ts/commit/38485bd789a0c8f9c4cecdef7fa19e963ad442f9)]:
  - @ledgerhq/device-management-kit@0.11.0
  - @ledgerhq/context-module@1.10.0

## 1.9.1

### Patch Changes

- [#1070](https://github.com/LedgerHQ/device-sdk-ts/pull/1070) [`2b17ba8`](https://github.com/LedgerHQ/device-sdk-ts/commit/2b17ba859b26af3dea824d7a737095f85c4a503d) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Use generic transaction check loader

- Updated dependencies [[`5fdf5c9`](https://github.com/LedgerHQ/device-sdk-ts/commit/5fdf5c9fcb52c249fecf35bea8db2b451ac3e3fa), [`2b17ba8`](https://github.com/LedgerHQ/device-sdk-ts/commit/2b17ba859b26af3dea824d7a737095f85c4a503d), [`ebd44c2`](https://github.com/LedgerHQ/device-sdk-ts/commit/ebd44c2690ec578410f69b148179268eeb34db65)]:
  - @ledgerhq/device-management-kit@0.10.0
  - @ledgerhq/context-module@1.10.0

## 1.9.0

### Minor Changes

- [#1079](https://github.com/LedgerHQ/device-sdk-ts/pull/1079) [`1fe7a10`](https://github.com/LedgerHQ/device-sdk-ts/commit/1fe7a10f2ea93793ad9125c657ec888c04226335) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add verifySafeAddress API entrypoint

### Patch Changes

- [#1074](https://github.com/LedgerHQ/device-sdk-ts/pull/1074) [`024ec7e`](https://github.com/LedgerHQ/device-sdk-ts/commit/024ec7eb37e13cbdb0bc767e50c7dda223f4a206) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Don't fail clear signing if a sub context cannot be provided

- Updated dependencies [[`9aea690`](https://github.com/LedgerHQ/device-sdk-ts/commit/9aea690da8dc1b51fd2827d40bbdbfb4541545bd), [`c8bb7a3`](https://github.com/LedgerHQ/device-sdk-ts/commit/c8bb7a39202206bffcd82190fa9e3074e9663dde), [`1fe7a10`](https://github.com/LedgerHQ/device-sdk-ts/commit/1fe7a10f2ea93793ad9125c657ec888c04226335), [`4feb921`](https://github.com/LedgerHQ/device-sdk-ts/commit/4feb9217d67f6981b3a8e58ab51526d0a961a5b1), [`1fe7a10`](https://github.com/LedgerHQ/device-sdk-ts/commit/1fe7a10f2ea93793ad9125c657ec888c04226335)]:
  - @ledgerhq/device-management-kit@0.9.2
  - @ledgerhq/context-module@1.9.0

## 1.8.0

### Minor Changes

- [#1011](https://github.com/LedgerHQ/device-sdk-ts/pull/1011) [`a995e7f`](https://github.com/LedgerHQ/device-sdk-ts/commit/a995e7fb79bc086593c8ecdb60b0e9792c6f3329) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add support for nested proxy

- [#951](https://github.com/LedgerHQ/device-sdk-ts/pull/951) [`4489468`](https://github.com/LedgerHQ/device-sdk-ts/commit/448946814bbeaf4e150ef7d9e8148e506a6593fb) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add nested transaction clear signing support

- [#1016](https://github.com/LedgerHQ/device-sdk-ts/pull/1016) [`3f276b7`](https://github.com/LedgerHQ/device-sdk-ts/commit/3f276b7a29dad38f533768382c5363466e40f26c) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Add support for calldata in eip712 messages

- [#1032](https://github.com/LedgerHQ/device-sdk-ts/pull/1032) [`bd6ab6e`](https://github.com/LedgerHQ/device-sdk-ts/commit/bd6ab6e984de8fdcf92157257cae54d34028f317) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Improve context module getField interface to be more generic

### Patch Changes

- [#1044](https://github.com/LedgerHQ/device-sdk-ts/pull/1044) [`fc1b077`](https://github.com/LedgerHQ/device-sdk-ts/commit/fc1b07775331a57feb5d0be2057c9e91dacedf8b) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Retrieve certificate for trusted names

- [#1038](https://github.com/LedgerHQ/device-sdk-ts/pull/1038) [`69c7624`](https://github.com/LedgerHQ/device-sdk-ts/commit/69c7624ae5dbe4d64813c212e41c2fcc1ee7a12e) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Filter contexts for nested calls to improve performance

- [#1029](https://github.com/LedgerHQ/device-sdk-ts/pull/1029) [`67ffec0`](https://github.com/LedgerHQ/device-sdk-ts/commit/67ffec04838859c3041071d3c45c7d7616b6f905) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Re-order APDUs for provided nested transactions

- [#1037](https://github.com/LedgerHQ/device-sdk-ts/pull/1037) [`38d944a`](https://github.com/LedgerHQ/device-sdk-ts/commit/38d944a222d1a0215b471b41434c0ad6323f5f5c) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Improve context base building process

- [#1038](https://github.com/LedgerHQ/device-sdk-ts/pull/1038) [`69c7624`](https://github.com/LedgerHQ/device-sdk-ts/commit/69c7624ae5dbe4d64813c212e41c2fcc1ee7a12e) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Fix transaction data being incorrectly passed to nested context builder

- [#1028](https://github.com/LedgerHQ/device-sdk-ts/pull/1028) [`d0e7cf5`](https://github.com/LedgerHQ/device-sdk-ts/commit/d0e7cf52c902add0b86917742b761c71d5844394) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Fallback to blind signing if needed

- Updated dependencies [[`8bead0b`](https://github.com/LedgerHQ/device-sdk-ts/commit/8bead0b3024cd0f6c3bb0f3cb0101eddae15aa38), [`69c7624`](https://github.com/LedgerHQ/device-sdk-ts/commit/69c7624ae5dbe4d64813c212e41c2fcc1ee7a12e), [`bd6ab6e`](https://github.com/LedgerHQ/device-sdk-ts/commit/bd6ab6e984de8fdcf92157257cae54d34028f317), [`38d944a`](https://github.com/LedgerHQ/device-sdk-ts/commit/38d944a222d1a0215b471b41434c0ad6323f5f5c), [`a995e7f`](https://github.com/LedgerHQ/device-sdk-ts/commit/a995e7fb79bc086593c8ecdb60b0e9792c6f3329), [`fc1b077`](https://github.com/LedgerHQ/device-sdk-ts/commit/fc1b07775331a57feb5d0be2057c9e91dacedf8b), [`4489468`](https://github.com/LedgerHQ/device-sdk-ts/commit/448946814bbeaf4e150ef7d9e8148e506a6593fb), [`4489468`](https://github.com/LedgerHQ/device-sdk-ts/commit/448946814bbeaf4e150ef7d9e8148e506a6593fb), [`38d944a`](https://github.com/LedgerHQ/device-sdk-ts/commit/38d944a222d1a0215b471b41434c0ad6323f5f5c), [`0c9bdc7`](https://github.com/LedgerHQ/device-sdk-ts/commit/0c9bdc73b34b3a9743b37d79f41b54cce5740578), [`0d9c02a`](https://github.com/LedgerHQ/device-sdk-ts/commit/0d9c02adf384370e57b540e9bba61b57db91ef39), [`3f276b7`](https://github.com/LedgerHQ/device-sdk-ts/commit/3f276b7a29dad38f533768382c5363466e40f26c), [`bd6ab6e`](https://github.com/LedgerHQ/device-sdk-ts/commit/bd6ab6e984de8fdcf92157257cae54d34028f317)]:
  - @ledgerhq/context-module@1.8.0

## 1.7.0

### Patch Changes

- [#1012](https://github.com/LedgerHQ/device-sdk-ts/pull/1012) [`5b82824`](https://github.com/LedgerHQ/device-sdk-ts/commit/5b82824c683f7f79e118b6dc4cf3ebb3e8341939) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Fix DA type export

- [#908](https://github.com/LedgerHQ/device-sdk-ts/pull/908) [`a3ac864`](https://github.com/LedgerHQ/device-sdk-ts/commit/a3ac864f9262cc4f1a02c4cf3bf63c8cdce06207) Thanks [@tom-tochito](https://github.com/tom-tochito)! - Add dynamic network support

- [#963](https://github.com/LedgerHQ/device-sdk-ts/pull/963) [`2aba89b`](https://github.com/LedgerHQ/device-sdk-ts/commit/2aba89b0ef9d50159162922427f2ddb0d7081e15) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add proxy support

- Updated dependencies [[`be15e40`](https://github.com/LedgerHQ/device-sdk-ts/commit/be15e405f18e57afaabe736bd74dce9a4fe710d2), [`a6a6e31`](https://github.com/LedgerHQ/device-sdk-ts/commit/a6a6e316705cd8754474991a8f0753064ba66bd9), [`4337fdd`](https://github.com/LedgerHQ/device-sdk-ts/commit/4337fdd960531554935daf8c5c4f84d8f4973f7d), [`b1d8e58`](https://github.com/LedgerHQ/device-sdk-ts/commit/b1d8e58de5f513bad5eb8eb8f804fc2cbeeb4c17), [`a3ac864`](https://github.com/LedgerHQ/device-sdk-ts/commit/a3ac864f9262cc4f1a02c4cf3bf63c8cdce06207), [`0cd8a18`](https://github.com/LedgerHQ/device-sdk-ts/commit/0cd8a18fa676a7d8e6ed950fd3a12c43f6532402), [`566b876`](https://github.com/LedgerHQ/device-sdk-ts/commit/566b876f769c72ee870c590408fa85892d86909f), [`2aba89b`](https://github.com/LedgerHQ/device-sdk-ts/commit/2aba89b0ef9d50159162922427f2ddb0d7081e15)]:
  - @ledgerhq/context-module@2.0.0
  - @ledgerhq/device-management-kit@0.9.0
  - @ledgerhq/signer-utils@2.0.0

## 1.6.0

### Minor Changes

- [#935](https://github.com/LedgerHQ/device-sdk-ts/pull/935) [`bf19c32`](https://github.com/LedgerHQ/device-sdk-ts/commit/bf19c32604f47c05fc77f6846e5f6a529c54f220) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Remove hardcoded list of ethereum plugins

- [#879](https://github.com/LedgerHQ/device-sdk-ts/pull/879) [`f4d73bf`](https://github.com/LedgerHQ/device-sdk-ts/commit/f4d73bf3dd94327fa5d8469cd7a981a7595bc0ca) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add Solana SPL support

- [#940](https://github.com/LedgerHQ/device-sdk-ts/pull/940) [`9b6f298`](https://github.com/LedgerHQ/device-sdk-ts/commit/9b6f298c6bb9cfceb8dddca0cf7790a0eb5ce193) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Don't try to clearsign exchange flows

### Patch Changes

- [#910](https://github.com/LedgerHQ/device-sdk-ts/pull/910) [`ce53286`](https://github.com/LedgerHQ/device-sdk-ts/commit/ce53286d2583ffef2384668371af6b566b070a9f) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Small refactoring for the web3checks context handling

- [#924](https://github.com/LedgerHQ/device-sdk-ts/pull/924) [`9d1e827`](https://github.com/LedgerHQ/device-sdk-ts/commit/9d1e827216ac7a504bdeca3d7c110623bb7654b1) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Refactor sign transaction device action

- [#895](https://github.com/LedgerHQ/device-sdk-ts/pull/895) [`3a05031`](https://github.com/LedgerHQ/device-sdk-ts/commit/3a050312f54e9ffe9b4d7aa1ded7584e7d11a454) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add ProvideProxyInfoCommand

- [#943](https://github.com/LedgerHQ/device-sdk-ts/pull/943) [`5c1178c`](https://github.com/LedgerHQ/device-sdk-ts/commit/5c1178cb1e191d1c98bea352879da01e11762612) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Use PreBuild step to parse the transaction

- [#932](https://github.com/LedgerHQ/device-sdk-ts/pull/932) [`98eeab1`](https://github.com/LedgerHQ/device-sdk-ts/commit/98eeab1a3adf0e6f7ed190a340a9e4d431bcbd37) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Return an explicit error for pre EIP 155 transactions instead of "no signature error"

- [#936](https://github.com/LedgerHQ/device-sdk-ts/pull/936) [`4243a79`](https://github.com/LedgerHQ/device-sdk-ts/commit/4243a79c94830b33a86e13f38e240199fdc86906) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Cleaup unused attribute for trasaction subset type

- Updated dependencies [[`a3ba9e5`](https://github.com/LedgerHQ/device-sdk-ts/commit/a3ba9e5b40a437669b32a00bc6150231c04381c3), [`62486e7`](https://github.com/LedgerHQ/device-sdk-ts/commit/62486e7c92998afd0831f19192c8a8dd1bb8d10e), [`23f08d8`](https://github.com/LedgerHQ/device-sdk-ts/commit/23f08d8e4947d34ce839238628590b0431b07b5e), [`090a3ab`](https://github.com/LedgerHQ/device-sdk-ts/commit/090a3ab350f3341b4222971a003738836e635e28), [`efac23f`](https://github.com/LedgerHQ/device-sdk-ts/commit/efac23fc8164d23d27713f30e40e575693d536d4), [`f4d73bf`](https://github.com/LedgerHQ/device-sdk-ts/commit/f4d73bf3dd94327fa5d8469cd7a981a7595bc0ca), [`5c1178c`](https://github.com/LedgerHQ/device-sdk-ts/commit/5c1178cb1e191d1c98bea352879da01e11762612), [`b164403`](https://github.com/LedgerHQ/device-sdk-ts/commit/b16440340617576b0fe4e0db9d8d345a7f37e5cd), [`2a047a8`](https://github.com/LedgerHQ/device-sdk-ts/commit/2a047a8c2eb23a6c3833eeb42e35a43f902f9a8a), [`40bfafc`](https://github.com/LedgerHQ/device-sdk-ts/commit/40bfafcb467723c1364b149e336bc7450d8cf376), [`0df32be`](https://github.com/LedgerHQ/device-sdk-ts/commit/0df32bef22cbfab7bfde2ee5341225b19147543f), [`d090358`](https://github.com/LedgerHQ/device-sdk-ts/commit/d0903582af8a6f0a2df35dcef7b457f3f730a0f4), [`265e902`](https://github.com/LedgerHQ/device-sdk-ts/commit/265e902f22cb647a2dd5ea2e5b789480afd2bd17), [`f1c1949`](https://github.com/LedgerHQ/device-sdk-ts/commit/f1c1949d288cee1369a34978c6e13b1be99e8712), [`ccbf2ef`](https://github.com/LedgerHQ/device-sdk-ts/commit/ccbf2ef37d5d8831711f5e995d25d4697cf250ab)]:
  - @ledgerhq/context-module@2.0.0
  - @ledgerhq/device-management-kit@0.8.0
  - @ledgerhq/signer-utils@2.0.0

## 1.5.0

### Minor Changes

- [#835](https://github.com/LedgerHQ/device-sdk-ts/pull/835) [`a41b9d1`](https://github.com/LedgerHQ/device-sdk-ts/commit/a41b9d1f7f357f55bc21e2951f9d7ef2adb13535) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Add new API for EIP7702 in signer kit ETH

### Patch Changes

- [#854](https://github.com/LedgerHQ/device-sdk-ts/pull/854) [`ca84a7e`](https://github.com/LedgerHQ/device-sdk-ts/commit/ca84a7ee07eb3d709058ca92fae60b352b1aa981) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - GetChallenge is not supported on Nano S

## 1.4.0

### Minor Changes

- [#807](https://github.com/LedgerHQ/device-sdk-ts/pull/807) [`8e0d9ba`](https://github.com/LedgerHQ/device-sdk-ts/commit/8e0d9ba3b18c101edbe40b00f8f011812dc081d4) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add origin token for default context module instance

### Patch Changes

- [#828](https://github.com/LedgerHQ/device-sdk-ts/pull/828) [`443ed59`](https://github.com/LedgerHQ/device-sdk-ts/commit/443ed59cd416ba103d6abe7dd14d9cb6e5708161) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Allow to skip opening the application

- [#829](https://github.com/LedgerHQ/device-sdk-ts/pull/829) [`3ecc835`](https://github.com/LedgerHQ/device-sdk-ts/commit/3ecc835bff0faa61a036467244cca9d4f9ad6ca9) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Avoid SignTypedData flows failure due to ethers parser limitations

- [#825](https://github.com/LedgerHQ/device-sdk-ts/pull/825) [`d7b6aef`](https://github.com/LedgerHQ/device-sdk-ts/commit/d7b6aefde4f42a914c07756955c7bf755d7dab85) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add transaction checks opt-in result in Sign DA

- [#789](https://github.com/LedgerHQ/device-sdk-ts/pull/789) [`e305bfa`](https://github.com/LedgerHQ/device-sdk-ts/commit/e305bfa63ec1b1581462c87ba185f0b1fb8d444e) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Enable transaction checks on fallback for blind signing

- [#778](https://github.com/LedgerHQ/device-sdk-ts/pull/778) [`115a753`](https://github.com/LedgerHQ/device-sdk-ts/commit/115a7531f12816618dfdcc5b863abd2c31fcc01a) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - SignerEth should be compatible with Exchange app flows

- [#830](https://github.com/LedgerHQ/device-sdk-ts/pull/830) [`5e7166d`](https://github.com/LedgerHQ/device-sdk-ts/commit/5e7166dcb72f8f8e451bd649dedec104501e347e) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Add EIP712 default domain types if missing from typed message

- [#826](https://github.com/LedgerHQ/device-sdk-ts/pull/826) [`0bd2e28`](https://github.com/LedgerHQ/device-sdk-ts/commit/0bd2e2816cf37e470f57e0c30024cdc5c21e6dfe) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Don't verify certificate if generic parser is not supported

- Updated dependencies [[`f0fea54`](https://github.com/LedgerHQ/device-sdk-ts/commit/f0fea54800fd17ed9fb4bd8c24703a6f543ea669), [`34f8afb`](https://github.com/LedgerHQ/device-sdk-ts/commit/34f8afb5060dafde21dc42d9bc86d4571543ea77), [`b1f9e00`](https://github.com/LedgerHQ/device-sdk-ts/commit/b1f9e00de477c5a390da6211ac15647bcbbcde4f), [`7b6c72d`](https://github.com/LedgerHQ/device-sdk-ts/commit/7b6c72df76ee2cf4dd90057c5270834f4aa177b6), [`44bb707`](https://github.com/LedgerHQ/device-sdk-ts/commit/44bb70728a15512ce08b3ec237c99ace74e0b0c4), [`ccfc20f`](https://github.com/LedgerHQ/device-sdk-ts/commit/ccfc20f8f8d831b1ad9f756c682775f0f7da7130), [`8e0d9ba`](https://github.com/LedgerHQ/device-sdk-ts/commit/8e0d9ba3b18c101edbe40b00f8f011812dc081d4), [`8a9cde5`](https://github.com/LedgerHQ/device-sdk-ts/commit/8a9cde5304edcda0ca1e06452d743f642affb54c), [`c7dc5c6`](https://github.com/LedgerHQ/device-sdk-ts/commit/c7dc5c63cfdd8f2bc429a694c8664de746a5fc30), [`4d969db`](https://github.com/LedgerHQ/device-sdk-ts/commit/4d969dbef608cc131bdbf4e06edd381f5c3dd591), [`212ce15`](https://github.com/LedgerHQ/device-sdk-ts/commit/212ce15c4d996576d32a302d843e821396a8ff2c), [`5927cce`](https://github.com/LedgerHQ/device-sdk-ts/commit/5927ccedb34f930103d6d46651abe28c3eeb35c3), [`d268b91`](https://github.com/LedgerHQ/device-sdk-ts/commit/d268b91ab063b58ab6c9497c14e05197f24a045f), [`c3c1f6b`](https://github.com/LedgerHQ/device-sdk-ts/commit/c3c1f6b0f264cd48ea0259a7b6e79c4a6597a87d)]:
  - @ledgerhq/device-management-kit@0.7.0
  - @ledgerhq/context-module@1.4.0
  - @ledgerhq/signer-utils@1.0.5

## 1.3.3

### Patch Changes

- [#768](https://github.com/LedgerHQ/device-sdk-ts/pull/768) [`c8dd446`](https://github.com/LedgerHQ/device-sdk-ts/commit/c8dd44678ef27402f136d7ca8796b05ebcc2a330) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Fix version compatibility checker for plugins

## 1.3.2

### Patch Changes

- [#742](https://github.com/LedgerHQ/device-sdk-ts/pull/742) [`6d41e91`](https://github.com/LedgerHQ/device-sdk-ts/commit/6d41e91035e5454b058075bcb8dcfa1962913a50) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add current step for signTx and signTD in intermediateValue

- [#750](https://github.com/LedgerHQ/device-sdk-ts/pull/750) [`8578af9`](https://github.com/LedgerHQ/device-sdk-ts/commit/8578af98842d2fd01a76e0ab7e6fe302be11ef25) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Add trusted names support for eip712 clear signing

- Updated dependencies [[`e3d6744`](https://github.com/LedgerHQ/device-sdk-ts/commit/e3d6744336d45840a9715e48c319cdf4ce77bb4f), [`da9d303`](https://github.com/LedgerHQ/device-sdk-ts/commit/da9d303e53790159e6d22f3f366f71314eef5752), [`d93a602`](https://github.com/LedgerHQ/device-sdk-ts/commit/d93a602d1ee161d6d8da4e0e40690a4273a813e0), [`29242d5`](https://github.com/LedgerHQ/device-sdk-ts/commit/29242d51c79d9043c3a6160d897b4938f044b7c4), [`42d675f`](https://github.com/LedgerHQ/device-sdk-ts/commit/42d675f9f9be9a83c1f9b682a5bd182711feaae5)]:
  - @ledgerhq/device-management-kit@0.7.0
  - @ledgerhq/context-module@1.4.0

## 1.3.1

### Patch Changes

- [#736](https://github.com/LedgerHQ/device-sdk-ts/pull/736) [`3a1cac0`](https://github.com/LedgerHQ/device-sdk-ts/commit/3a1cac08353d6806027bc297ec008e4449631692) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Add a user interaction for web3checks opt-in in device actions

- Updated dependencies [[`ce144ac`](https://github.com/LedgerHQ/device-sdk-ts/commit/ce144ac42f307d3d6d65813cd27326da8fc5b7fe)]:
  - @ledgerhq/device-management-kit@0.6.4
  - @ledgerhq/context-module@1.3.0

## 2.0.0

### Minor Changes

- [#656](https://github.com/LedgerHQ/device-sdk-ts/pull/656) [`f50c98d`](https://github.com/LedgerHQ/device-sdk-ts/commit/f50c98d9e66fa0492c095c2da455bd6180e75fbb) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add web3checks support

### Patch Changes

- [#700](https://github.com/LedgerHQ/device-sdk-ts/pull/700) [`61b17b3`](https://github.com/LedgerHQ/device-sdk-ts/commit/61b17b3df1946b0f3f9370d7bacc243fdfd7880c) Thanks [@valpinkman](https://github.com/valpinkman)! - Update internalApi interface

- Updated dependencies [[`06084eb`](https://github.com/LedgerHQ/device-sdk-ts/commit/06084ebebda43b039ad591607634474bc345a09c), [`7bbba9f`](https://github.com/LedgerHQ/device-sdk-ts/commit/7bbba9fe7112e351654765e67dbfc4d082711b0c), [`6b821aa`](https://github.com/LedgerHQ/device-sdk-ts/commit/6b821aa84936472fd74c32dd226323db005f39aa), [`0f02334`](https://github.com/LedgerHQ/device-sdk-ts/commit/0f02334cf402f140bfe4166def7ff1a97774a636), [`814d452`](https://github.com/LedgerHQ/device-sdk-ts/commit/814d452170395337554d27ba9aaa84f96f9bee6f), [`61b17b3`](https://github.com/LedgerHQ/device-sdk-ts/commit/61b17b3df1946b0f3f9370d7bacc243fdfd7880c)]:
  - @ledgerhq/device-management-kit@0.6.2
  - @ledgerhq/context-module@1.3.0
  - @ledgerhq/signer-utils@1.3.0

## 1.2.0

### Minor Changes

- [#645](https://github.com/LedgerHQ/device-sdk-ts/pull/645) [`57ec9e4`](https://github.com/LedgerHQ/device-sdk-ts/commit/57ec9e4fc75add88a9330128db07cdb486f10b0a) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Support prod signature and pki certificates for generic parser CS context

- [#623](https://github.com/LedgerHQ/device-sdk-ts/pull/623) [`5c5c92b`](https://github.com/LedgerHQ/device-sdk-ts/commit/5c5c92b469dca1b3ef478a8fb3a2d94951c88035) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Improve error handling

- [#591](https://github.com/LedgerHQ/device-sdk-ts/pull/591) [`79f8ff4`](https://github.com/LedgerHQ/device-sdk-ts/commit/79f8ff4d3e3689c256833cd2eefa3ebf9db52b90) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Breaking change: remove ethers from api dependency and use only raw tx for signTransaction

- [#622](https://github.com/LedgerHQ/device-sdk-ts/pull/622) [`6ab16b3`](https://github.com/LedgerHQ/device-sdk-ts/commit/6ab16b3ced261500c4e6486dc305de2ae73753ec) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Allow to slice static leafs

### Patch Changes

- [#546](https://github.com/LedgerHQ/device-sdk-ts/pull/546) [`8eb2622`](https://github.com/LedgerHQ/device-sdk-ts/commit/8eb26229ad3b12b6b42e154b61dcb199bd36caa4) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add generic parser enums support

- [#599](https://github.com/LedgerHQ/device-sdk-ts/pull/599) [`7149c61`](https://github.com/LedgerHQ/device-sdk-ts/commit/7149c617af2fd05983a2fc0322c3ce5494d5d9f3) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Polish readme

- [#573](https://github.com/LedgerHQ/device-sdk-ts/pull/573) [`fb54a15`](https://github.com/LedgerHQ/device-sdk-ts/commit/fb54a15f64fda2b4f6812cd2ec820728dbcef1c4) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add eip7730 constant support

- [#613](https://github.com/LedgerHQ/device-sdk-ts/pull/613) [`9a1b180`](https://github.com/LedgerHQ/device-sdk-ts/commit/9a1b180885732692e944762fe68c9407b1303c84) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add user interaction for sign typed object device action that was removed before

- [#609](https://github.com/LedgerHQ/device-sdk-ts/pull/609) [`5aaf664`](https://github.com/LedgerHQ/device-sdk-ts/commit/5aaf664c9edfcca5ddb0cb9bdc97eed1e3b89cca) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Use clear signing with Nano S

- [#645](https://github.com/LedgerHQ/device-sdk-ts/pull/645) [`4d2261d`](https://github.com/LedgerHQ/device-sdk-ts/commit/4d2261d3b9186334866d7acc66bb4d80493bbdda) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Fix generic parser support for plugins

- [#566](https://github.com/LedgerHQ/device-sdk-ts/pull/566) [`2bcb40d`](https://github.com/LedgerHQ/device-sdk-ts/commit/2bcb40d4a252b956908c78ecae283ed5b39a6ae2) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Fallback to blind sign if provide in error

- [#649](https://github.com/LedgerHQ/device-sdk-ts/pull/649) [`1364525`](https://github.com/LedgerHQ/device-sdk-ts/commit/1364525e1092b69700e83819d00df1222dc32dc1) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Factorize device actions calling a task in an app

- [#604](https://github.com/LedgerHQ/device-sdk-ts/pull/604) [`adb430e`](https://github.com/LedgerHQ/device-sdk-ts/commit/adb430e541f4bd9ab99a7deb3a1232c0436680e6) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Fallback to blind signing if commands are not supported

- [#621](https://github.com/LedgerHQ/device-sdk-ts/pull/621) [`8799e83`](https://github.com/LedgerHQ/device-sdk-ts/commit/8799e83c92baeb5ccba53546a3d59867d3d6185c) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Don't open Ethereum app if a plugin is already active

- [#663](https://github.com/LedgerHQ/device-sdk-ts/pull/663) [`5c4a2d6`](https://github.com/LedgerHQ/device-sdk-ts/commit/5c4a2d624a4196f62051514ec211dca4c618023e) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Add sendApdu in internal API interface

- [#679](https://github.com/LedgerHQ/device-sdk-ts/pull/679) [`2766934`](https://github.com/LedgerHQ/device-sdk-ts/commit/276693468f79160cb8212071c1bc6cbc48a12517) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Don't fallback on blind signing if signature was explicitly rejected

- [#591](https://github.com/LedgerHQ/device-sdk-ts/pull/591) [`79f8ff4`](https://github.com/LedgerHQ/device-sdk-ts/commit/79f8ff4d3e3689c256833cd2eefa3ebf9db52b90) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Update signTransaction transaction parameter with new api

- Updated dependencies [[`8eb2622`](https://github.com/LedgerHQ/device-sdk-ts/commit/8eb26229ad3b12b6b42e154b61dcb199bd36caa4), [`62d0721`](https://github.com/LedgerHQ/device-sdk-ts/commit/62d0721256db88faa6d7155a3e2445d7c80219fa), [`90e20e7`](https://github.com/LedgerHQ/device-sdk-ts/commit/90e20e74422b1c178cf82c459ad32e2bff6221da), [`5c4a2d6`](https://github.com/LedgerHQ/device-sdk-ts/commit/5c4a2d624a4196f62051514ec211dca4c618023e), [`3c202be`](https://github.com/LedgerHQ/device-sdk-ts/commit/3c202be9cbd5e85eefbe4298d0f66adc8d239f8f), [`060fe45`](https://github.com/LedgerHQ/device-sdk-ts/commit/060fe45e60fd58b792f3cc1c9c4313415ef729ee), [`fb54a15`](https://github.com/LedgerHQ/device-sdk-ts/commit/fb54a15f64fda2b4f6812cd2ec820728dbcef1c4), [`f53bd4a`](https://github.com/LedgerHQ/device-sdk-ts/commit/f53bd4a2ce7deff3117965957c33bc0ee0789e98), [`5aaf664`](https://github.com/LedgerHQ/device-sdk-ts/commit/5aaf664c9edfcca5ddb0cb9bdc97eed1e3b89cca), [`e695ae3`](https://github.com/LedgerHQ/device-sdk-ts/commit/e695ae3bffca7c3cde5499582aa0aa370d201314), [`2f952cc`](https://github.com/LedgerHQ/device-sdk-ts/commit/2f952cc68ab37b49a04d1219f90b0e60d4fd0726), [`70b7d2c`](https://github.com/LedgerHQ/device-sdk-ts/commit/70b7d2c6fe4ebfcf72b52d050db9f3f113deaef3), [`1364525`](https://github.com/LedgerHQ/device-sdk-ts/commit/1364525e1092b69700e83819d00df1222dc32dc1), [`f53bd4a`](https://github.com/LedgerHQ/device-sdk-ts/commit/f53bd4a2ce7deff3117965957c33bc0ee0789e98)]:
  - @ledgerhq/context-module@1.2.0
  - @ledgerhq/device-management-kit@0.6.1

## 1.1.0

### Minor Changes

- [#485](https://github.com/LedgerHQ/device-sdk-ts/pull/485) [`62acf6c`](https://github.com/LedgerHQ/device-sdk-ts/commit/62acf6c6e524de8ee77c48b07785f7fa06c041d4) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Implement parser of binary paths for transactions

- [#518](https://github.com/LedgerHQ/device-sdk-ts/pull/518) [`773e620`](https://github.com/LedgerHQ/device-sdk-ts/commit/773e6204e710ca03d8ac5cc08b773826502c6392) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Update SignTransaction device action with generic-parser support

### Patch Changes

- [#423](https://github.com/LedgerHQ/device-sdk-ts/pull/423) [`91a9022`](https://github.com/LedgerHQ/device-sdk-ts/commit/91a9022f3407908411c5784453bb35fa9ef1527e) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add ProvideTransactionGenericContext Task

- [#506](https://github.com/LedgerHQ/device-sdk-ts/pull/506) [`5085f6d`](https://github.com/LedgerHQ/device-sdk-ts/commit/5085f6dd397b5800849e34f593e71fd9c61c0e40) Thanks [@valpinkman](https://github.com/valpinkman)! - Update license to Apache-2.0

- [#506](https://github.com/LedgerHQ/device-sdk-ts/pull/506) [`5085f6d`](https://github.com/LedgerHQ/device-sdk-ts/commit/5085f6dd397b5800849e34f593e71fd9c61c0e40) Thanks [@valpinkman](https://github.com/valpinkman)! - Rename keyring to signer

- [#506](https://github.com/LedgerHQ/device-sdk-ts/pull/506) [`5085f6d`](https://github.com/LedgerHQ/device-sdk-ts/commit/5085f6dd397b5800849e34f593e71fd9c61c0e40) Thanks [@valpinkman](https://github.com/valpinkman)! - Use esbuild to build libraries

- [#531](https://github.com/LedgerHQ/device-sdk-ts/pull/531) [`ebd01e8`](https://github.com/LedgerHQ/device-sdk-ts/commit/ebd01e87731c8483d8ab934d8b591158644d25cf) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Return an error if StartTransaction cmd does not contain a signature

- [#418](https://github.com/LedgerHQ/device-sdk-ts/pull/418) [`269f102`](https://github.com/LedgerHQ/device-sdk-ts/commit/269f102b43aca408ccecae2a135974e6dc6835df) Thanks [@valpinkman](https://github.com/valpinkman)! - Adapt SignTransactionCommand and add StoreTransaction to prepare for the new version of Ethereum app (1.13)

- [#531](https://github.com/LedgerHQ/device-sdk-ts/pull/531) [`ebd01e8`](https://github.com/LedgerHQ/device-sdk-ts/commit/ebd01e87731c8483d8ab934d8b591158644d25cf) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Update error message for invalid chaincode

- [#415](https://github.com/LedgerHQ/device-sdk-ts/pull/415) [`fbac50a`](https://github.com/LedgerHQ/device-sdk-ts/commit/fbac50a8448e89fa4196cbec78f967616e371874) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Add support for EIP712 filters with missing token

- [#450](https://github.com/LedgerHQ/device-sdk-ts/pull/450) [`a747e4b`](https://github.com/LedgerHQ/device-sdk-ts/commit/a747e4b282f9d2a8f3f96a2fb22b5aefdf58b8ac) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Fix clear signing of EIP712 messages with an empty array

- [#476](https://github.com/LedgerHQ/device-sdk-ts/pull/476) [`0dcccfc`](https://github.com/LedgerHQ/device-sdk-ts/commit/0dcccfcb7bdace8d34e5dcdd0d6be82c87e6b3db) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Allow signing a message as a byte array

- [#506](https://github.com/LedgerHQ/device-sdk-ts/pull/506) [`5085f6d`](https://github.com/LedgerHQ/device-sdk-ts/commit/5085f6dd397b5800849e34f593e71fd9c61c0e40) Thanks [@valpinkman](https://github.com/valpinkman)! - Rename SDK to DMK

- [#411](https://github.com/LedgerHQ/device-sdk-ts/pull/411) [`d07a4f5`](https://github.com/LedgerHQ/device-sdk-ts/commit/d07a4f573bc30982750c861e5793a07d652db599) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Add support for V1 clear signing contexts

- [#457](https://github.com/LedgerHQ/device-sdk-ts/pull/457) [`baa0206`](https://github.com/LedgerHQ/device-sdk-ts/commit/baa0206e525cc812436fb934cb79f49cc38eac11) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Reconstruct V full value for legacy transactions

- [#539](https://github.com/LedgerHQ/device-sdk-ts/pull/539) [`b13a95a`](https://github.com/LedgerHQ/device-sdk-ts/commit/b13a95a95ceca9a251d2c27360b61a5d2dd559d4) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Improve provide generic context structure and tests

- [#412](https://github.com/LedgerHQ/device-sdk-ts/pull/412) [`715ea1c`](https://github.com/LedgerHQ/device-sdk-ts/commit/715ea1c8db3641ed901e83305e11f7af463875f9) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add ProvideTransactionInformation command

- [#508](https://github.com/LedgerHQ/device-sdk-ts/pull/508) [`1fda407`](https://github.com/LedgerHQ/device-sdk-ts/commit/1fda407103792d265fe836deda99568335fdabd2) Thanks [@jdabbech-ledger](https://github.com/jdabbech-ledger)! - Improve transaction v6 typeguard

- [#413](https://github.com/LedgerHQ/device-sdk-ts/pull/413) [`766d3fa`](https://github.com/LedgerHQ/device-sdk-ts/commit/766d3fa5645e86889d82e4dfff2ba838b30da683) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add ProvideTransactionFieldDescription command

- [#470](https://github.com/LedgerHQ/device-sdk-ts/pull/470) [`71c3eca`](https://github.com/LedgerHQ/device-sdk-ts/commit/71c3eca21e3243989cd981d67df2393a683ee147) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Prevent chunking legacy transactions just before the EIP-155 marker

- [#506](https://github.com/LedgerHQ/device-sdk-ts/pull/506) [`5085f6d`](https://github.com/LedgerHQ/device-sdk-ts/commit/5085f6dd397b5800849e34f593e71fd9c61c0e40) Thanks [@valpinkman](https://github.com/valpinkman)! - Use type keyword when importing type

- [#434](https://github.com/LedgerHQ/device-sdk-ts/pull/434) [`afbce1b`](https://github.com/LedgerHQ/device-sdk-ts/commit/afbce1b9e4b5d3347e7452bfe25828753e1bad43) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Remove legacy parameter for internal sign transacion command

- [#384](https://github.com/LedgerHQ/device-sdk-ts/pull/384) [`2082f88`](https://github.com/LedgerHQ/device-sdk-ts/commit/2082f884b431cab9ca3e698d83ee08f1de6c5aa7) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Early return when EIP712 Domain fails to be sent

- [#414](https://github.com/LedgerHQ/device-sdk-ts/pull/414) [`120b56a`](https://github.com/LedgerHQ/device-sdk-ts/commit/120b56a6f0a464eb92f3aec99e91ad0ecf26f248) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add ProvideEnum command

- Updated dependencies [[`5085f6d`](https://github.com/LedgerHQ/device-sdk-ts/commit/5085f6dd397b5800849e34f593e71fd9c61c0e40), [`5085f6d`](https://github.com/LedgerHQ/device-sdk-ts/commit/5085f6dd397b5800849e34f593e71fd9c61c0e40), [`07c575d`](https://github.com/LedgerHQ/device-sdk-ts/commit/07c575d44361c53d4d6c0e73a1eb61a43d2ed8d4), [`5085f6d`](https://github.com/LedgerHQ/device-sdk-ts/commit/5085f6dd397b5800849e34f593e71fd9c61c0e40), [`fa9c3d6`](https://github.com/LedgerHQ/device-sdk-ts/commit/fa9c3d61735f7c2aaf2d00a878eeba7ece16078a), [`3b69436`](https://github.com/LedgerHQ/device-sdk-ts/commit/3b6943633e8b076a998db39ed92b753a6e5d3309), [`637fe6c`](https://github.com/LedgerHQ/device-sdk-ts/commit/637fe6c3e8cee434925f4347a602648abd6aee69), [`5085f6d`](https://github.com/LedgerHQ/device-sdk-ts/commit/5085f6dd397b5800849e34f593e71fd9c61c0e40)]:
  - @ledgerhq/context-module@1.1.0

## 1.0.0

### Minor Changes

- [#333](https://github.com/LedgerHQ/device-sdk-ts/pull/333) [`cc34343`](https://github.com/LedgerHQ/device-sdk-ts/commit/cc34343eb8ed98328aae7e9006bb665f0c5507ad) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Make device-signer-kit-ethereum public

- [#228](https://github.com/LedgerHQ/device-sdk-ts/pull/228) [`25a7e5c`](https://github.com/LedgerHQ/device-sdk-ts/commit/25a7e5c60622858ecc6941eb12d68288ebf68e37) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Implement SignTransactionUseCase

- [#172](https://github.com/LedgerHQ/device-sdk-ts/pull/172) [`8cba13a`](https://github.com/LedgerHQ/device-sdk-ts/commit/8cba13a3fb720ecd15b2464c45be30fc9851bd0a) Thanks [@jdabbech-ledger](https://github.com/jdabbech-ledger)! - Use of CommandResult return type in commands

### Patch Changes

- [#147](https://github.com/LedgerHQ/device-sdk-ts/pull/147) [`fd022bc`](https://github.com/LedgerHQ/device-sdk-ts/commit/fd022bc4a3c6b84fcfedadb0b618ab0f3f1bf43c) Thanks [@aussedatlo](https://github.com/aussedatlo)! - add GetAddressCommand implementation

- [#185](https://github.com/LedgerHQ/device-sdk-ts/pull/185) [`a31c298`](https://github.com/LedgerHQ/device-sdk-ts/commit/a31c29851efd6b4eca4503a17b04857788f003b9) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Implement SetPluginCommand

- [#191](https://github.com/LedgerHQ/device-sdk-ts/pull/191) [`25cd8f2`](https://github.com/LedgerHQ/device-sdk-ts/commit/25cd8f2bd647e5d69783e17178a958eedd1d3836) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Implement SendEIP712FilteringCommand

- [#189](https://github.com/LedgerHQ/device-sdk-ts/pull/189) [`7a7113e`](https://github.com/LedgerHQ/device-sdk-ts/commit/7a7113e64707364d3873281cb97f74de06c7a2ae) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Implement SignEIP712Command

- [#171](https://github.com/LedgerHQ/device-sdk-ts/pull/171) [`77a4938`](https://github.com/LedgerHQ/device-sdk-ts/commit/77a4938d34df103e41e8efa203ac4fc793d9d420) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Implement ProvideTokenInformationCommand

- [#231](https://github.com/LedgerHQ/device-sdk-ts/pull/231) [`74ea2fc`](https://github.com/LedgerHQ/device-sdk-ts/commit/74ea2fc64e51e5206d1ef5b86ee27cfc6a12edc1) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Add README for device-signer-kit-ethereum module

- [#160](https://github.com/LedgerHQ/device-sdk-ts/pull/160) [`463132c`](https://github.com/LedgerHQ/device-sdk-ts/commit/463132c253fa7b55f6d7dd5bf3d2ed0e78866bd0) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add transaction serialized to transaction mapper result

- [#183](https://github.com/LedgerHQ/device-sdk-ts/pull/183) [`5c68f48`](https://github.com/LedgerHQ/device-sdk-ts/commit/5c68f48c25edde30416598bb2152ba5077820724) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Implement ProvideNFTInformationCommand

- [#150](https://github.com/LedgerHQ/device-sdk-ts/pull/150) [`69e1ad1`](https://github.com/LedgerHQ/device-sdk-ts/commit/69e1ad154eaedc15135765d3095ad9979bf8baf0) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Implement GetChallengeCommand

- [#209](https://github.com/LedgerHQ/device-sdk-ts/pull/209) [`c5b5cc1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c5b5cc11d0b0dfec4e1e76ecd98d4ad09a6c9d89) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Implement sign message

- [#216](https://github.com/LedgerHQ/device-sdk-ts/pull/216) [`16b84b0`](https://github.com/LedgerHQ/device-sdk-ts/commit/16b84b04413ad9602f1dad6b8229d8d0afec185b) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Implement ProvideTransactionContextTask

- [#195](https://github.com/LedgerHQ/device-sdk-ts/pull/195) [`b5d81da`](https://github.com/LedgerHQ/device-sdk-ts/commit/b5d81da73ff4c5ee9fdce231f218dcfd40e28083) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Implement SendEIP712StructImplemCommand

- [#215](https://github.com/LedgerHQ/device-sdk-ts/pull/215) [`43eb989`](https://github.com/LedgerHQ/device-sdk-ts/commit/43eb989569e14c9f61356099545204a71c2032a8) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add BuildTransactionContextTask

- [#197](https://github.com/LedgerHQ/device-sdk-ts/pull/197) [`fd25324`](https://github.com/LedgerHQ/device-sdk-ts/commit/fd253248a05504d4f2a3b7310bd62132c12d05f7) Thanks [@jdabbech-ledger](https://github.com/jdabbech-ledger)! - Add Set External Plugin command

- [`5e224ba`](https://github.com/LedgerHQ/device-sdk-ts/commit/5e224ba475f7fefa8df14d0aad325bc9f9636f57) Thanks [@valpinkman](https://github.com/valpinkman)! - Rename packages

- [#174](https://github.com/LedgerHQ/device-sdk-ts/pull/174) [`899d151`](https://github.com/LedgerHQ/device-sdk-ts/commit/899d15152c2cf67b19cb6ca83dc1fbbd0e79ae27) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Implement ProvideDomainNameCommand

- [#148](https://github.com/LedgerHQ/device-sdk-ts/pull/148) [`dc23eba`](https://github.com/LedgerHQ/device-sdk-ts/commit/dc23eba464db8e7a19e60fe2f9ffb6254f8b2886) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Implement TransactionMapperService

- [#203](https://github.com/LedgerHQ/device-sdk-ts/pull/203) [`efe5167`](https://github.com/LedgerHQ/device-sdk-ts/commit/efe51677c3adcd858c497c2ae48061c9cb2ec460) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Bump ethers to v6.13.2

- [#227](https://github.com/LedgerHQ/device-sdk-ts/pull/227) [`c148662`](https://github.com/LedgerHQ/device-sdk-ts/commit/c14866288678a334cfc9fdeb271ef4e0b3c03061) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Implement SignTransactionDeviceAction

- [#176](https://github.com/LedgerHQ/device-sdk-ts/pull/176) [`2a44494`](https://github.com/LedgerHQ/device-sdk-ts/commit/2a4449444d7fecc874f393b2bfc2942fa6cd7c15) Thanks [@jdabbech-ledger](https://github.com/jdabbech-ledger)! - Add SignPersonalMessage command

- [#186](https://github.com/LedgerHQ/device-sdk-ts/pull/186) [`5018129`](https://github.com/LedgerHQ/device-sdk-ts/commit/501812904cbb7eb519651b4c8dbb613198e1e89c) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - DSDK-420 Implement the EIP712 TypedData parser service

- [#187](https://github.com/LedgerHQ/device-sdk-ts/pull/187) [`48a348a`](https://github.com/LedgerHQ/device-sdk-ts/commit/48a348ae1a275722303f2fc9380863fff25d375f) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Implement SendEIP712StructDefinitionCommand

- [#210](https://github.com/LedgerHQ/device-sdk-ts/pull/210) [`64341a7`](https://github.com/LedgerHQ/device-sdk-ts/commit/64341a7630f6e691fecb3db3c608dc5cd7983f36) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add SendSignTransactionTask and simplify SendTransactionCommand

- [#156](https://github.com/LedgerHQ/device-sdk-ts/pull/156) [`a25f529`](https://github.com/LedgerHQ/device-sdk-ts/commit/a25f529ed08206d38d00026a3589bbbaa21075bc) Thanks [@ofreyssinet-ledger](https://github.com/ofreyssinet-ledger)! - Implementation of getAddress using SendCommandInAppDeviceAction and the GetAddress command

- [#159](https://github.com/LedgerHQ/device-sdk-ts/pull/159) [`861f9c5`](https://github.com/LedgerHQ/device-sdk-ts/commit/861f9c56b7b10034df156e369400dfd614b545f1) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Implement SignTransactionCommand

- [#159](https://github.com/LedgerHQ/device-sdk-ts/pull/159) [`861f9c5`](https://github.com/LedgerHQ/device-sdk-ts/commit/861f9c56b7b10034df156e369400dfd614b545f1) Thanks [@aussedatlo](https://github.com/aussedatlo)! - add HexaString to handle `0x${string}` type

- Updated dependencies [[`e8ddd2f`](https://github.com/LedgerHQ/device-sdk-ts/commit/e8ddd2f59e993e8a1ecd3798ee4b5a9208bf3a06), [`d89e529`](https://github.com/LedgerHQ/device-sdk-ts/commit/d89e529ea0e6948ffe182457cf37ce36fca08f10), [`1f00159`](https://github.com/LedgerHQ/device-sdk-ts/commit/1f0015938e74f6823728cdc8569fe8997c0a7a2c), [`899d151`](https://github.com/LedgerHQ/device-sdk-ts/commit/899d15152c2cf67b19cb6ca83dc1fbbd0e79ae27), [`b9b1d1a`](https://github.com/LedgerHQ/device-sdk-ts/commit/b9b1d1a7a426426d62ca16162e195fc83823e922), [`ec65c15`](https://github.com/LedgerHQ/device-sdk-ts/commit/ec65c15f37fde4bd7982512d65ca2e174c2370ba), [`af2f0e6`](https://github.com/LedgerHQ/device-sdk-ts/commit/af2f0e61f370fd4728ebec2daa60599997859f05), [`ea615d7`](https://github.com/LedgerHQ/device-sdk-ts/commit/ea615d7e75667cab30a3107bf9032edae48867fa), [`41892b3`](https://github.com/LedgerHQ/device-sdk-ts/commit/41892b3dbd27c71b091d4c8203286702a81f380b), [`c6822ba`](https://github.com/LedgerHQ/device-sdk-ts/commit/c6822ba275946200333a8e64f240bf52c62e649c), [`0ef0626`](https://github.com/LedgerHQ/device-sdk-ts/commit/0ef06260b4cf87c3cb41fe2819e8efd849b2f336), [`f708627`](https://github.com/LedgerHQ/device-sdk-ts/commit/f708627965617b40951016448b8f90d71c19a2f8), [`efe5167`](https://github.com/LedgerHQ/device-sdk-ts/commit/efe51677c3adcd858c497c2ae48061c9cb2ec460), [`5e224ba`](https://github.com/LedgerHQ/device-sdk-ts/commit/5e224ba475f7fefa8df14d0aad325bc9f9636f57), [`d9e0164`](https://github.com/LedgerHQ/device-sdk-ts/commit/d9e0164d69bede69269d0989c24a8631b9a0875d), [`3b59289`](https://github.com/LedgerHQ/device-sdk-ts/commit/3b592899168ecedfa3698041b77e09764c1cf4d7), [`a25f529`](https://github.com/LedgerHQ/device-sdk-ts/commit/a25f529ed08206d38d00026a3589bbbaa21075bc), [`c5b5cc1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c5b5cc11d0b0dfec4e1e76ecd98d4ad09a6c9d89), [`5018129`](https://github.com/LedgerHQ/device-sdk-ts/commit/501812904cbb7eb519651b4c8dbb613198e1e89c), [`16b84b0`](https://github.com/LedgerHQ/device-sdk-ts/commit/16b84b04413ad9602f1dad6b8229d8d0afec185b), [`6884d4c`](https://github.com/LedgerHQ/device-sdk-ts/commit/6884d4cce615f32b128c672bfefa74d249d5ca48), [`e073436`](https://github.com/LedgerHQ/device-sdk-ts/commit/e0734365a2cedc79aa7786038d5f47880fba4319), [`2893f92`](https://github.com/LedgerHQ/device-sdk-ts/commit/2893f92e023741ef33e72dd5bc40e18b42052ca8), [`f25bb8f`](https://github.com/LedgerHQ/device-sdk-ts/commit/f25bb8feec3e733d1ebb13b2d7c7ea08e61fae3e), [`73825aa`](https://github.com/LedgerHQ/device-sdk-ts/commit/73825aaa5869c9026bd1a5a1b142a74a9484662f), [`8cba13a`](https://github.com/LedgerHQ/device-sdk-ts/commit/8cba13a3fb720ecd15b2464c45be30fc9851bd0a), [`861f9c5`](https://github.com/LedgerHQ/device-sdk-ts/commit/861f9c56b7b10034df156e369400dfd614b545f1)]:
  - @ledgerhq/context-module@1.0.0
  - @ledgerhq/device-management-kit@0.4.0
