# @ledgerhq/device-transport-kit-speculos

## 1.3.1

### Patch Changes

- [#2066](https://github.com/LedgerHQ/device-sdk-ts/pull/2066) [`c9653f1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c9653f1881baa8faa3c4cd60026d4c3fb83faae0) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Exclude test files from the published package

- [#2062](https://github.com/LedgerHQ/device-sdk-ts/pull/2062) [`194dfcc`](https://github.com/LedgerHQ/device-sdk-ts/commit/194dfcc3e3eed4866831ec2132d87f3625b79bca) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Remove unused @sentry/minimal dependency

- Updated dependencies [[`f98c233`](https://github.com/LedgerHQ/device-sdk-ts/commit/f98c2332184f840a49b412a7ead4d5b47a97b917)]:
  - @ledgerhq/device-management-kit@1.14.0

## 1.3.0

### Minor Changes

- [#1969](https://github.com/LedgerHQ/device-sdk-ts/pull/1969) [`03f996c`](https://github.com/LedgerHQ/device-sdk-ts/commit/03f996c1c0ff1d815d718ce3902a8ea5dc486eb8) Thanks [@abdurrahman-ledger](https://github.com/abdurrahman-ledger)! - Add a `bearerToken` option to `SpeculosTransport`, `speculosTransportFactory` and `HttpSpeculosDatasource`, sent as `Authorization: Bearer <token>` with every request (APDU, availability check, event stream), e.g. to authenticate a protected Speculinho session.

### Patch Changes

- [#1826](https://github.com/LedgerHQ/device-sdk-ts/pull/1826) [`3dd79f1`](https://github.com/LedgerHQ/device-sdk-ts/commit/3dd79f1995783494bd60a3431737867c3c729173) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Clear the disconnect-polling interval when a Speculos device disconnects normally. The stray 2s timer kept the Node event loop alive, so a CLI consumer never exited.

## 1.2.1

### Patch Changes

- [#1334](https://github.com/LedgerHQ/device-sdk-ts/pull/1334) [`c428276`](https://github.com/LedgerHQ/device-sdk-ts/commit/c42827651315a343eee47061c9751d30c4c379b8) Thanks [@mbertin-ledger](https://github.com/mbertin-ledger)! - Replace axios with DmkNetworkClient in the Speculos HTTP data source

- Updated dependencies [[`d26b6c4`](https://github.com/LedgerHQ/device-sdk-ts/commit/d26b6c4717eff4d1c9b4e0c7d197b438e15c010b)]:
  - @ledgerhq/device-management-kit@1.5.1

## 1.2.0

### Minor Changes

- [#1352](https://github.com/LedgerHQ/device-sdk-ts/pull/1352) [`f3b67f2`](https://github.com/LedgerHQ/device-sdk-ts/commit/f3b67f26105d90012de922ba9e289e12e09a4c45) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add configurable `deviceModelId` parameter to `speculosTransportFactory` and `SpeculosTransport` constructor

### Patch Changes

- Updated dependencies [[`a2fb7f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/a2fb7f83bc45e6c4c3fdacbd91f67d962960a595), [`0ffd62d`](https://github.com/LedgerHQ/device-sdk-ts/commit/0ffd62da50e41a6725cde92dd67ff73448a3ecb7), [`09b2291`](https://github.com/LedgerHQ/device-sdk-ts/commit/09b2291bd8883697788606465f0fe41929671b94), [`4dab467`](https://github.com/LedgerHQ/device-sdk-ts/commit/4dab467e3db460c4b47cf5ec38f72e65dcf86b49)]:
  - @ledgerhq/device-management-kit@1.2.0

## 1.1.3

### Patch Changes

- [#1214](https://github.com/LedgerHQ/device-sdk-ts/pull/1214) [`f4da0a6`](https://github.com/LedgerHQ/device-sdk-ts/commit/f4da0a66cd530c811af595cb91ac0c11370862f0) Thanks [@ofreyssinet-ledger](https://github.com/ofreyssinet-ledger)! - Move APDU exchange logging to transport layer for more accurate timing

- Updated dependencies [[`df480c2`](https://github.com/LedgerHQ/device-sdk-ts/commit/df480c2072cdc6e9a0865bf1e92a2950be04c0a8), [`f4da0a6`](https://github.com/LedgerHQ/device-sdk-ts/commit/f4da0a66cd530c811af595cb91ac0c11370862f0), [`52fe14e`](https://github.com/LedgerHQ/device-sdk-ts/commit/52fe14e0698ab32e84014bae4a92e5d85e961f88)]:
  - @ledgerhq/device-management-kit@1.0.0

## 1.1.2

### Patch Changes

- [#1181](https://github.com/LedgerHQ/device-sdk-ts/pull/1181) [`044b764`](https://github.com/LedgerHQ/device-sdk-ts/commit/044b764dba7d0b7e6948a8f2de0c7c5ca7373f72) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Bump patch versions to use ^ instead of \* to avoid duplication in LW and prepare a release

- [#1178](https://github.com/LedgerHQ/device-sdk-ts/pull/1178) [`b550c02`](https://github.com/LedgerHQ/device-sdk-ts/commit/b550c02bff4ec5cf99d76ee362697bccedc88120) Thanks [@ofreyssinet-ledger](https://github.com/ofreyssinet-ledger)! - Breaking change: Replace TransportDeviceModel.blockSize by dynamic getBlockSize (where the result depends on the firmware version). This allows us to correctly handle available memory prediction for the Ledger Nano S.

- Updated dependencies [[`b550c02`](https://github.com/LedgerHQ/device-sdk-ts/commit/b550c02bff4ec5cf99d76ee362697bccedc88120)]:
  - @ledgerhq/device-management-kit@0.13.0

## 1.1.1

### Patch Changes

- [#1112](https://github.com/LedgerHQ/device-sdk-ts/pull/1112) [`287469c`](https://github.com/LedgerHQ/device-sdk-ts/commit/287469c6bc0029e5374c67adae75dacd35365fd7) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Remove timeout in speculos client

- Updated dependencies [[`81c0d0c`](https://github.com/LedgerHQ/device-sdk-ts/commit/81c0d0c5efaad26571534f8a04621d51e49e99e4), [`38485bd`](https://github.com/LedgerHQ/device-sdk-ts/commit/38485bd789a0c8f9c4cecdef7fa19e963ad442f9)]:
  - @ledgerhq/device-management-kit@0.11.0

## 1.1.0

### Minor Changes

- [#1080](https://github.com/LedgerHQ/device-sdk-ts/pull/1080) [`1d3369e`](https://github.com/LedgerHQ/device-sdk-ts/commit/1d3369e3433bd179ac751612a6e2d2322b88001a) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add openEventStream to speculos transport

### Patch Changes

- [#1087](https://github.com/LedgerHQ/device-sdk-ts/pull/1087) [`569509a`](https://github.com/LedgerHQ/device-sdk-ts/commit/569509af849eb6b541d19329fe07b819f5317525) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Remove apdu logs

- Updated dependencies [[`9aea690`](https://github.com/LedgerHQ/device-sdk-ts/commit/9aea690da8dc1b51fd2827d40bbdbfb4541545bd), [`4feb921`](https://github.com/LedgerHQ/device-sdk-ts/commit/4feb9217d67f6981b3a8e58ab51526d0a961a5b1), [`1fe7a10`](https://github.com/LedgerHQ/device-sdk-ts/commit/1fe7a10f2ea93793ad9125c657ec888c04226335)]:
  - @ledgerhq/device-management-kit@0.9.2

## 1.0.1

### Patch Changes

- [#995](https://github.com/LedgerHQ/device-sdk-ts/pull/995) [`22834d7`](https://github.com/LedgerHQ/device-sdk-ts/commit/22834d7bcad9e72549c639c786c36a71570e3116) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Fix a bug with device interactions

- Updated dependencies [[`b0ea450`](https://github.com/LedgerHQ/device-sdk-ts/commit/b0ea45093703aa9f62b032092884f06f376fe325)]:
  - @ledgerhq/device-management-kit@0.9.1

## 1.0.0

### Patch Changes

- Updated dependencies [[`62486e7`](https://github.com/LedgerHQ/device-sdk-ts/commit/62486e7c92998afd0831f19192c8a8dd1bb8d10e), [`090a3ab`](https://github.com/LedgerHQ/device-sdk-ts/commit/090a3ab350f3341b4222971a003738836e635e28), [`efac23f`](https://github.com/LedgerHQ/device-sdk-ts/commit/efac23fc8164d23d27713f30e40e575693d536d4), [`b164403`](https://github.com/LedgerHQ/device-sdk-ts/commit/b16440340617576b0fe4e0db9d8d345a7f37e5cd), [`2a047a8`](https://github.com/LedgerHQ/device-sdk-ts/commit/2a047a8c2eb23a6c3833eeb42e35a43f902f9a8a), [`40bfafc`](https://github.com/LedgerHQ/device-sdk-ts/commit/40bfafcb467723c1364b149e336bc7450d8cf376), [`0df32be`](https://github.com/LedgerHQ/device-sdk-ts/commit/0df32bef22cbfab7bfde2ee5341225b19147543f), [`d090358`](https://github.com/LedgerHQ/device-sdk-ts/commit/d0903582af8a6f0a2df35dcef7b457f3f730a0f4), [`f1c1949`](https://github.com/LedgerHQ/device-sdk-ts/commit/f1c1949d288cee1369a34978c6e13b1be99e8712), [`ccbf2ef`](https://github.com/LedgerHQ/device-sdk-ts/commit/ccbf2ef37d5d8831711f5e995d25d4697cf250ab)]:
  - @ledgerhq/device-management-kit@0.8.0
