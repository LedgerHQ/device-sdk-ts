# @ledgerhq/device-mockserver-react

## 0.1.2

### Patch Changes

- [#2066](https://github.com/LedgerHQ/device-sdk-ts/pull/2066) [`c9653f1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c9653f1881baa8faa3c4cd60026d4c3fb83faae0) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Exclude test files from the published package

- [#2143](https://github.com/LedgerHQ/device-sdk-ts/pull/2143) [`69a34e7`](https://github.com/LedgerHQ/device-sdk-ts/commit/69a34e72d0bbe41da13b199eebbf4b51053d30b8) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Send a quick tap on a touch screen as one press-and-release, so the emulator no longer drops it

- [#2143](https://github.com/LedgerHQ/device-sdk-ts/pull/2143) [`69a34e7`](https://github.com/LedgerHQ/device-sdk-ts/commit/69a34e72d0bbe41da13b199eebbf4b51053d30b8) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Get the screen's hooks from @ledgerhq/device-mockserver-react-core, which the React Native screen shares

- Updated dependencies [[`c9653f1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c9653f1881baa8faa3c4cd60026d4c3fb83faae0), [`36d8e2f`](https://github.com/LedgerHQ/device-sdk-ts/commit/36d8e2f534a791ed143d8db368d1c5988a9c6601), [`e489c35`](https://github.com/LedgerHQ/device-sdk-ts/commit/e489c3541f964e08a1af97a826cd4783b5b4501c), [`f98c233`](https://github.com/LedgerHQ/device-sdk-ts/commit/f98c2332184f840a49b412a7ead4d5b47a97b917)]:
  - @ledgerhq/device-mockserver-client@1.5.0
  - @ledgerhq/device-mockserver-react-core@0.1.1
  - @ledgerhq/device-management-kit@1.14.0

## 0.1.1

### Patch Changes

- [#2020](https://github.com/LedgerHQ/device-sdk-ts/pull/2020) [`4520e73`](https://github.com/LedgerHQ/device-sdk-ts/commit/4520e73a9dea18cf7bc05fc836a5bc194b71e897) Thanks [@zel-kass](https://github.com/zel-kass)! - Upgrade Lumen to ui-react 0.1.66 and use the NanoGen5 icon for Apex devices

## 0.1.0

### Minor Changes

- [#1932](https://github.com/LedgerHQ/device-sdk-ts/pull/1932) [`b6b8122`](https://github.com/LedgerHQ/device-sdk-ts/commit/b6b8122ec3873751a85b5f0663935e9a4c664f1e) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add a React component showing the live screen of a mock server device, inline or as a floating window

### Patch Changes

- [#1954](https://github.com/LedgerHQ/device-sdk-ts/pull/1954) [`45175cd`](https://github.com/LedgerHQ/device-sdk-ts/commit/45175cd6570d30fa3d0cf0838bc5daa6662a366b) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Accept any client with the MockClient calls in useMockServerDevice and mockServerScreenApi, so a host resolving another copy of the mockserver client type-checks

- Updated dependencies [[`9f5fe55`](https://github.com/LedgerHQ/device-sdk-ts/commit/9f5fe55d03a8029405288d3336019c57b0475250)]:
  - @ledgerhq/device-management-kit@1.11.0
