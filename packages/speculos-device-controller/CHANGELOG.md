# @ledgerhq/speculos-device-controller

## 0.4.1

### Patch Changes

- [#2066](https://github.com/LedgerHQ/device-sdk-ts/pull/2066) [`c9653f1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c9653f1881baa8faa3c4cd60026d4c3fb83faae0) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Exclude test files from the published package

- [#2062](https://github.com/LedgerHQ/device-sdk-ts/pull/2062) [`194dfcc`](https://github.com/LedgerHQ/device-sdk-ts/commit/194dfcc3e3eed4866831ec2132d87f3625b79bca) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Remove unused @sentry/minimal dependency

- Updated dependencies [[`f98c233`](https://github.com/LedgerHQ/device-sdk-ts/commit/f98c2332184f840a49b412a7ead4d5b47a97b917)]:
  - @ledgerhq/device-management-kit@1.14.0

## 0.4.0

### Minor Changes

- [#1826](https://github.com/LedgerHQ/device-sdk-ts/pull/1826) [`0bfaf74`](https://github.com/LedgerHQ/device-sdk-ts/commit/0bfaf74ab93a96526681ad28d02114d9893adadf) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add `confirmAddressBookReview()`, tapping the Address Book review's confirm button, which sits out of reach of `mainButton()` and `secondaryButton()`.

- [#1969](https://github.com/LedgerHQ/device-sdk-ts/pull/1969) [`03f996c`](https://github.com/LedgerHQ/device-sdk-ts/commit/03f996c1c0ff1d815d718ce3902a8ea5dc486eb8) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Add a `bearerToken` option to `deviceControllerClientFactory`, sent as `Authorization: Bearer <token>` with every button and touch request, e.g. to authenticate a protected Speculinho session.

## 0.3.0

### Minor Changes

- [#1333](https://github.com/LedgerHQ/device-sdk-ts/pull/1333) [`ca4e3fe`](https://github.com/LedgerHQ/device-sdk-ts/commit/ca4e3fe9b6ca3d9487f59cab8c0d2c936af8b6f1) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add blind signing navigation support to touchscreen device controller

### Patch Changes

- [#1443](https://github.com/LedgerHQ/device-sdk-ts/pull/1443) [`549539a`](https://github.com/LedgerHQ/device-sdk-ts/commit/549539a7778b9dada64468500c986fca371df151) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Use per-device coordinates for the blind signing toggle tap (`enableBlindSigningSettings`). The previous hardcoded `(88%, 51%)` was calibrated for Stax and landed on the wrong row on Flex/Apex.

- [#1334](https://github.com/LedgerHQ/device-sdk-ts/pull/1334) [`c428276`](https://github.com/LedgerHQ/device-sdk-ts/commit/c42827651315a343eee47061c9751d30c4c379b8) Thanks [@mbertin-ledger](https://github.com/mbertin-ledger)! - Replace axios with DmkNetworkClient in the controller HTTP client

- Updated dependencies [[`d26b6c4`](https://github.com/LedgerHQ/device-sdk-ts/commit/d26b6c4717eff4d1c9b4e0c7d197b438e15c010b)]:
  - @ledgerhq/device-management-kit@1.5.1

## 0.2.3

### Patch Changes

- [#1232](https://github.com/LedgerHQ/device-sdk-ts/pull/1232) [`9cfbc10`](https://github.com/LedgerHQ/device-sdk-ts/commit/9cfbc1012282862e10975c4b167593c7ee0e55cf) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Fix `sign()` delay parameter

- Updated dependencies [[`b2c8d80`](https://github.com/LedgerHQ/device-sdk-ts/commit/b2c8d8010d9788715a27d15c54d2cacbf9491b87), [`9b50644`](https://github.com/LedgerHQ/device-sdk-ts/commit/9b506446ed469adb332b73ab847d2dd7406c366c)]:
  - @ledgerhq/device-management-kit@1.0.1

## 0.2.2

### Patch Changes

- [#1226](https://github.com/LedgerHQ/device-sdk-ts/pull/1226) [`20304ae`](https://github.com/LedgerHQ/device-sdk-ts/commit/20304ae02c28a56c3843bdd3644690294de1d536) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Bump pkgs due to DMK release

## 0.2.1

### Patch Changes

- [#1200](https://github.com/LedgerHQ/device-sdk-ts/pull/1200) [`a808f2b`](https://github.com/LedgerHQ/device-sdk-ts/commit/a808f2b16ba046fcfe0f84c4af42e6aac50a91f2) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Patch release to use the latest DMK version

## 0.2.0

### Minor Changes

- [#1062](https://github.com/LedgerHQ/device-sdk-ts/pull/1062) [`14371d5`](https://github.com/LedgerHQ/device-sdk-ts/commit/14371d5d665c12215a364d9b3d301f64c645e32c) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add sign, reject, navigateNext, navigatePrevious, mainButton, secondaryButton touch use cases

## 0.1.0

### Minor Changes

- [#1080](https://github.com/LedgerHQ/device-sdk-ts/pull/1080) [`9eed461`](https://github.com/LedgerHQ/device-sdk-ts/commit/9eed461112d49982b532f72a87de7c82cae945ff) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - init speculos-device-controller pkg

### Patch Changes

- Updated dependencies [[`9aea690`](https://github.com/LedgerHQ/device-sdk-ts/commit/9aea690da8dc1b51fd2827d40bbdbfb4541545bd), [`4feb921`](https://github.com/LedgerHQ/device-sdk-ts/commit/4feb9217d67f6981b3a8e58ab51526d0a961a5b1), [`1fe7a10`](https://github.com/LedgerHQ/device-sdk-ts/commit/1fe7a10f2ea93793ad9125c657ec888c04226335)]:
  - @ledgerhq/device-management-kit@0.9.2
