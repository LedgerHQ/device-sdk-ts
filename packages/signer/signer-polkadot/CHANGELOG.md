# Changelog

## 0.2.1

### Patch Changes

- [#2066](https://github.com/LedgerHQ/device-sdk-ts/pull/2066) [`c9653f1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c9653f1881baa8faa3c4cd60026d4c3fb83faae0) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Exclude test files from the published package

- Updated dependencies [[`c9653f1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c9653f1881baa8faa3c4cd60026d4c3fb83faae0), [`f98c233`](https://github.com/LedgerHQ/device-sdk-ts/commit/f98c2332184f840a49b412a7ead4d5b47a97b917)]:
  - @ledgerhq/signer-utils@1.3.1
  - @ledgerhq/device-management-kit@1.14.0

## 0.2.0

### Minor Changes

- [#1530](https://github.com/LedgerHQ/device-sdk-ts/pull/1530) [`dce397b`](https://github.com/LedgerHQ/device-sdk-ts/commit/dce397b44910deb11a531f8b98c205de33d0ae4b) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Implement the Polkadot-family signer APDU layer: GetAddressCommand (with SS58 prefix), multi-chunk SignTransactionCommand (INIT/ADD/LAST), Polkadot application error codes, derivation-path encoding, and SignTransactionTask with blob+metadata chunking

- [#1501](https://github.com/LedgerHQ/device-sdk-ts/pull/1501) [`22cd048`](https://github.com/LedgerHQ/device-sdk-ts/commit/22cd048dfad36ddcf62398e6fdba6f6045702482) Thanks [@cted-ledger](https://github.com/cted-ledger)! - Init polkadot device management kit signer

All notable changes to this project will be documented in this file.

## [0.1.0] - 2026-05-16

### Added

- Initial signer implementation for polkadot
