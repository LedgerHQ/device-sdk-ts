# @ledgerhq/device-signer-kit-bitcoin

## 1.3.4

### Patch Changes

- [#2066](https://github.com/LedgerHQ/device-sdk-ts/pull/2066) [`c9653f1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c9653f1881baa8faa3c4cd60026d4c3fb83faae0) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Exclude test files from the published package

- [#2255](https://github.com/LedgerHQ/device-sdk-ts/pull/2255) [`3712721`](https://github.com/LedgerHQ/device-sdk-ts/commit/3712721526557660003b92a6b418f945e0b398c7) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Replace deprecated `crypto-js` with `@noble/hashes` for the SHA-256 merkle and wallet hashes (output unchanged)

- Updated dependencies [[`c9653f1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c9653f1881baa8faa3c4cd60026d4c3fb83faae0), [`f98c233`](https://github.com/LedgerHQ/device-sdk-ts/commit/f98c2332184f840a49b412a7ead4d5b47a97b917)]:
  - @ledgerhq/signer-utils@1.3.1
  - @ledgerhq/device-management-kit@1.14.0

## 1.3.3

### Patch Changes

- [#1726](https://github.com/LedgerHQ/device-sdk-ts/pull/1726) [`ee44e2a`](https://github.com/LedgerHQ/device-sdk-ts/commit/ee44e2a3f09805ad102190bd501fd18d5b47b00c) Thanks [@koda-apps[bot]](https://github.com/koda-apps[bot])! - Declare `@ledgerhq/signer-utils` as a runtime dependency so Bitcoin signer consumers can resolve its imports.

## 1.3.2

### Patch Changes

- [#1547](https://github.com/LedgerHQ/device-sdk-ts/pull/1547) [`2ea9e75`](https://github.com/LedgerHQ/device-sdk-ts/commit/2ea9e75b6d98439e3d85302c7f900318a82964b1) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Replace Node `Buffer` empty-byte fallbacks with `Uint8Array` in transaction extraction.

- Updated dependencies [[`32071d9`](https://github.com/LedgerHQ/device-sdk-ts/commit/32071d9d38bc965befb83c4f7341793117dc9873)]:
  - @ledgerhq/device-management-kit@1.7.0

## 1.3.1

### Patch Changes

- [#1347](https://github.com/LedgerHQ/device-sdk-ts/pull/1347) [`ae31fcc`](https://github.com/LedgerHQ/device-sdk-ts/commit/ae31fcc504186452ed86c18dc6f656ac356998a3) Thanks [@pdeville-ledger](https://github.com/pdeville-ledger)! - Extract hardcoded appName string literals into shared APP_NAME constants

- [#1463](https://github.com/LedgerHQ/device-sdk-ts/pull/1463) [`4082737`](https://github.com/LedgerHQ/device-sdk-ts/commit/4082737c4407677f32b191c644fb12cc0d76500a) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Always use protocol version 1 on all Bitcoin APDUs for consistency and to ease future upgrades

- Updated dependencies [[`d26b6c4`](https://github.com/LedgerHQ/device-sdk-ts/commit/d26b6c4717eff4d1c9b4e0c7d197b438e15c010b)]:
  - @ledgerhq/device-management-kit@1.5.1

## 1.3.0

### Minor Changes

- [#1192](https://github.com/LedgerHQ/device-sdk-ts/pull/1192) [`4d985c6`](https://github.com/LedgerHQ/device-sdk-ts/commit/4d985c631f888c54976a6bc4ac65b02584bb6ade) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add steps to btc signer device actions

### Patch Changes

- Updated dependencies [[`a2fb7f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/a2fb7f83bc45e6c4c3fdacbd91f67d962960a595), [`0ffd62d`](https://github.com/LedgerHQ/device-sdk-ts/commit/0ffd62da50e41a6725cde92dd67ff73448a3ecb7), [`09b2291`](https://github.com/LedgerHQ/device-sdk-ts/commit/09b2291bd8883697788606465f0fe41929671b94), [`4dab467`](https://github.com/LedgerHQ/device-sdk-ts/commit/4dab467e3db460c4b47cf5ec38f72e65dcf86b49)]:
  - @ledgerhq/device-management-kit@1.2.0

## 1.2.1

### Patch Changes

- [#1283](https://github.com/LedgerHQ/device-sdk-ts/pull/1283) [`80f7372`](https://github.com/LedgerHQ/device-sdk-ts/commit/80f737276d5e9a3cda58e548f454fa2114384efd) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Improve logger structure in device action logger and unify logger pattern

- [#1114](https://github.com/LedgerHQ/device-sdk-ts/pull/1114) [`974e0f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/974e0f8789d711e3be8966d4b19f3128bf70bb28) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Update InternalApi type in test

- Updated dependencies [[`974e0f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/974e0f8789d711e3be8966d4b19f3128bf70bb28), [`974e0f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/974e0f8789d711e3be8966d4b19f3128bf70bb28), [`c97b5c0`](https://github.com/LedgerHQ/device-sdk-ts/commit/c97b5c08f7d096e8c2a1c1ec8140fe47379d6289), [`b63acfa`](https://github.com/LedgerHQ/device-sdk-ts/commit/b63acfad259df50e824b8eab08d305eed1b0f888), [`0031856`](https://github.com/LedgerHQ/device-sdk-ts/commit/0031856a68ad10a461bbefe43d134a897c736ef2), [`80f7372`](https://github.com/LedgerHQ/device-sdk-ts/commit/80f737276d5e9a3cda58e548f454fa2114384efd), [`974e0f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/974e0f8789d711e3be8966d4b19f3128bf70bb28)]:
  - @ledgerhq/device-management-kit@1.1.0

## 1.2.0

### Minor Changes

- [#1233](https://github.com/LedgerHQ/device-sdk-ts/pull/1233) [`96193f4`](https://github.com/LedgerHQ/device-sdk-ts/commit/96193f429060cbd84186bfa66638d57777024197) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add logger into BTC signer flows

### Patch Changes

- [#1256](https://github.com/LedgerHQ/device-sdk-ts/pull/1256) [`1b0c772`](https://github.com/LedgerHQ/device-sdk-ts/commit/1b0c772f186359790f35bfcb151eb38b37a3b0fe) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Polish loggers

- Updated dependencies [[`b2c8d80`](https://github.com/LedgerHQ/device-sdk-ts/commit/b2c8d8010d9788715a27d15c54d2cacbf9491b87), [`9b50644`](https://github.com/LedgerHQ/device-sdk-ts/commit/9b506446ed469adb332b73ab847d2dd7406c366c)]:
  - @ledgerhq/device-management-kit@1.0.1

## 1.1.0

### Minor Changes

- [#1199](https://github.com/LedgerHQ/device-sdk-ts/pull/1199) [`86c8ee6`](https://github.com/LedgerHQ/device-sdk-ts/commit/86c8ee6ca59d1fcf3dd7df66df816cd41e9e8722) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Add support for wallet registration

- [#1197](https://github.com/LedgerHQ/device-sdk-ts/pull/1197) [`65d0cf6`](https://github.com/LedgerHQ/device-sdk-ts/commit/65d0cf6104bd32d4559073c0da32fee0b7d1d117) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Add getMasterFingerprint API

### Patch Changes

- Updated dependencies [[`df480c2`](https://github.com/LedgerHQ/device-sdk-ts/commit/df480c2072cdc6e9a0865bf1e92a2950be04c0a8), [`f4da0a6`](https://github.com/LedgerHQ/device-sdk-ts/commit/f4da0a66cd530c811af595cb91ac0c11370862f0), [`52fe14e`](https://github.com/LedgerHQ/device-sdk-ts/commit/52fe14e0698ab32e84014bae4a92e5d85e961f88)]:
  - @ledgerhq/device-management-kit@1.0.0

## 1.0.2

### Patch Changes

- [#1107](https://github.com/LedgerHQ/device-sdk-ts/pull/1107) [`38485bd`](https://github.com/LedgerHQ/device-sdk-ts/commit/38485bd789a0c8f9c4cecdef7fa19e963ad442f9) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add name attribute to all command objects

- Updated dependencies [[`81c0d0c`](https://github.com/LedgerHQ/device-sdk-ts/commit/81c0d0c5efaad26571534f8a04621d51e49e99e4), [`38485bd`](https://github.com/LedgerHQ/device-sdk-ts/commit/38485bd789a0c8f9c4cecdef7fa19e963ad442f9)]:
  - @ledgerhq/device-management-kit@0.11.0

## 1.0.1

### Patch Changes

- [#828](https://github.com/LedgerHQ/device-sdk-ts/pull/828) [`5395aca`](https://github.com/LedgerHQ/device-sdk-ts/commit/5395acac34dfc7ab5b3223af09e99d6f7989e7cc) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Allow to skip opening the application

- [#649](https://github.com/LedgerHQ/device-sdk-ts/pull/649) [`1364525`](https://github.com/LedgerHQ/device-sdk-ts/commit/1364525e1092b69700e83819d00df1222dc32dc1) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Factorize device actions calling a task in an app

- [#663](https://github.com/LedgerHQ/device-sdk-ts/pull/663) [`5c4a2d6`](https://github.com/LedgerHQ/device-sdk-ts/commit/5c4a2d624a4196f62051514ec211dca4c618023e) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Add sendApdu in internal API interface

- [#700](https://github.com/LedgerHQ/device-sdk-ts/pull/700) [`61b17b3`](https://github.com/LedgerHQ/device-sdk-ts/commit/61b17b3df1946b0f3f9370d7bacc243fdfd7880c) Thanks [@valpinkman](https://github.com/valpinkman)! - Update internalApi interface

## 1.0.0

### Major Changes

- [#640](https://github.com/LedgerHQ/device-sdk-ts/pull/640) [`4df35a8`](https://github.com/LedgerHQ/device-sdk-ts/commit/4df35a8392872eb401d81d80a335ffac77ccf895) Thanks [@valpinkman](https://github.com/valpinkman)! - 1.0.0 release

### Minor Changes

- [#516](https://github.com/LedgerHQ/device-sdk-ts/pull/516) [`f20f429`](https://github.com/LedgerHQ/device-sdk-ts/commit/f20f42940df096efbcda417d3cd4fc6ffff4354b) Thanks [@jdabbech-ledger](https://github.com/jdabbech-ledger)! - Add RegisterWallet command

- [#270](https://github.com/LedgerHQ/device-sdk-ts/pull/270) [`1f1485b`](https://github.com/LedgerHQ/device-sdk-ts/commit/1f1485be90f073d73f7013d6b755f1234e481844) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Implement MerkleTree and MerkleMap services

- [#282](https://github.com/LedgerHQ/device-sdk-ts/pull/282) [`c03eb92`](https://github.com/LedgerHQ/device-sdk-ts/commit/c03eb9206e4e4c106cc01a205ff830b2ab271e66) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Implement GetExtendedPublicKeyCommand

- [#612](https://github.com/LedgerHQ/device-sdk-ts/pull/612) [`705097a`](https://github.com/LedgerHQ/device-sdk-ts/commit/705097a6558b0e0c7e7801a1dfbf838d39c403ce) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Implement get wallet device action and sample app getWalletAddress

- [#525](https://github.com/LedgerHQ/device-sdk-ts/pull/525) [`21e9de8`](https://github.com/LedgerHQ/device-sdk-ts/commit/21e9de8b24307288a261499b97d8e987d162d4ad) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Implement GetSignMessageCommand

- [#279](https://github.com/LedgerHQ/device-sdk-ts/pull/279) [`70770c6`](https://github.com/LedgerHQ/device-sdk-ts/commit/70770c6b4396dbec115cda4b2d40579ca108aeae) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Implement GetMasterFingerprintCommand

- [#581](https://github.com/LedgerHQ/device-sdk-ts/pull/581) [`2521c7a`](https://github.com/LedgerHQ/device-sdk-ts/commit/2521c7ae33cbb885055b58a8b953c0b95e59c489) Thanks [@jdabbech-ledger](https://github.com/jdabbech-ledger)! - Create SignPsbt API

- [#522](https://github.com/LedgerHQ/device-sdk-ts/pull/522) [`ac0fd80`](https://github.com/LedgerHQ/device-sdk-ts/commit/ac0fd80cb6f6dd341bd734df57d6135e318eb923) Thanks [@jdabbech-ledger](https://github.com/jdabbech-ledger)! - Add SignPsbt command

- [#512](https://github.com/LedgerHQ/device-sdk-ts/pull/512) [`fc66f35`](https://github.com/LedgerHQ/device-sdk-ts/commit/fc66f3595d27ca003a23cb44b17d43a372b99214) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add GetWalletAddressCommand

- [#607](https://github.com/LedgerHQ/device-sdk-ts/pull/607) [`eae62c9`](https://github.com/LedgerHQ/device-sdk-ts/commit/eae62c97474d7a213d570bc790f6a9ada6411d81) Thanks [@jdabbech-ledger](https://github.com/jdabbech-ledger)! - Sign transaction API

- [#564](https://github.com/LedgerHQ/device-sdk-ts/pull/564) [`2c37119`](https://github.com/LedgerHQ/device-sdk-ts/commit/2c37119a61f89aef1f15b4c8d9130ea894fc4000) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Implement SignMessage

- [#269](https://github.com/LedgerHQ/device-sdk-ts/pull/269) [`9a3afe4`](https://github.com/LedgerHQ/device-sdk-ts/commit/9a3afe42b6a70bbbea396324deb5052002c54042) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Create device-signer-kit-bitcoin package

- [#532](https://github.com/LedgerHQ/device-sdk-ts/pull/532) [`5da11c0`](https://github.com/LedgerHQ/device-sdk-ts/commit/5da11c04e5a774b23fbf54d83514c57a246449d9) Thanks [@jdabbech-ledger](https://github.com/jdabbech-ledger)! - Implement SignerBtc, DI & GetExtendedPkeyDA

### Patch Changes

- [#508](https://github.com/LedgerHQ/device-sdk-ts/pull/508) [`0eab94e`](https://github.com/LedgerHQ/device-sdk-ts/commit/0eab94e580881900814232791cbda35f5c0bcdc9) Thanks [@jdabbech-ledger](https://github.com/jdabbech-ledger)! - Set bitcoin-js as peer dep

- [#273](https://github.com/LedgerHQ/device-sdk-ts/pull/273) [`6e780ec`](https://github.com/LedgerHQ/device-sdk-ts/commit/6e780ec73affd60a84c6fcb6a536d9ed6d007d53) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Implement wallet policy service

- [#627](https://github.com/LedgerHQ/device-sdk-ts/pull/627) [`dc52c78`](https://github.com/LedgerHQ/device-sdk-ts/commit/dc52c78231d9bd51f5549d51df84731df216e79e) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Polish readme

- [#290](https://github.com/LedgerHQ/device-sdk-ts/pull/290) [`6dd1534`](https://github.com/LedgerHQ/device-sdk-ts/commit/6dd153414d0041795e0c145bc70bb5247af7ad92) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Rename packages

- [#271](https://github.com/LedgerHQ/device-sdk-ts/pull/271) [`5def5cb`](https://github.com/LedgerHQ/device-sdk-ts/commit/5def5cbd5805f7f25fd81b353d3de4a9587f44bb) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Implement PSBT parser and mapper services

- [#581](https://github.com/LedgerHQ/device-sdk-ts/pull/581) [`b59846f`](https://github.com/LedgerHQ/device-sdk-ts/commit/b59846ff9e006876d3b17b3e4d21b17b36a42e07) Thanks [@jdabbech-ledger](https://github.com/jdabbech-ledger)! - Use CommandErrorHelper in BTC commands

- Updated dependencies [[`a7984cd`](https://github.com/LedgerHQ/device-sdk-ts/commit/a7984cdcbd8e18aec614d6f07fda293971bd61eb), [`a56740a`](https://github.com/LedgerHQ/device-sdk-ts/commit/a56740a608dc95ab3545d90666c71aeff2f67212), [`1bf2166`](https://github.com/LedgerHQ/device-sdk-ts/commit/1bf2166776ed16c2adf8a4d9d796a567629f983b), [`8f6907a`](https://github.com/LedgerHQ/device-sdk-ts/commit/8f6907a9fd99546d88520f2d167485ef59f8ca2e), [`df4ef37`](https://github.com/LedgerHQ/device-sdk-ts/commit/df4ef37d39a2e214a06930b7ff3c09cf22befb7f), [`1153a78`](https://github.com/LedgerHQ/device-sdk-ts/commit/1153a78b1b56f1767dae380466a8bc7fd86fec73), [`eafad9e`](https://github.com/LedgerHQ/device-sdk-ts/commit/eafad9e1b39573ad3321413b7adaa0814245da96), [`cc342e5`](https://github.com/LedgerHQ/device-sdk-ts/commit/cc342e5335ef1bc91b82967f6f59808796f88b36), [`8799e83`](https://github.com/LedgerHQ/device-sdk-ts/commit/8799e83c92baeb5ccba53546a3d59867d3d6185c)]:
  - @ledgerhq/device-management-kit@0.6.0
