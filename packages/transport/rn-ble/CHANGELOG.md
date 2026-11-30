# @ledgerhq/device-transport-kit-react-native-ble

## 1.3.3

### Patch Changes

- [#2066](https://github.com/LedgerHQ/device-sdk-ts/pull/2066) [`c9653f1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c9653f1881baa8faa3c4cd60026d4c3fb83faae0) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Exclude test files from the published package

- [#2062](https://github.com/LedgerHQ/device-sdk-ts/pull/2062) [`194dfcc`](https://github.com/LedgerHQ/device-sdk-ts/commit/194dfcc3e3eed4866831ec2132d87f3625b79bca) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Remove unused @sentry/minimal dependency

- Updated dependencies [[`f98c233`](https://github.com/LedgerHQ/device-sdk-ts/commit/f98c2332184f840a49b412a7ead4d5b47a97b917)]:
  - @ledgerhq/device-management-kit@1.14.0

## 1.3.2

### Patch Changes

- [#1212](https://github.com/LedgerHQ/device-sdk-ts/pull/1212) [`df480c2`](https://github.com/LedgerHQ/device-sdk-ts/commit/df480c2072cdc6e9a0865bf1e92a2950be04c0a8) Thanks [@ofreyssinet-ledger](https://github.com/ofreyssinet-ledger)! - Add second set of Bluetooth identifiers for Nano Gen5

- [#1214](https://github.com/LedgerHQ/device-sdk-ts/pull/1214) [`f4da0a6`](https://github.com/LedgerHQ/device-sdk-ts/commit/f4da0a66cd530c811af595cb91ac0c11370862f0) Thanks [@ofreyssinet-ledger](https://github.com/ofreyssinet-ledger)! - Move APDU exchange logging to transport layer for more accurate timing

- Updated dependencies [[`df480c2`](https://github.com/LedgerHQ/device-sdk-ts/commit/df480c2072cdc6e9a0865bf1e92a2950be04c0a8), [`f4da0a6`](https://github.com/LedgerHQ/device-sdk-ts/commit/f4da0a66cd530c811af595cb91ac0c11370862f0), [`52fe14e`](https://github.com/LedgerHQ/device-sdk-ts/commit/52fe14e0698ab32e84014bae4a92e5d85e961f88)]:
  - @ledgerhq/device-management-kit@1.0.0

## 1.3.1

### Patch Changes

- [#1181](https://github.com/LedgerHQ/device-sdk-ts/pull/1181) [`044b764`](https://github.com/LedgerHQ/device-sdk-ts/commit/044b764dba7d0b7e6948a8f2de0c7c5ca7373f72) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Bump patch versions to use ^ instead of \* to avoid duplication in LW and prepare a release

- [#1178](https://github.com/LedgerHQ/device-sdk-ts/pull/1178) [`b550c02`](https://github.com/LedgerHQ/device-sdk-ts/commit/b550c02bff4ec5cf99d76ee362697bccedc88120) Thanks [@ofreyssinet-ledger](https://github.com/ofreyssinet-ledger)! - Breaking change: Replace TransportDeviceModel.blockSize by dynamic getBlockSize (where the result depends on the firmware version). This allows us to correctly handle available memory prediction for the Ledger Nano S.

- Updated dependencies [[`b550c02`](https://github.com/LedgerHQ/device-sdk-ts/commit/b550c02bff4ec5cf99d76ee362697bccedc88120)]:
  - @ledgerhq/device-management-kit@0.13.0

## 1.3.0

### Minor Changes

- [#1116](https://github.com/LedgerHQ/device-sdk-ts/pull/1116) [`81c0d0c`](https://github.com/LedgerHQ/device-sdk-ts/commit/81c0d0c5efaad26571534f8a04621d51e49e99e4) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Use BLE advertised name as connected device name

### Patch Changes

- Updated dependencies [[`81c0d0c`](https://github.com/LedgerHQ/device-sdk-ts/commit/81c0d0c5efaad26571534f8a04621d51e49e99e4), [`38485bd`](https://github.com/LedgerHQ/device-sdk-ts/commit/38485bd789a0c8f9c4cecdef7fa19e963ad442f9)]:
  - @ledgerhq/device-management-kit@0.11.0

## 1.2.0

### Minor Changes

- [#1084](https://github.com/LedgerHQ/device-sdk-ts/pull/1084) [`6544756`](https://github.com/LedgerHQ/device-sdk-ts/commit/654475602681dff30c220a161c1ced86cb8920b0) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Mapping specific error for Android platform

### Patch Changes

- [#1073](https://github.com/LedgerHQ/device-sdk-ts/pull/1073) [`4591cd9`](https://github.com/LedgerHQ/device-sdk-ts/commit/4591cd9b54b86e12f5f2c50d2f0c1500dce7ecb0) Thanks [@ofreyssinet-ledger](https://github.com/ofreyssinet-ledger)! - Remove unnecessary logs

- [#1078](https://github.com/LedgerHQ/device-sdk-ts/pull/1078) [`58bdb84`](https://github.com/LedgerHQ/device-sdk-ts/commit/58bdb84e46408b50fd4d48e8a66b42549af29f5c) Thanks [@ofreyssinet-ledger](https://github.com/ofreyssinet-ledger)! - Fix scanning issues

- Updated dependencies [[`9aea690`](https://github.com/LedgerHQ/device-sdk-ts/commit/9aea690da8dc1b51fd2827d40bbdbfb4541545bd), [`4feb921`](https://github.com/LedgerHQ/device-sdk-ts/commit/4feb9217d67f6981b3a8e58ab51526d0a961a5b1), [`1fe7a10`](https://github.com/LedgerHQ/device-sdk-ts/commit/1fe7a10f2ea93793ad9125c657ec888c04226335)]:
  - @ledgerhq/device-management-kit@0.9.2

## 1.1.1

### Patch Changes

- [#1031](https://github.com/LedgerHQ/device-sdk-ts/pull/1031) [`527f648`](https://github.com/LedgerHQ/device-sdk-ts/commit/527f648476c162df99133e469b19f48966a84c72) Thanks [@ofreyssinet-ledger](https://github.com/ofreyssinet-ledger)! - Fix reconnection & discovery issues

- [#1045](https://github.com/LedgerHQ/device-sdk-ts/pull/1045) [`bcdee77`](https://github.com/LedgerHQ/device-sdk-ts/commit/bcdee77a8409894db0ce6d45b517f49950ea5320) Thanks [@ofreyssinet-ledger](https://github.com/ofreyssinet-ledger)! - Fix BLE scanning issue on Android 16 by first checking permissions before requesting them

## 1.1.0

### Patch Changes

- [#907](https://github.com/LedgerHQ/device-sdk-ts/pull/907) [`2a047a8`](https://github.com/LedgerHQ/device-sdk-ts/commit/2a047a8c2eb23a6c3833eeb42e35a43f902f9a8a) Thanks [@ofreyssinet-ledger](https://github.com/ofreyssinet-ledger)! - Adapt DeviceConnectionStateMachine to IO revamp OS

- Updated dependencies [[`62486e7`](https://github.com/LedgerHQ/device-sdk-ts/commit/62486e7c92998afd0831f19192c8a8dd1bb8d10e), [`090a3ab`](https://github.com/LedgerHQ/device-sdk-ts/commit/090a3ab350f3341b4222971a003738836e635e28), [`efac23f`](https://github.com/LedgerHQ/device-sdk-ts/commit/efac23fc8164d23d27713f30e40e575693d536d4), [`b164403`](https://github.com/LedgerHQ/device-sdk-ts/commit/b16440340617576b0fe4e0db9d8d345a7f37e5cd), [`2a047a8`](https://github.com/LedgerHQ/device-sdk-ts/commit/2a047a8c2eb23a6c3833eeb42e35a43f902f9a8a), [`40bfafc`](https://github.com/LedgerHQ/device-sdk-ts/commit/40bfafcb467723c1364b149e336bc7450d8cf376), [`0df32be`](https://github.com/LedgerHQ/device-sdk-ts/commit/0df32bef22cbfab7bfde2ee5341225b19147543f), [`d090358`](https://github.com/LedgerHQ/device-sdk-ts/commit/d0903582af8a6f0a2df35dcef7b457f3f730a0f4), [`f1c1949`](https://github.com/LedgerHQ/device-sdk-ts/commit/f1c1949d288cee1369a34978c6e13b1be99e8712), [`ccbf2ef`](https://github.com/LedgerHQ/device-sdk-ts/commit/ccbf2ef37d5d8831711f5e995d25d4697cf250ab)]:
  - @ledgerhq/device-management-kit@0.8.0

## 1.0.0

### Minor Changes

- [#666](https://github.com/LedgerHQ/device-sdk-ts/pull/666) [`7b6c72d`](https://github.com/LedgerHQ/device-sdk-ts/commit/7b6c72df76ee2cf4dd90057c5270834f4aa177b6) Thanks [@jdabbech-ledger](https://github.com/jdabbech-ledger)! - Create React Native BLE transport

- [#806](https://github.com/LedgerHQ/device-sdk-ts/pull/806) [`efad5ef`](https://github.com/LedgerHQ/device-sdk-ts/commit/efad5ef64d14b0f26ff8b69061a3d12381c5d2d8) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Patch reconnection error

### Patch Changes

- [#666](https://github.com/LedgerHQ/device-sdk-ts/pull/666) [`7b6c72d`](https://github.com/LedgerHQ/device-sdk-ts/commit/7b6c72df76ee2cf4dd90057c5270834f4aa177b6) Thanks [@jdabbech-ledger](https://github.com/jdabbech-ledger)! - Setup RNBleTransport with the new DeviceActionStateMachine

- Updated dependencies [[`f0fea54`](https://github.com/LedgerHQ/device-sdk-ts/commit/f0fea54800fd17ed9fb4bd8c24703a6f543ea669), [`34f8afb`](https://github.com/LedgerHQ/device-sdk-ts/commit/34f8afb5060dafde21dc42d9bc86d4571543ea77), [`b1f9e00`](https://github.com/LedgerHQ/device-sdk-ts/commit/b1f9e00de477c5a390da6211ac15647bcbbcde4f), [`7b6c72d`](https://github.com/LedgerHQ/device-sdk-ts/commit/7b6c72df76ee2cf4dd90057c5270834f4aa177b6), [`44bb707`](https://github.com/LedgerHQ/device-sdk-ts/commit/44bb70728a15512ce08b3ec237c99ace74e0b0c4), [`ccfc20f`](https://github.com/LedgerHQ/device-sdk-ts/commit/ccfc20f8f8d831b1ad9f756c682775f0f7da7130), [`8a9cde5`](https://github.com/LedgerHQ/device-sdk-ts/commit/8a9cde5304edcda0ca1e06452d743f642affb54c), [`c7dc5c6`](https://github.com/LedgerHQ/device-sdk-ts/commit/c7dc5c63cfdd8f2bc429a694c8664de746a5fc30), [`4d969db`](https://github.com/LedgerHQ/device-sdk-ts/commit/4d969dbef608cc131bdbf4e06edd381f5c3dd591), [`212ce15`](https://github.com/LedgerHQ/device-sdk-ts/commit/212ce15c4d996576d32a302d843e821396a8ff2c), [`5927cce`](https://github.com/LedgerHQ/device-sdk-ts/commit/5927ccedb34f930103d6d46651abe28c3eeb35c3), [`d268b91`](https://github.com/LedgerHQ/device-sdk-ts/commit/d268b91ab063b58ab6c9497c14e05197f24a045f), [`c3c1f6b`](https://github.com/LedgerHQ/device-sdk-ts/commit/c3c1f6b0f264cd48ea0259a7b6e79c4a6597a87d)]:
  - @ledgerhq/device-management-kit@0.7.0
