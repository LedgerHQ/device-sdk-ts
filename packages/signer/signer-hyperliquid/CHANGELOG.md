# Changelog

## 1.2.0

### Minor Changes

- [#2231](https://github.com/LedgerHQ/device-sdk-ts/pull/2231) [`fc6c8cd`](https://github.com/LedgerHQ/device-sdk-ts/commit/fc6c8cd22aeeec88c73ec2d9b1e6591b689216d3) Thanks [@CremaFR](https://github.com/CremaFR)! - Support the Hyperliquid setReferrer action type

- [#1666](https://github.com/LedgerHQ/device-sdk-ts/pull/1666) [`b4ef763`](https://github.com/LedgerHQ/device-sdk-ts/commit/b4ef76339b1ecd4ea5f6c4acf8299bded60e83bb) Thanks [@sprohaszka-ledger](https://github.com/sprohaszka-ledger)! - Handle userSetAbstraction action type

### Patch Changes

- [#2066](https://github.com/LedgerHQ/device-sdk-ts/pull/2066) [`c9653f1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c9653f1881baa8faa3c4cd60026d4c3fb83faae0) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Exclude test files from the published package

- [#1533](https://github.com/LedgerHQ/device-sdk-ts/pull/1533) [`61d837f`](https://github.com/LedgerHQ/device-sdk-ts/commit/61d837f04a021933e417b74964a717a7e230108c) Thanks [@sprohaszka-ledger](https://github.com/sprohaszka-ledger)! - Fix APDU length by using chunk mechanism

- Updated dependencies [[`c9653f1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c9653f1881baa8faa3c4cd60026d4c3fb83faae0), [`f98c233`](https://github.com/LedgerHQ/device-sdk-ts/commit/f98c2332184f840a49b412a7ead4d5b47a97b917)]:
  - @ledgerhq/signer-utils@1.3.1
  - @ledgerhq/device-management-kit@1.14.0

## 1.1.0

### Minor Changes

- [#1470](https://github.com/LedgerHQ/device-sdk-ts/pull/1470) [`7e0694f`](https://github.com/LedgerHQ/device-sdk-ts/commit/7e0694f8db7298bd84c5ea36d9b081d354f6106b) Thanks [@sprohaszka-ledger](https://github.com/sprohaszka-ledger)! - Handle 'cloid' order property

### Patch Changes

- Updated dependencies [[`95d1bf8`](https://github.com/LedgerHQ/device-sdk-ts/commit/95d1bf8ea5a122dbb46573dea0b7fb315de8bbfb), [`5da4263`](https://github.com/LedgerHQ/device-sdk-ts/commit/5da4263bf6fa73a5803663a8ba0745a7368d4e36)]:
  - @ledgerhq/context-module@2.0.0
  - @ledgerhq/device-management-kit@1.5.0

## 1.0.2

### Patch Changes

- [#1375](https://github.com/LedgerHQ/device-sdk-ts/pull/1375) [`f1aa49b`](https://github.com/LedgerHQ/device-sdk-ts/commit/f1aa49b475d54f5636d7598a8daaefcda6c38c12) Thanks [@sprohaszka-ledger](https://github.com/sprohaszka-ledger)! - Fix cancel and update batch order

- [#1336](https://github.com/LedgerHQ/device-sdk-ts/pull/1336) [`ee21448`](https://github.com/LedgerHQ/device-sdk-ts/commit/ee21448eaabe25dbb9713f432a7b2b9725e75ac7) Thanks [@pdeville-ledger](https://github.com/pdeville-ledger)! - Extract hardcoded appName string literals into shared APP_NAME constants

## 1.0.1

### Patch Changes

- [#1347](https://github.com/LedgerHQ/device-sdk-ts/pull/1347) [`ae31fcc`](https://github.com/LedgerHQ/device-sdk-ts/commit/ae31fcc504186452ed86c18dc6f656ac356998a3) Thanks [@pdeville-ledger](https://github.com/pdeville-ledger)! - Extract hardcoded appName string literals into shared APP_NAME constants

- [#1359](https://github.com/LedgerHQ/device-sdk-ts/pull/1359) [`0ae1e66`](https://github.com/LedgerHQ/device-sdk-ts/commit/0ae1e66c31c1457f2f8e8ff4e7a25b1440162747) Thanks [@sprohaszka-ledger](https://github.com/sprohaszka-ledger)! - Fix multi-orders management

## 1.0.0

### Major Changes

- [#1338](https://github.com/LedgerHQ/device-sdk-ts/pull/1338) [`a0dfa88`](https://github.com/LedgerHQ/device-sdk-ts/commit/a0dfa88710991a3114fc171fe415ac7ccf19f31d) Thanks [@sprohaszka-ledger](https://github.com/sprohaszka-ledger)! - Sign actions on hyperliquid signer logic

### Minor Changes

- [#1324](https://github.com/LedgerHQ/device-sdk-ts/pull/1324) [`639f28c`](https://github.com/LedgerHQ/device-sdk-ts/commit/639f28c5e5128c1b60d2139ee355d4883e75cb20) Thanks [@sprohaszka-ledger](https://github.com/sprohaszka-ledger)! - Add new signer for HyperLiquid

### Patch Changes

- Updated dependencies [[`a2fb7f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/a2fb7f83bc45e6c4c3fdacbd91f67d962960a595), [`f42443c`](https://github.com/LedgerHQ/device-sdk-ts/commit/f42443c2fbbcef0d5a563a8ed3bee29e7579885d), [`0ffd62d`](https://github.com/LedgerHQ/device-sdk-ts/commit/0ffd62da50e41a6725cde92dd67ff73448a3ecb7), [`7db6392`](https://github.com/LedgerHQ/device-sdk-ts/commit/7db639274cc57366f2172a7a2b37a3341b7d9654), [`5f5a61f`](https://github.com/LedgerHQ/device-sdk-ts/commit/5f5a61f06a13540fb013bf748fcc1a25ad16474d), [`09b2291`](https://github.com/LedgerHQ/device-sdk-ts/commit/09b2291bd8883697788606465f0fe41929671b94), [`4dab467`](https://github.com/LedgerHQ/device-sdk-ts/commit/4dab467e3db460c4b47cf5ec38f72e65dcf86b49)]:
  - @ledgerhq/device-management-kit@1.2.0
  - @ledgerhq/context-module@1.15.0
  - @ledgerhq/signer-utils@1.1.3

All notable changes to this project will be documented in this file.

## [0.1.0] - 2026-02-18

### Added

- Initial signer implementation for hyperliquid
