# @ledgerhq/device-signer-kit-bitcoin-legacy

## 0.1.0

### Minor Changes

- [#2063](https://github.com/LedgerHQ/device-sdk-ts/pull/2063) [`a4c65f4`](https://github.com/LedgerHQ/device-sdk-ts/commit/a4c65f460c80d56caf2833b5d0c4de8790002a5d) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Start Bitcoin Cash transactions with the cashaddr P2 when "cashaddr" is in additionals

- [#2184](https://github.com/LedgerHQ/device-sdk-ts/pull/2184) [`3c9bc2e`](https://github.com/LedgerHQ/device-sdk-ts/commit/3c9bc2e37c50220af960bfaf8da8d92622c85aad) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add a Dash profile

- [#2241](https://github.com/LedgerHQ/device-sdk-ts/pull/2241) [`54008f3`](https://github.com/LedgerHQ/device-sdk-ts/commit/54008f397f3ec858e2b2204905068fde06b30a7e) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add a DigiByte profile

- [#2113](https://github.com/LedgerHQ/device-sdk-ts/pull/2113) [`6e40fe4`](https://github.com/LedgerHQ/device-sdk-ts/commit/6e40fe4024211d7249d33bb539a1170aeaa75904) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add a Horizen profile, and the extra data of previous transactions to their trusted inputs

- [#2063](https://github.com/LedgerHQ/device-sdk-ts/pull/2063) [`ca6a98d`](https://github.com/LedgerHQ/device-sdk-ts/commit/ca6a98d366142858274d96de70d87883447a5730) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add Bitcoin Cash and Bitcoin Gold profiles, signing with BIP143 and SIGHASH_FORKID

- [#1994](https://github.com/LedgerHQ/device-sdk-ts/pull/1994) [`ff5c17b`](https://github.com/LedgerHQ/device-sdk-ts/commit/ff5c17bfd52ef2793b3b25482d1e32210d32f420) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add get address, with the legacy, p2sh, bech32 and cashaddr formats, and a Litecoin profile

- [#2119](https://github.com/LedgerHQ/device-sdk-ts/pull/2119) [`cbdd4d7`](https://github.com/LedgerHQ/device-sdk-ts/commit/cbdd4d765c862a498182eafe46c89c523b218600) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add a Komodo profile, and the profile's transaction format (legacy, bip143 or sapling) in place of its bip143 flag

- [#2054](https://github.com/LedgerHQ/device-sdk-ts/pull/2054) [`b31e9fb`](https://github.com/LedgerHQ/device-sdk-ts/commit/b31e9fb8260bb54369c8a589bd95693489f0a032) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Sign transactions with SegWit inputs, native or P2SH-wrapped, with BIP143

- [#2029](https://github.com/LedgerHQ/device-sdk-ts/pull/2029) [`34e34fb`](https://github.com/LedgerHQ/device-sdk-ts/commit/34e34fb1288f464135fc51be3bdcba5b8b41810f) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add transaction signing without SegWit inputs, and a Dogecoin profile

- [#1992](https://github.com/LedgerHQ/device-sdk-ts/pull/1992) [`dbc55af`](https://github.com/LedgerHQ/device-sdk-ts/commit/dbc55afab10cd79e6df53fb75f54aa7f5a676ddb) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add the signer-btc-legacy skeleton: inversify module and tokens, generic error map and coin profile

- [#2000](https://github.com/LedgerHQ/device-sdk-ts/pull/2000) [`6751dc8`](https://github.com/LedgerHQ/device-sdk-ts/commit/6751dc86c96f599ca20ee6f6a5cf1dc31f8ed3e0) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add get extended public key, and the coin's xpub version to the profile

### Patch Changes

- [#2066](https://github.com/LedgerHQ/device-sdk-ts/pull/2066) [`c9653f1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c9653f1881baa8faa3c4cd60026d4c3fb83faae0) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Exclude test files from the published package

- Updated dependencies [[`c9653f1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c9653f1881baa8faa3c4cd60026d4c3fb83faae0), [`f98c233`](https://github.com/LedgerHQ/device-sdk-ts/commit/f98c2332184f840a49b412a7ead4d5b47a97b917)]:
  - @ledgerhq/signer-utils@1.3.1
  - @ledgerhq/device-management-kit@1.14.0
