# @ledgerhq/device-mockserver-client

## 1.5.0

### Minor Changes

- [#2206](https://github.com/LedgerHQ/device-sdk-ts/pull/2206) [`36d8e2f`](https://github.com/LedgerHQ/device-sdk-ts/commit/36d8e2f534a791ed143d8db368d1c5988a9c6601) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add an optional id to DeviceConfig, so addDevice and importSession can attach a device with a chosen id

### Patch Changes

- [#2066](https://github.com/LedgerHQ/device-sdk-ts/pull/2066) [`c9653f1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c9653f1881baa8faa3c4cd60026d4c3fb83faae0) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Exclude test files from the published package

- [#2164](https://github.com/LedgerHQ/device-sdk-ts/pull/2164) [`e489c35`](https://github.com/LedgerHQ/device-sdk-ts/commit/e489c3541f964e08a1af97a826cd4783b5b4501c) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add a README with a usage example and a link to the mock server guide

- Updated dependencies [[`f98c233`](https://github.com/LedgerHQ/device-sdk-ts/commit/f98c2332184f840a49b412a7ead4d5b47a97b917)]:
  - @ledgerhq/device-management-kit@1.14.0

## 1.4.0

### Minor Changes

- [#2132](https://github.com/LedgerHQ/device-sdk-ts/pull/2132) [`5d8afd3`](https://github.com/LedgerHQ/device-sdk-ts/commit/5d8afd30e1254dbd98ccbcd360c9b3f7cf1bd936) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add getHealth, setSeed and a timeoutMs option to MockClient

## 1.3.0

### Minor Changes

- [#1853](https://github.com/LedgerHQ/device-sdk-ts/pull/1853) [`e47fde0`](https://github.com/LedgerHQ/device-sdk-ts/commit/e47fde0c0b89dd5648d95826de723e3e2a27bee2) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add `language` to a device: the installed language pack, by name

- [#1802](https://github.com/LedgerHQ/device-sdk-ts/pull/1802) [`ad3bbec`](https://github.com/LedgerHQ/device-sdk-ts/commit/ad3bbece725869b02631d26d3e26805943e82500) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add Speculos screen controls: `getScreenshot`, `pressButton` and `touchScreen`

## 1.2.0

### Minor Changes

- [#1590](https://github.com/LedgerHQ/device-sdk-ts/pull/1590) [`4720647`](https://github.com/LedgerHQ/device-sdk-ts/commit/4720647322df385f9b84f52a97ccb57f35b4a6c7) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Expose installable-app metadata on the device model. `DeviceApp` now carries an optional `hash`, and `DeviceConfig` accepts a `catalog` of `CatalogApp` entries used by the mock server to resolve an install hash to its app.

- [#1553](https://github.com/LedgerHQ/device-sdk-ts/pull/1553) [`3bc2530`](https://github.com/LedgerHQ/device-sdk-ts/commit/3bc2530fbb238424c3b92a3a489d82564cf04b05) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Support ordered response sequences on mocks. A `Mock` now exposes `responses: string[]` (instead of a single `response`), and `MockConfig` accepts either an ordered `responses` list or the single-response `response` shorthand.

## 1.1.0

### Minor Changes

- [`649bd73`](https://github.com/LedgerHQ/device-sdk-ts/commit/649bd73c85c461c5e226a1ff15cd3087ff1387c9) Thanks [@valpinkman](https://github.com/valpinkman)! - Remove private from package.json so DMK can dpend on it

## 1.0.1

### Patch Changes

- [#438](https://github.com/LedgerHQ/device-sdk-ts/pull/438) [`d6273ed`](https://github.com/LedgerHQ/device-sdk-ts/commit/d6273ed00b61d273ebc42bd5dfa16ce4c5641af5) Thanks [@valpinkman](https://github.com/valpinkman)! - Update license to Apache-2.0

- [#460](https://github.com/LedgerHQ/device-sdk-ts/pull/460) [`a99fe1b`](https://github.com/LedgerHQ/device-sdk-ts/commit/a99fe1bfd362b6b5f9e8ee2489d285766e06272a) Thanks [@jdabbech-ledger](https://github.com/jdabbech-ledger)! - Rename SDK to DMK

- [`5085f6d`](https://github.com/LedgerHQ/device-sdk-ts/commit/5085f6dd397b5800849e34f593e71fd9c61c0e40) Thanks [@valpinkman](https://github.com/valpinkman)! - Add mockserver integration with transport
