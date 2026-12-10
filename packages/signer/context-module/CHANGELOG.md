# @ledgerhq/context-module

## 2.12.0

### Minor Changes

- [#2308](https://github.com/LedgerHQ/device-sdk-ts/pull/2308) [`35d1e9f`](https://github.com/LedgerHQ/device-sdk-ts/commit/35d1e9f8781618ee999676ae509936257ea797b6) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Read the source of the maps looked up by ERC-7730 fields, now required, and the oracles of calldata descriptors

- [#2286](https://github.com/LedgerHQ/device-sdk-ts/pull/2286) [`f28cc6a`](https://github.com/LedgerHQ/device-sdk-ts/commit/f28cc6a263c43fe428f451af57a7d35c3e7cb661) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Load the EIP-712 V2 descriptors of a typed message from CAL, keyed by its domain separator and the hash of its primary type, as the new EIP712 message info and field description contexts.

## 2.11.0

### Minor Changes

- [#1718](https://github.com/LedgerHQ/device-sdk-ts/pull/1718) [`db9083e`](https://github.com/LedgerHQ/device-sdk-ts/commit/db9083edf6104d2f0f5ec56111359682b3168974) Thanks [@mbertin-ledger](https://github.com/mbertin-ledger)! - Support ERC-7730 v2 maps in calldata descriptors: accept `map` values and return `ETHEREUM_MAP_ENTRY` contexts, along with the map references of each field. The calldata loader now only runs when `ETHEREUM_MAP_ENTRY` is among the expected types: update `@ledgerhq/device-signer-kit-ethereum` together with this package

- [#2220](https://github.com/LedgerHQ/device-sdk-ts/pull/2220) [`5f9f06e`](https://github.com/LedgerHQ/device-sdk-ts/commit/5f9f06ebb3aa7cd7b5a1ecdb89b09e209f544d63) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add setSignReporter to the context module builder so apps can plug in their own v2 sign reporter, like setBlindSigningReporter for v1.

- [#2221](https://github.com/LedgerHQ/device-sdk-ts/pull/2221) [`90029af`](https://github.com/LedgerHQ/device-sdk-ts/commit/90029afab912afc72275c31f51ba2d343b2e521c) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Deprecate the v1 blind signing reporter and turn it into a no-op: `setBlindSigningReporter`, the `customBlindSigningReporter` option, `ContextModule.report`, `DefaultBlindSigningReporter` and `HttpBlindSigningReporterDatasource` are kept for compatibility but send nothing, and the v1 implementation is removed. Use `setSignReporter` instead. The v1 API will be removed in the next major.

- [#1981](https://github.com/LedgerHQ/device-sdk-ts/pull/1981) [`5906edc`](https://github.com/LedgerHQ/device-sdk-ts/commit/5906edc769d71a13ec9c5545c1af95234bf05806) Thanks [@daniel-choinski-ledger](https://github.com/daniel-choinski-ledger)! - Expose the token account owner attested by Solana descriptors: `owner` on the `SOLANA_TOKEN_ACCOUNT_STATE` payload, and `tokenAccountOwner` on the `SOLANA_BASIC_TRUSTED_NAME` context.

### Patch Changes

- [#2251](https://github.com/LedgerHQ/device-sdk-ts/pull/2251) [`cc940b8`](https://github.com/LedgerHQ/device-sdk-ts/commit/cc940b8e988ac19ea357dc3c4222502975a1de06) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Accept the TOKEN param of calldata descriptor fields (ERC-7730 tokenTicker)

- [#2188](https://github.com/LedgerHQ/device-sdk-ts/pull/2188) [`64836fe`](https://github.com/LedgerHQ/device-sdk-ts/commit/64836fe4e2af2dd419baef9c8b3e1e027484fd64) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Replace deprecated `crypto-js` with `@noble/hashes` for the EIP-712 schema hash (output unchanged)

## 2.10.0

### Minor Changes

- [#2204](https://github.com/LedgerHQ/device-sdk-ts/pull/2204) [`58b8c3e`](https://github.com/LedgerHQ/device-sdk-ts/commit/58b8c3e4f869c9dc90521cb822890b5395336af9) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add the XRP chain with an MPT context loader that fetches the signed MPT descriptor from CAL and the COIN_META certificate

- [#2213](https://github.com/LedgerHQ/device-sdk-ts/pull/2213) [`cee0c78`](https://github.com/LedgerHQ/device-sdk-ts/commit/cee0c78e683c3e886f71a24d4afce1e6614228eb) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Carry the reset_scope view of a Solana account reset, plain or witnessed, so the signer can tell which accounts a witnessed scope names. A malformed view is dropped and the reset is kept

### Patch Changes

- Updated dependencies [[`3f3acd3`](https://github.com/LedgerHQ/device-sdk-ts/commit/3f3acd3dcdf83e975f83aea2e214419cec21df5a)]:
  - @ledgerhq/device-management-kit@1.13.0

## 2.9.0

### Minor Changes

- [#2163](https://github.com/LedgerHQ/device-sdk-ts/pull/2163) [`58b64fa`](https://github.com/LedgerHQ/device-sdk-ts/commit/58b64fa1e280d1e1496d03743b2d9886919c838b) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Attach the Ledger PKI certificate to ERC-20 token, external plugin, Uniswap token, NFT and plugin contexts, so the Ethereum app can verify them without its hardcoded keys. Breaking: `TokenContextLoader`, `NftContextLoader`, `NftContextFieldLoader`, `UniswapContextLoader` and `ExternalPluginContextLoader` now take a `PkiCertificateLoader` in their constructor. Their input now requires a `deviceModelId`, used to fetch the certificate: inputs without it are no longer handled.

- [#2160](https://github.com/LedgerHQ/device-sdk-ts/pull/2160) [`9568758`](https://github.com/LedgerHQ/device-sdk-ts/commit/95687582a071f25d5eeb362c561225c5d4d30a7c) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add the Solana gated-signing context to the Solana context types, so the Solana signer can provide it

- [#2159](https://github.com/LedgerHQ/device-sdk-ts/pull/2159) [`f645a5d`](https://github.com/LedgerHQ/device-sdk-ts/commit/f645a5d68cf21f333ad7acaaaa7ec39415d1e054) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add a Solana gated-signing loader: it fetches the gating descriptors of the programs a transaction calls and picks the one whose program and discriminator match a top-level instruction

### Patch Changes

- [#2066](https://github.com/LedgerHQ/device-sdk-ts/pull/2066) [`c9653f1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c9653f1881baa8faa3c4cd60026d4c3fb83faae0) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Exclude test files from the published package

- [#2158](https://github.com/LedgerHQ/device-sdk-ts/pull/2158) [`fe1e363`](https://github.com/LedgerHQ/device-sdk-ts/commit/fe1e363fcc36ba1462d9cf8b14a32a76582f1aed) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Move the gated-signing module to the multichain modules folder, so other chains can add their gated-signing loaders next to Ethereum's

- [#1998](https://github.com/LedgerHQ/device-sdk-ts/pull/1998) [`52e3862`](https://github.com/LedgerHQ/device-sdk-ts/commit/52e386221447e2068a6ef2f97b7098b109a5b993) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Cover Solana v1 transactions in the transaction-check and ALT loader tests

- Updated dependencies [[`0f1f603`](https://github.com/LedgerHQ/device-sdk-ts/commit/0f1f603dc354baa5742951445d60ee239deb173b)]:
  - @ledgerhq/device-management-kit@1.12.0

## 2.8.0

### Minor Changes

- [#2012](https://github.com/LedgerHQ/device-sdk-ts/pull/2012) [`d9d4089`](https://github.com/LedgerHQ/device-sdk-ts/commit/d9d4089ba0975e8b22d3c9b4e0a2ed3af3219987) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add a `SOLANA_BASIC_FLOW_RULE` context type and its loader to read the Solana basic-flow routing rules from the CAL `signing_route` tags, and cache `solana_programs` lookups briefly so a sign doesn't fetch the same program twice.

## 2.7.0

### Minor Changes

- [#1966](https://github.com/LedgerHQ/device-sdk-ts/pull/1966) [`ffd105c`](https://github.com/LedgerHQ/device-sdk-ts/commit/ffd105c2b1f271ab7203abff8ab56ab4f344439d) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Turn multichain sign reporter on

## 2.6.0

### Minor Changes

- [#1893](https://github.com/LedgerHQ/device-sdk-ts/pull/1893) [`1fe060e`](https://github.com/LedgerHQ/device-sdk-ts/commit/1fe060e78f76b03960c0a23c6bb93fa54cad8915) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add a Tron chain with a TRC10 token loader, resolving the token descriptor from the transaction alone

- [#1834](https://github.com/LedgerHQ/device-sdk-ts/pull/1834) [`f275d1e`](https://github.com/LedgerHQ/device-sdk-ts/commit/f275d1ea15dc3a4fd58379c47a5219b1f84967de) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Surface the Solana CAL instruction-descriptor fields the requirement builder was dropping: `hide_rules` and `owner_association`, plus `TOKEN_VALUE.FALLBACK_ACCOUNT` and `VALUE_FLOW_PORT.ACTIVE_WHEN` on the port shapes.

### Patch Changes

- [#1877](https://github.com/LedgerHQ/device-sdk-ts/pull/1877) [`ac41ccc`](https://github.com/LedgerHQ/device-sdk-ts/commit/ac41ccc40158ac1edd3493bf88a7d7c25f2c60b9) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Plumb ACCOUNT_RESET domain fields + TOKEN_ACCOUNT_STATE paths 2 & 5 + ALT for resets

- [#1886](https://github.com/LedgerHQ/device-sdk-ts/pull/1886) [`5030e85`](https://github.com/LedgerHQ/device-sdk-ts/commit/5030e85dea4f36a2307609dcabe20eee607f08ab) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add ACCOUNT_SCHEMA host pre-check for stale CAL descriptors

- [#1881](https://github.com/LedgerHQ/device-sdk-ts/pull/1881) [`c6a2056`](https://github.com/LedgerHQ/device-sdk-ts/commit/c6a205652ebb21f154b26f6dda2b22d7119ccbaa) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - nativePreBalance DTO + owner-without-mint warn for TOKEN_ACCOUNT_STATE

- Updated dependencies [[`f4a3bee`](https://github.com/LedgerHQ/device-sdk-ts/commit/f4a3beea6aa3c3764771fbb01caee16c0d2becb7), [`856461c`](https://github.com/LedgerHQ/device-sdk-ts/commit/856461cb582efdcb52ddd371797a646ee20264fe), [`acd0c05`](https://github.com/LedgerHQ/device-sdk-ts/commit/acd0c050d9fbf6f306cd4bf43ad3594272da6b20), [`762139e`](https://github.com/LedgerHQ/device-sdk-ts/commit/762139ee3348882aef30bc17a07328b697c9725f)]:
  - @ledgerhq/device-management-kit@1.9.1

## 2.5.0

### Minor Changes

- [#1791](https://github.com/LedgerHQ/device-sdk-ts/pull/1791) [`8bd6cf3`](https://github.com/LedgerHQ/device-sdk-ts/commit/8bd6cf3f2ed9b60ede2bce7193d24ac40c9c65ce) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add SignReporter module with v2 blind-sign API support. Moves BlindSigningModelId to shared/model/, extends BlindSignReason with UNRECOGNIZED_PROGRAM, and introduces signReport?() on ContextModule posting a three-layer payload to /v2/blind-signing-events.

### Patch Changes

- [#1796](https://github.com/LedgerHQ/device-sdk-ts/pull/1796) [`089b421`](https://github.com/LedgerHQ/device-sdk-ts/commit/089b421cd1d2e7d16d99cfaf145c1776522c5cfb) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add log in blind sign reporter

- [#1809](https://github.com/LedgerHQ/device-sdk-ts/pull/1809) [`a3de88a`](https://github.com/LedgerHQ/device-sdk-ts/commit/a3de88a7b6720729adec59294f9a793a1afcaff2) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - disable blind sign reporter v2

## 2.4.1

### Patch Changes

- [#1757](https://github.com/LedgerHQ/device-sdk-ts/pull/1757) [`6c6a845`](https://github.com/LedgerHQ/device-sdk-ts/commit/6c6a8459e76c3e5d009a08b2d88aa3085a5da07b) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add full instruction logging for Solana transactions

## 2.4.0

### Minor Changes

- [#1679](https://github.com/LedgerHQ/device-sdk-ts/pull/1679) [`5cea7e4`](https://github.com/LedgerHQ/device-sdk-ts/commit/5cea7e4f958a6cabb5604d7b03ec89245ca5b4a9) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add mintToId datasource for Solana token loader

- [#1736](https://github.com/LedgerHQ/device-sdk-ts/pull/1736) [`f69cebd`](https://github.com/LedgerHQ/device-sdk-ts/commit/f69cebdc2ec7ec76a231cb0f176625b39cbc8943) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Add `APEX` device model support to the clear-signing and transaction-check codec

### Patch Changes

- [#1736](https://github.com/LedgerHQ/device-sdk-ts/pull/1736) [`e6bbdd5`](https://github.com/LedgerHQ/device-sdk-ts/commit/e6bbdd55fbb96c2d9a45a2afbd64dd496eae439d) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Accept Solana instruction descriptors without `discriminator_hex`.

- [#1712](https://github.com/LedgerHQ/device-sdk-ts/pull/1712) [`0e942f4`](https://github.com/LedgerHQ/device-sdk-ts/commit/0e942f43b2a14f7eb482da5d418696dc493d17f7) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Forward cosigners for Solana txc

- Updated dependencies [[`f5b3738`](https://github.com/LedgerHQ/device-sdk-ts/commit/f5b3738b3ffca4d6ced75497f50b494777a9c073), [`e946c4f`](https://github.com/LedgerHQ/device-sdk-ts/commit/e946c4fddcc770b32f9cf95a84cf7047bf14a06f), [`72eb0a4`](https://github.com/LedgerHQ/device-sdk-ts/commit/72eb0a484a43ad9195afe059b406d6941aeb8c10), [`911eb1d`](https://github.com/LedgerHQ/device-sdk-ts/commit/911eb1d9945aecd1b0f323a802ad0585e36f8da4), [`79c2060`](https://github.com/LedgerHQ/device-sdk-ts/commit/79c2060dd9ddf9872a73c24518a7875bf03a3f61), [`9552e82`](https://github.com/LedgerHQ/device-sdk-ts/commit/9552e829121e9d428c49084136744152c08c0b1c), [`3c071ba`](https://github.com/LedgerHQ/device-sdk-ts/commit/3c071ba2023b1f35e8dc28e4e9d46a46c582b568), [`57ddf0b`](https://github.com/LedgerHQ/device-sdk-ts/commit/57ddf0ba8ac2503f92d1bfb9c8f936a7a402da4a), [`fadb5c2`](https://github.com/LedgerHQ/device-sdk-ts/commit/fadb5c24d1bb7ce588f2d26d6fbc5692f5b29e95), [`575457e`](https://github.com/LedgerHQ/device-sdk-ts/commit/575457e53cfd6d59e6a273b897d4262b18d1611b), [`37ba2fd`](https://github.com/LedgerHQ/device-sdk-ts/commit/37ba2fd5583ab6477442627f182c2d493858a3b0), [`221cb79`](https://github.com/LedgerHQ/device-sdk-ts/commit/221cb79340eee27b0364e27db2b80e7dfef1b163), [`3f2f0cd`](https://github.com/LedgerHQ/device-sdk-ts/commit/3f2f0cddb28cd4b5fb142e27e983ac59110e17f1), [`c7ce54e`](https://github.com/LedgerHQ/device-sdk-ts/commit/c7ce54e5658266d0c1c3d3d76a820f82b6cdcd0a), [`95e2ce0`](https://github.com/LedgerHQ/device-sdk-ts/commit/95e2ce06155042764ee2ea8a8a0a9edab4366da5), [`bbab1db`](https://github.com/LedgerHQ/device-sdk-ts/commit/bbab1dbb4704f89506d0780d2ce0a044992a31d6)]:
  - @ledgerhq/device-management-kit@1.8.0

## 2.3.1

### Patch Changes

- [#1669](https://github.com/LedgerHQ/device-sdk-ts/pull/1669) [`a10c22d`](https://github.com/LedgerHQ/device-sdk-ts/commit/a10c22da56656a1a7c65bfa26ba12501a9fa68cb) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Remove check from solana module

- [#1656](https://github.com/LedgerHQ/device-sdk-ts/pull/1656) [`6758ce2`](https://github.com/LedgerHQ/device-sdk-ts/commit/6758ce29b2f9ea28e038bc85545c3c5acba84a33) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Fix LiFi System Program Transfer descriptor selection

## 2.3.0

### Minor Changes

- [#1641](https://github.com/LedgerHQ/device-sdk-ts/pull/1641) [`6c3bc74`](https://github.com/LedgerHQ/device-sdk-ts/commit/6c3bc749971f13824b67489dadfc3c8c88e62ade) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Align Solana CAL instruction descriptors with the `solana_programs` spec and fetch the CALLDATA certificate for the instruction-info and enum-variant loaders

### Patch Changes

- [#1651](https://github.com/LedgerHQ/device-sdk-ts/pull/1651) [`b6479da`](https://github.com/LedgerHQ/device-sdk-ts/commit/b6479dab3d25481a7bddcb5312f9c2518cc4ceb7) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Update default CAL and transaction-checks endpoints to the Gravitee gateway URLs

## 2.2.0

### Minor Changes

- [#1604](https://github.com/LedgerHQ/device-sdk-ts/pull/1604) [`9c87a98`](https://github.com/LedgerHQ/device-sdk-ts/commit/9c87a983663f6bd534c209c6d9aa301dbbe4e36f) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Simplify solana basic clear sign flow

- [#1511](https://github.com/LedgerHQ/device-sdk-ts/pull/1511) [`f424b9e`](https://github.com/LedgerHQ/device-sdk-ts/commit/f424b9e3effa196e3dd7a17b889d9fbdf7004836) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add Solana clear-signing context loaders (ALT resolution, instruction info, enum variant, token info, token account state, trusted name) and shared certificate/result utilities.

- [#1581](https://github.com/LedgerHQ/device-sdk-ts/pull/1581) [`fef79ae`](https://github.com/LedgerHQ/device-sdk-ts/commit/fef79aeb6db3bf900cf449bc8402aadc50407a58) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Switch from hand-parsing signed TLV bytes to CAL's provided

- [#1571](https://github.com/LedgerHQ/device-sdk-ts/pull/1571) [`eba9c16`](https://github.com/LedgerHQ/device-sdk-ts/commit/eba9c161314306c1de73d6160c03e6f54e714184) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add support for generic clear sign providers

## 2.1.0

### Minor Changes

- [#1506](https://github.com/LedgerHQ/device-sdk-ts/pull/1506) [`4883a27`](https://github.com/LedgerHQ/device-sdk-ts/commit/4883a277615d2db18d3e885d42ef7a7c5d788482) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Improve observability of Ethereum gated signing context loaders: `GatedSigningContextLoader` and `GatedSigningTypedDataContextLoader` now emit a `debug` log with the resulting context types whenever a load succeeds, and a `warn` log with the underlying error messages whenever the direct gated descriptor lookup fails and the proxy fallback also fails, so transient backend issues become attributable instead of being swallowed into a generic context error count.

### Patch Changes

- [#1497](https://github.com/LedgerHQ/device-sdk-ts/pull/1497) [`5159b42`](https://github.com/LedgerHQ/device-sdk-ts/commit/5159b42fd33f25e5e595c58ced972df170bd925f) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Update default blind signing reporter URL to production endpoint `https://blind-signing.api.ledger.com`

- [#1499](https://github.com/LedgerHQ/device-sdk-ts/pull/1499) [`7c6c065`](https://github.com/LedgerHQ/device-sdk-ts/commit/7c6c06537912fb6c3f746ad75e6541846a07f399) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Remove CAL endpoint ref

- [#1502](https://github.com/LedgerHQ/device-sdk-ts/pull/1502) [`cf99116`](https://github.com/LedgerHQ/device-sdk-ts/commit/cf991169273d7bf271e37f11eb442e430316ce01) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Patch Solana web3check payload

- Updated dependencies [[`d26b6c4`](https://github.com/LedgerHQ/device-sdk-ts/commit/d26b6c4717eff4d1c9b4e0c7d197b438e15c010b)]:
  - @ledgerhq/device-management-kit@1.5.1

## 2.0.0

### Major Changes

- [#1471](https://github.com/LedgerHQ/device-sdk-ts/pull/1471) [`95d1bf8`](https://github.com/LedgerHQ/device-sdk-ts/commit/95d1bf8ea5a122dbb46573dea0b7fb315de8bbfb) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - New multichain support for context module introducing setChain build-time breaking change

### Patch Changes

- Updated dependencies [[`5da4263`](https://github.com/LedgerHQ/device-sdk-ts/commit/5da4263bf6fa73a5803663a8ba0745a7368d4e36)]:
  - @ledgerhq/device-management-kit@1.5.0

## 1.17.1

### Patch Changes

- [#1457](https://github.com/LedgerHQ/device-sdk-ts/pull/1457) [`c397e3a`](https://github.com/LedgerHQ/device-sdk-ts/commit/c397e3a1d3b8e77b7b2fcaf013db3f33e1ef2b28) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add a default network client factory so context-module data sources used outside of dependency injection keep the same headers without requiring callers to provide a client.

## 1.17.0

### Minor Changes

- [#1440](https://github.com/LedgerHQ/device-sdk-ts/pull/1440) [`c371e43`](https://github.com/LedgerHQ/device-sdk-ts/commit/c371e435f066346af656ffe8a0f5a2dcba26eee4) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add optional platform, appVersion, platformOS, platformVersion, liveAppContext and sessionId fields to BlindSigningReportParams to mirror BlindSigningEventDto, allowing consumers with a custom blind signing reporter to forward them end-to-end

- [#1416](https://github.com/LedgerHQ/device-sdk-ts/pull/1416) [`106a40f`](https://github.com/LedgerHQ/device-sdk-ts/commit/106a40f18f93d04b0eb2646e4b0f5af748df16d6) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Add AccountOwnership context loader for Concordium on-device address verification via trusted metadata service

- [#1434](https://github.com/LedgerHQ/device-sdk-ts/pull/1434) [`b473783`](https://github.com/LedgerHQ/device-sdk-ts/commit/b4737837cb50a260ff94b0745da3a288a1222999) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Split trusted metadata service errors for account ownership into `verification_failed` (HTTP 4xx) vs `service_unavailable` (network / 5xx / malformed), exposed via the new `AccountOwnershipError` class. Backend error message is now forwarded verbatim instead of swallowed.

### Patch Changes

- [#1334](https://github.com/LedgerHQ/device-sdk-ts/pull/1334) [`c428276`](https://github.com/LedgerHQ/device-sdk-ts/commit/c42827651315a343eee47061c9751d30c4c379b8) Thanks [@mbertin-ledger](https://github.com/mbertin-ledger)! - Replace axios with DmkNetworkClient across all HTTP data sources

- [#1439](https://github.com/LedgerHQ/device-sdk-ts/pull/1439) [`2d4950f`](https://github.com/LedgerHQ/device-sdk-ts/commit/2d4950f73e2fdb988c1d40a57f5813863457acf2) Thanks [@lysyi3m](https://github.com/lysyi3m)! - Classify account-ownership errors by numeric `.status`, so consumer-intercepted errors are handled the same as vanilla `AxiosError`.

- Updated dependencies [[`006b63d`](https://github.com/LedgerHQ/device-sdk-ts/commit/006b63da567101999284691e15ed4d49473540e7), [`36105c4`](https://github.com/LedgerHQ/device-sdk-ts/commit/36105c4b319e9be5983958bed4031efdddefca01), [`99734ee`](https://github.com/LedgerHQ/device-sdk-ts/commit/99734ee385bcf94aa5b1b38879cd0bc1a28fa031), [`fc8c132`](https://github.com/LedgerHQ/device-sdk-ts/commit/fc8c132c59e5e0aaa3a9c2563006c32f7093ba34), [`3a86e5c`](https://github.com/LedgerHQ/device-sdk-ts/commit/3a86e5c7d2b33c054344bb2ec79261cc49a2b919), [`c428276`](https://github.com/LedgerHQ/device-sdk-ts/commit/c42827651315a343eee47061c9751d30c4c379b8)]:
  - @ledgerhq/device-management-kit@1.3.0

## 1.16.0

### Minor Changes

- [#1398](https://github.com/LedgerHQ/device-sdk-ts/pull/1398) [`3a8cb57`](https://github.com/LedgerHQ/device-sdk-ts/commit/3a8cb572d8884d34af05cbe969dd883bcf1b5add) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add source configuration to ContextModuleBuilder for blind signing reports

- [#1392](https://github.com/LedgerHQ/device-sdk-ts/pull/1392) [`14774e0`](https://github.com/LedgerHQ/device-sdk-ts/commit/14774e003e2ac03077cc6e8978cb94c02d624f02) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Refactor ContextModuleConfig to only expose necessary configuration types publicly, keeping internal types like loader config private since they are not intended for external consumers

- [#1389](https://github.com/LedgerHQ/device-sdk-ts/pull/1389) [`1d58662`](https://github.com/LedgerHQ/device-sdk-ts/commit/1d586621b7a4a2ab6d3940aa6024abc2f6402c33) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add blind signing reporter domain service and plug it into the context module

## 1.15.0

### Minor Changes

- [#1326](https://github.com/LedgerHQ/device-sdk-ts/pull/1326) [`f42443c`](https://github.com/LedgerHQ/device-sdk-ts/commit/f42443c2fbbcef0d5a563a8ed3bee29e7579885d) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add gated signing module: GATED_SIGNING context type, certificate support, and loaders for gated descriptors (transactions and typed data). Used by signer-eth when app version supports gating (1.22.0+).

- [#1346](https://github.com/LedgerHQ/device-sdk-ts/pull/1346) [`5f5a61f`](https://github.com/LedgerHQ/device-sdk-ts/commit/5f5a61f06a13540fb013bf748fcc1a25ad16474d) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Edit solana CAL response and use Lifi loaders in context module

### Patch Changes

- Updated dependencies [[`a2fb7f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/a2fb7f83bc45e6c4c3fdacbd91f67d962960a595), [`0ffd62d`](https://github.com/LedgerHQ/device-sdk-ts/commit/0ffd62da50e41a6725cde92dd67ff73448a3ecb7), [`09b2291`](https://github.com/LedgerHQ/device-sdk-ts/commit/09b2291bd8883697788606465f0fe41929671b94), [`4dab467`](https://github.com/LedgerHQ/device-sdk-ts/commit/4dab467e3db460c4b47cf5ec38f72e65dcf86b49)]:
  - @ledgerhq/device-management-kit@1.2.0

## 1.14.1

### Patch Changes

- [`5574923`](https://github.com/LedgerHQ/device-sdk-ts/commit/55749232b5da67e5b9528f824b10eeb39e53519e) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Support eip712 clear signing when several descriptors are available

## 1.14.0

### Minor Changes

- [#1255](https://github.com/LedgerHQ/device-sdk-ts/pull/1255) [`4d4a890`](https://github.com/LedgerHQ/device-sdk-ts/commit/4d4a89011c3ec765b1de756fc4894df40e4cfa97) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add support for trusted name context in native transfers

### Patch Changes

- [#1281](https://github.com/LedgerHQ/device-sdk-ts/pull/1281) [`8be2767`](https://github.com/LedgerHQ/device-sdk-ts/commit/8be2767b8c46066151a594525f9c29db18313428) Thanks [@mbertin-ledger](https://github.com/mbertin-ledger)! - Fix dynamic network descriptor lookup to use lowercase device model ids.

- [#1286](https://github.com/LedgerHQ/device-sdk-ts/pull/1286) [`8e17253`](https://github.com/LedgerHQ/device-sdk-ts/commit/8e17253324ce604ca58e01717b1360243ba8f9aa) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Make `loggerFactory` optional in `ContextModuleConstructorArgs`

- [#1285](https://github.com/LedgerHQ/device-sdk-ts/pull/1285) [`958dab7`](https://github.com/LedgerHQ/device-sdk-ts/commit/958dab7762604749a8d2faaef4ebae6af1951ddb) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Export DEFAULT_CONFIG for external use

- Updated dependencies [[`974e0f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/974e0f8789d711e3be8966d4b19f3128bf70bb28), [`974e0f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/974e0f8789d711e3be8966d4b19f3128bf70bb28), [`c97b5c0`](https://github.com/LedgerHQ/device-sdk-ts/commit/c97b5c08f7d096e8c2a1c1ec8140fe47379d6289), [`b63acfa`](https://github.com/LedgerHQ/device-sdk-ts/commit/b63acfad259df50e824b8eab08d305eed1b0f888), [`0031856`](https://github.com/LedgerHQ/device-sdk-ts/commit/0031856a68ad10a461bbefe43d134a897c736ef2), [`80f7372`](https://github.com/LedgerHQ/device-sdk-ts/commit/80f737276d5e9a3cda58e548f454fa2114384efd), [`974e0f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/974e0f8789d711e3be8966d4b19f3128bf70bb28)]:
  - @ledgerhq/device-management-kit@1.1.0

## 1.13.0

### Minor Changes

- [#1245](https://github.com/LedgerHQ/device-sdk-ts/pull/1245) [`1c5b7e6`](https://github.com/LedgerHQ/device-sdk-ts/commit/1c5b7e65c53aba67d7aa49b03818ecad837e83f2) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add `setTrustedNameDataSource()` method to `ContextModuleBuilder` allowing external users to inject a custom `TrustedNameDataSource` implementation.

- [#1252](https://github.com/LedgerHQ/device-sdk-ts/pull/1252) [`777f003`](https://github.com/LedgerHQ/device-sdk-ts/commit/777f003715cd863b0e4630b132a9e8583276608a) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add logs to ETH loaders

### Patch Changes

- [#1256](https://github.com/LedgerHQ/device-sdk-ts/pull/1256) [`1b0c772`](https://github.com/LedgerHQ/device-sdk-ts/commit/1b0c772f186359790f35bfcb151eb38b37a3b0fe) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Polish loggers

- Updated dependencies [[`b2c8d80`](https://github.com/LedgerHQ/device-sdk-ts/commit/b2c8d8010d9788715a27d15c54d2cacbf9491b87), [`9b50644`](https://github.com/LedgerHQ/device-sdk-ts/commit/9b506446ed469adb332b73ab847d2dd7406c366c)]:
  - @ledgerhq/device-management-kit@1.0.1

## 1.12.0

### Minor Changes

- [#1179](https://github.com/LedgerHQ/device-sdk-ts/pull/1179) [`0f098cf`](https://github.com/LedgerHQ/device-sdk-ts/commit/0f098cf60e95c91cb1a7b0bd5c13563548bea7a6) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add logger in context module and solana loaders

### Patch Changes

- [#1216](https://github.com/LedgerHQ/device-sdk-ts/pull/1216) [`7bf9a04`](https://github.com/LedgerHQ/device-sdk-ts/commit/7bf9a042c4ea37fdf0cc2af6c5c832ad62a7b1b1) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Rename NullLoggerFactory to NullLoggerPublisherService

- Updated dependencies [[`df480c2`](https://github.com/LedgerHQ/device-sdk-ts/commit/df480c2072cdc6e9a0865bf1e92a2950be04c0a8), [`f4da0a6`](https://github.com/LedgerHQ/device-sdk-ts/commit/f4da0a66cd530c811af595cb91ac0c11370862f0), [`52fe14e`](https://github.com/LedgerHQ/device-sdk-ts/commit/52fe14e0698ab32e84014bae4a92e5d85e961f88)]:
  - @ledgerhq/device-management-kit@1.0.0

## 1.11.1

### Patch Changes

- [#1181](https://github.com/LedgerHQ/device-sdk-ts/pull/1181) [`044b764`](https://github.com/LedgerHQ/device-sdk-ts/commit/044b764dba7d0b7e6948a8f2de0c7c5ca7373f72) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Bump patch versions to use ^ instead of \* to avoid duplication in LW and prepare a release

- Updated dependencies [[`b550c02`](https://github.com/LedgerHQ/device-sdk-ts/commit/b550c02bff4ec5cf99d76ee362697bccedc88120)]:
  - @ledgerhq/device-management-kit@0.13.0

## 1.11.0

### Minor Changes

- [#1138](https://github.com/LedgerHQ/device-sdk-ts/pull/1138) [`c79bce9`](https://github.com/LedgerHQ/device-sdk-ts/commit/c79bce92fd0832bbe405e3ef5b452efb6a448a51) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add support to LiFi in Solana signer

- [#1138](https://github.com/LedgerHQ/device-sdk-ts/pull/1138) [`29d4c1c`](https://github.com/LedgerHQ/device-sdk-ts/commit/29d4c1cafdfe3f365fe90d685bdd3a5bdf87db61) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Fix sign Transaction descriptors bug

- [#1138](https://github.com/LedgerHQ/device-sdk-ts/pull/1138) [`c723a92`](https://github.com/LedgerHQ/device-sdk-ts/commit/c723a9254ab4f243047602702e762759bc8d03c4) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Refactor ClearSignContext type and added new SolanaContextType in ContextModule

### Patch Changes

- Updated dependencies [[`eb243bb`](https://github.com/LedgerHQ/device-sdk-ts/commit/eb243bb343ae5f6434c0c33147f9d11b79c8c3ea)]:
  - @ledgerhq/device-management-kit@0.11.2

## 1.10.0

### Minor Changes

- [#1070](https://github.com/LedgerHQ/device-sdk-ts/pull/1070) [`2b17ba8`](https://github.com/LedgerHQ/device-sdk-ts/commit/2b17ba859b26af3dea824d7a737095f85c4a503d) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Replace legacy web3check loader by generic transaction check loader

### Patch Changes

- Updated dependencies [[`5fdf5c9`](https://github.com/LedgerHQ/device-sdk-ts/commit/5fdf5c9fcb52c249fecf35bea8db2b451ac3e3fa), [`ebd44c2`](https://github.com/LedgerHQ/device-sdk-ts/commit/ebd44c2690ec578410f69b148179268eeb34db65)]:
  - @ledgerhq/device-management-kit@0.10.0

## 1.9.0

### Minor Changes

- [#1079](https://github.com/LedgerHQ/device-sdk-ts/pull/1079) [`1fe7a10`](https://github.com/LedgerHQ/device-sdk-ts/commit/1fe7a10f2ea93793ad9125c657ec888c04226335) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add Safe Address loader

### Patch Changes

- [#1072](https://github.com/LedgerHQ/device-sdk-ts/pull/1072) [`c8bb7a3`](https://github.com/LedgerHQ/device-sdk-ts/commit/c8bb7a39202206bffcd82190fa9e3074e9663dde) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Fix token loader for prefixed loaders

- Updated dependencies [[`9aea690`](https://github.com/LedgerHQ/device-sdk-ts/commit/9aea690da8dc1b51fd2827d40bbdbfb4541545bd), [`4feb921`](https://github.com/LedgerHQ/device-sdk-ts/commit/4feb9217d67f6981b3a8e58ab51526d0a961a5b1), [`1fe7a10`](https://github.com/LedgerHQ/device-sdk-ts/commit/1fe7a10f2ea93793ad9125c657ec888c04226335)]:
  - @ledgerhq/device-management-kit@0.9.2

## 1.8.1

### Patch Changes

- [#1050](https://github.com/LedgerHQ/device-sdk-ts/pull/1050) [`95740df`](https://github.com/LedgerHQ/device-sdk-ts/commit/95740dfe0a475ce4540183594df630dfa3172e00) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Fetch Uniswap plugin descriptor from the CAL

## 1.8.0

### Minor Changes

- [#1032](https://github.com/LedgerHQ/device-sdk-ts/pull/1032) [`bd6ab6e`](https://github.com/LedgerHQ/device-sdk-ts/commit/bd6ab6e984de8fdcf92157257cae54d34028f317) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add safe proxy datasource

- [#1011](https://github.com/LedgerHQ/device-sdk-ts/pull/1011) [`a995e7f`](https://github.com/LedgerHQ/device-sdk-ts/commit/a995e7fb79bc086593c8ecdb60b0e9792c6f3329) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add LoadField and ContextFieldLoader interface

- [#1037](https://github.com/LedgerHQ/device-sdk-ts/pull/1037) [`38d944a`](https://github.com/LedgerHQ/device-sdk-ts/commit/38d944a222d1a0215b471b41434c0ad6323f5f5c) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add token calldata datasource

- [#1016](https://github.com/LedgerHQ/device-sdk-ts/pull/1016) [`3f276b7`](https://github.com/LedgerHQ/device-sdk-ts/commit/3f276b7a29dad38f533768382c5363466e40f26c) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Add support for calldata in eip712 messages

- [#1032](https://github.com/LedgerHQ/device-sdk-ts/pull/1032) [`bd6ab6e`](https://github.com/LedgerHQ/device-sdk-ts/commit/bd6ab6e984de8fdcf92157257cae54d34028f317) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Improve context module getField interface to be more generic

### Patch Changes

- [#1043](https://github.com/LedgerHQ/device-sdk-ts/pull/1043) [`8bead0b`](https://github.com/LedgerHQ/device-sdk-ts/commit/8bead0b3024cd0f6c3bb0f3cb0101eddae15aa38) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Fix proxy certificate for typed data

- [#1038](https://github.com/LedgerHQ/device-sdk-ts/pull/1038) [`69c7624`](https://github.com/LedgerHQ/device-sdk-ts/commit/69c7624ae5dbe4d64813c212e41c2fcc1ee7a12e) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add expectedTypes filtering when loading contexts

- [#1037](https://github.com/LedgerHQ/device-sdk-ts/pull/1037) [`38d944a`](https://github.com/LedgerHQ/device-sdk-ts/commit/38d944a222d1a0215b471b41434c0ad6323f5f5c) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Rename transaction folder to calldata

- [#1044](https://github.com/LedgerHQ/device-sdk-ts/pull/1044) [`fc1b077`](https://github.com/LedgerHQ/device-sdk-ts/commit/fc1b07775331a57feb5d0be2057c9e91dacedf8b) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Retrieve certificate for trusted names

- [#951](https://github.com/LedgerHQ/device-sdk-ts/pull/951) [`4489468`](https://github.com/LedgerHQ/device-sdk-ts/commit/448946814bbeaf4e150ef7d9e8148e506a6593fb) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add ClearSignContextReferenceType to differenciate clear signing type with reference type

- [#951](https://github.com/LedgerHQ/device-sdk-ts/pull/951) [`4489468`](https://github.com/LedgerHQ/device-sdk-ts/commit/448946814bbeaf4e150ef7d9e8148e506a6593fb) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add CALLDATA descriptor support

- [#1027](https://github.com/LedgerHQ/device-sdk-ts/pull/1027) [`0c9bdc7`](https://github.com/LedgerHQ/device-sdk-ts/commit/0c9bdc73b34b3a9743b37d79f41b54cce5740578) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Use contexts from contract before resolved proxy

- [#1042](https://github.com/LedgerHQ/device-sdk-ts/pull/1042) [`0d9c02a`](https://github.com/LedgerHQ/device-sdk-ts/commit/0d9c02adf384370e57b540e9bba61b57db91ef39) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Get the correct certificate for Safe proxies

## 1.7.0

### Minor Changes

- [#976](https://github.com/LedgerHQ/device-sdk-ts/pull/976) [`566b876`](https://github.com/LedgerHQ/device-sdk-ts/commit/566b876f769c72ee870c590408fa85892d86909f) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Fix cert address on solana signTransaction

### Patch Changes

- [#997](https://github.com/LedgerHQ/device-sdk-ts/pull/997) [`be15e40`](https://github.com/LedgerHQ/device-sdk-ts/commit/be15e405f18e57afaabe736bd74dce9a4fe710d2) Thanks [@mbertin-ledger](https://github.com/mbertin-ledger)! - Fix clear signing issue with LNS

- [#908](https://github.com/LedgerHQ/device-sdk-ts/pull/908) [`a3ac864`](https://github.com/LedgerHQ/device-sdk-ts/commit/a3ac864f9262cc4f1a02c4cf3bf63c8cdce06207) Thanks [@tom-tochito](https://github.com/tom-tochito)! - Add dynamic network support

- [#963](https://github.com/LedgerHQ/device-sdk-ts/pull/963) [`2aba89b`](https://github.com/LedgerHQ/device-sdk-ts/commit/2aba89b0ef9d50159162922427f2ddb0d7081e15) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add proxy support

- Updated dependencies [[`a6a6e31`](https://github.com/LedgerHQ/device-sdk-ts/commit/a6a6e316705cd8754474991a8f0753064ba66bd9), [`4337fdd`](https://github.com/LedgerHQ/device-sdk-ts/commit/4337fdd960531554935daf8c5c4f84d8f4973f7d), [`b1d8e58`](https://github.com/LedgerHQ/device-sdk-ts/commit/b1d8e58de5f513bad5eb8eb8f804fc2cbeeb4c17), [`0cd8a18`](https://github.com/LedgerHQ/device-sdk-ts/commit/0cd8a18fa676a7d8e6ed950fd3a12c43f6532402)]:
  - @ledgerhq/device-management-kit@0.9.0

## 1.6.0

### Minor Changes

- [#938](https://github.com/LedgerHQ/device-sdk-ts/pull/938) [`a3ba9e5`](https://github.com/LedgerHQ/device-sdk-ts/commit/a3ba9e5b40a437669b32a00bc6150231c04381c3) Thanks [@mbertin-ledger](https://github.com/mbertin-ledger)! - Add Gating for clear signing

- [#879](https://github.com/LedgerHQ/device-sdk-ts/pull/879) [`f4d73bf`](https://github.com/LedgerHQ/device-sdk-ts/commit/f4d73bf3dd94327fa5d8469cd7a981a7595bc0ca) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add Solana SPL support

- [#897](https://github.com/LedgerHQ/device-sdk-ts/pull/897) [`265e902`](https://github.com/LedgerHQ/device-sdk-ts/commit/265e902f22cb647a2dd5ea2e5b789480afd2bd17) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add proxy metadata datasource, updated builder api config method to improve clarity

### Patch Changes

- [#959](https://github.com/LedgerHQ/device-sdk-ts/pull/959) [`23f08d8`](https://github.com/LedgerHQ/device-sdk-ts/commit/23f08d8e4947d34ce839238628590b0431b07b5e) Thanks [@mbertin-ledger](https://github.com/mbertin-ledger)! - Fix NFT url used and so fix clear signing for NFT transactions

- [#943](https://github.com/LedgerHQ/device-sdk-ts/pull/943) [`5c1178c`](https://github.com/LedgerHQ/device-sdk-ts/commit/5c1178cb1e191d1c98bea352879da01e11762612) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Populate subset with values and selector

- Updated dependencies [[`62486e7`](https://github.com/LedgerHQ/device-sdk-ts/commit/62486e7c92998afd0831f19192c8a8dd1bb8d10e), [`090a3ab`](https://github.com/LedgerHQ/device-sdk-ts/commit/090a3ab350f3341b4222971a003738836e635e28), [`efac23f`](https://github.com/LedgerHQ/device-sdk-ts/commit/efac23fc8164d23d27713f30e40e575693d536d4), [`b164403`](https://github.com/LedgerHQ/device-sdk-ts/commit/b16440340617576b0fe4e0db9d8d345a7f37e5cd), [`2a047a8`](https://github.com/LedgerHQ/device-sdk-ts/commit/2a047a8c2eb23a6c3833eeb42e35a43f902f9a8a), [`40bfafc`](https://github.com/LedgerHQ/device-sdk-ts/commit/40bfafcb467723c1364b149e336bc7450d8cf376), [`0df32be`](https://github.com/LedgerHQ/device-sdk-ts/commit/0df32bef22cbfab7bfde2ee5341225b19147543f), [`d090358`](https://github.com/LedgerHQ/device-sdk-ts/commit/d0903582af8a6f0a2df35dcef7b457f3f730a0f4), [`f1c1949`](https://github.com/LedgerHQ/device-sdk-ts/commit/f1c1949d288cee1369a34978c6e13b1be99e8712), [`ccbf2ef`](https://github.com/LedgerHQ/device-sdk-ts/commit/ccbf2ef37d5d8831711f5e995d25d4697cf250ab)]:
  - @ledgerhq/device-management-kit@0.8.0

## 1.4.0

### Minor Changes

- [#807](https://github.com/LedgerHQ/device-sdk-ts/pull/807) [`8e0d9ba`](https://github.com/LedgerHQ/device-sdk-ts/commit/8e0d9ba3b18c101edbe40b00f8f011812dc081d4) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add origin token for transaction checks call

### Patch Changes

- Updated dependencies [[`f0fea54`](https://github.com/LedgerHQ/device-sdk-ts/commit/f0fea54800fd17ed9fb4bd8c24703a6f543ea669), [`34f8afb`](https://github.com/LedgerHQ/device-sdk-ts/commit/34f8afb5060dafde21dc42d9bc86d4571543ea77), [`b1f9e00`](https://github.com/LedgerHQ/device-sdk-ts/commit/b1f9e00de477c5a390da6211ac15647bcbbcde4f), [`7b6c72d`](https://github.com/LedgerHQ/device-sdk-ts/commit/7b6c72df76ee2cf4dd90057c5270834f4aa177b6), [`44bb707`](https://github.com/LedgerHQ/device-sdk-ts/commit/44bb70728a15512ce08b3ec237c99ace74e0b0c4), [`ccfc20f`](https://github.com/LedgerHQ/device-sdk-ts/commit/ccfc20f8f8d831b1ad9f756c682775f0f7da7130), [`8a9cde5`](https://github.com/LedgerHQ/device-sdk-ts/commit/8a9cde5304edcda0ca1e06452d743f642affb54c), [`c7dc5c6`](https://github.com/LedgerHQ/device-sdk-ts/commit/c7dc5c63cfdd8f2bc429a694c8664de746a5fc30), [`4d969db`](https://github.com/LedgerHQ/device-sdk-ts/commit/4d969dbef608cc131bdbf4e06edd381f5c3dd591), [`212ce15`](https://github.com/LedgerHQ/device-sdk-ts/commit/212ce15c4d996576d32a302d843e821396a8ff2c), [`5927cce`](https://github.com/LedgerHQ/device-sdk-ts/commit/5927ccedb34f930103d6d46651abe28c3eeb35c3), [`d268b91`](https://github.com/LedgerHQ/device-sdk-ts/commit/d268b91ab063b58ab6c9497c14e05197f24a045f), [`c3c1f6b`](https://github.com/LedgerHQ/device-sdk-ts/commit/c3c1f6b0f264cd48ea0259a7b6e79c4a6597a87d)]:
  - @ledgerhq/device-management-kit@0.7.0

## 1.3.1

### Patch Changes

- [#743](https://github.com/LedgerHQ/device-sdk-ts/pull/743) [`42d675f`](https://github.com/LedgerHQ/device-sdk-ts/commit/42d675f9f9be9a83c1f9b682a5bd182711feaae5) Thanks [@aussedatlo](https://github.com/aussedatlo)! - update transaction check backend url

- Updated dependencies [[`e3d6744`](https://github.com/LedgerHQ/device-sdk-ts/commit/e3d6744336d45840a9715e48c319cdf4ce77bb4f), [`da9d303`](https://github.com/LedgerHQ/device-sdk-ts/commit/da9d303e53790159e6d22f3f366f71314eef5752), [`d93a602`](https://github.com/LedgerHQ/device-sdk-ts/commit/d93a602d1ee161d6d8da4e0e40690a4273a813e0), [`29242d5`](https://github.com/LedgerHQ/device-sdk-ts/commit/29242d51c79d9043c3a6160d897b4938f044b7c4)]:
  - @ledgerhq/device-management-kit@0.7.0

## 1.3.0

### Minor Changes

- [#656](https://github.com/LedgerHQ/device-sdk-ts/pull/656) [`0f02334`](https://github.com/LedgerHQ/device-sdk-ts/commit/0f02334cf402f140bfe4166def7ff1a97774a636) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add web3checks loader

### Patch Changes

- Updated dependencies [[`06084eb`](https://github.com/LedgerHQ/device-sdk-ts/commit/06084ebebda43b039ad591607634474bc345a09c), [`7bbba9f`](https://github.com/LedgerHQ/device-sdk-ts/commit/7bbba9fe7112e351654765e67dbfc4d082711b0c), [`6b821aa`](https://github.com/LedgerHQ/device-sdk-ts/commit/6b821aa84936472fd74c32dd226323db005f39aa), [`814d452`](https://github.com/LedgerHQ/device-sdk-ts/commit/814d452170395337554d27ba9aaa84f96f9bee6f), [`61b17b3`](https://github.com/LedgerHQ/device-sdk-ts/commit/61b17b3df1946b0f3f9370d7bacc243fdfd7880c)]:
  - @ledgerhq/device-management-kit@0.6.2

## 1.2.0

### Minor Changes

- [#675](https://github.com/LedgerHQ/device-sdk-ts/pull/675) [`70b7d2c`](https://github.com/LedgerHQ/device-sdk-ts/commit/70b7d2c6fe4ebfcf72b52d050db9f3f113deaef3) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add uniswap loader

- [#645](https://github.com/LedgerHQ/device-sdk-ts/pull/645) [`f53bd4a`](https://github.com/LedgerHQ/device-sdk-ts/commit/f53bd4a2ce7deff3117965957c33bc0ee0789e98) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Return certificates in transaction context

### Patch Changes

- [#546](https://github.com/LedgerHQ/device-sdk-ts/pull/546) [`8eb2622`](https://github.com/LedgerHQ/device-sdk-ts/commit/8eb26229ad3b12b6b42e154b61dcb199bd36caa4) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add generic parser enums support

- [#563](https://github.com/LedgerHQ/device-sdk-ts/pull/563) [`62d0721`](https://github.com/LedgerHQ/device-sdk-ts/commit/62d0721256db88faa6d7155a3e2445d7c80219fa) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Iterate on transaction calldata to avoid empty object

- [#573](https://github.com/LedgerHQ/device-sdk-ts/pull/573) [`fb54a15`](https://github.com/LedgerHQ/device-sdk-ts/commit/fb54a15f64fda2b4f6812cd2ec820728dbcef1c4) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add eip7730 constant support

- [#645](https://github.com/LedgerHQ/device-sdk-ts/pull/645) [`f53bd4a`](https://github.com/LedgerHQ/device-sdk-ts/commit/f53bd4a2ce7deff3117965957c33bc0ee0789e98) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add PkiCertificateLoader

- [#609](https://github.com/LedgerHQ/device-sdk-ts/pull/609) [`5aaf664`](https://github.com/LedgerHQ/device-sdk-ts/commit/5aaf664c9edfcca5ddb0cb9bdc97eed1e3b89cca) Thanks [@aussedatlo](https://github.com/aussedatlo)! - challenge is optional for loading context

- [#545](https://github.com/LedgerHQ/device-sdk-ts/pull/545) [`e695ae3`](https://github.com/LedgerHQ/device-sdk-ts/commit/e695ae3bffca7c3cde5499582aa0aa370d201314) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Align array element with slice parameters

- Updated dependencies [[`90e20e7`](https://github.com/LedgerHQ/device-sdk-ts/commit/90e20e74422b1c178cf82c459ad32e2bff6221da), [`5c4a2d6`](https://github.com/LedgerHQ/device-sdk-ts/commit/5c4a2d624a4196f62051514ec211dca4c618023e), [`3c202be`](https://github.com/LedgerHQ/device-sdk-ts/commit/3c202be9cbd5e85eefbe4298d0f66adc8d239f8f), [`060fe45`](https://github.com/LedgerHQ/device-sdk-ts/commit/060fe45e60fd58b792f3cc1c9c4313415ef729ee), [`2f952cc`](https://github.com/LedgerHQ/device-sdk-ts/commit/2f952cc68ab37b49a04d1219f90b0e60d4fd0726), [`1364525`](https://github.com/LedgerHQ/device-sdk-ts/commit/1364525e1092b69700e83819d00df1222dc32dc1)]:
  - @ledgerhq/device-management-kit@0.6.1

## 1.1.0

### Minor Changes

- [#493](https://github.com/LedgerHQ/device-sdk-ts/pull/493) [`07c575d`](https://github.com/LedgerHQ/device-sdk-ts/commit/07c575d44361c53d4d6c0e73a1eb61a43d2ed8d4) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Implement generic transaction context loader

- [#513](https://github.com/LedgerHQ/device-sdk-ts/pull/513) [`fa9c3d6`](https://github.com/LedgerHQ/device-sdk-ts/commit/fa9c3d61735f7c2aaf2d00a878eeba7ece16078a) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Implement transaction fields loader

- [#526](https://github.com/LedgerHQ/device-sdk-ts/pull/526) [`3b69436`](https://github.com/LedgerHQ/device-sdk-ts/commit/3b6943633e8b076a998db39ed92b753a6e5d3309) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Rework context module builder

### Patch Changes

- [#506](https://github.com/LedgerHQ/device-sdk-ts/pull/506) [`5085f6d`](https://github.com/LedgerHQ/device-sdk-ts/commit/5085f6dd397b5800849e34f593e71fd9c61c0e40) Thanks [@valpinkman](https://github.com/valpinkman)! - Add ProvideTransactionGenericContext Task

- [#506](https://github.com/LedgerHQ/device-sdk-ts/pull/506) [`5085f6d`](https://github.com/LedgerHQ/device-sdk-ts/commit/5085f6dd397b5800849e34f593e71fd9c61c0e40) Thanks [@valpinkman](https://github.com/valpinkman)! - Update license to Apache-2.0

- [#506](https://github.com/LedgerHQ/device-sdk-ts/pull/506) [`5085f6d`](https://github.com/LedgerHQ/device-sdk-ts/commit/5085f6dd397b5800849e34f593e71fd9c61c0e40) Thanks [@valpinkman](https://github.com/valpinkman)! - Use esbuild to build libraries

- [#397](https://github.com/LedgerHQ/device-sdk-ts/pull/397) [`637fe6c`](https://github.com/LedgerHQ/device-sdk-ts/commit/637fe6c3e8cee434925f4347a602648abd6aee69) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Fix CAL test signatures for EIP712

- [#506](https://github.com/LedgerHQ/device-sdk-ts/pull/506) [`5085f6d`](https://github.com/LedgerHQ/device-sdk-ts/commit/5085f6dd397b5800849e34f593e71fd9c61c0e40) Thanks [@valpinkman](https://github.com/valpinkman)! - Use type keyword when importing type

## 1.0.0

### Minor Changes

- [#333](https://github.com/LedgerHQ/device-sdk-ts/pull/333) [`1f00159`](https://github.com/LedgerHQ/device-sdk-ts/commit/1f0015938e74f6823728cdc8569fe8997c0a7a2c) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Make context-module public

- [#354](https://github.com/LedgerHQ/device-sdk-ts/pull/354) [`ec65c15`](https://github.com/LedgerHQ/device-sdk-ts/commit/ec65c15f37fde4bd7982512d65ca2e174c2370ba) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add context module configuration for cal endpoint/mode

- [#203](https://github.com/LedgerHQ/device-sdk-ts/pull/203) [`efe5167`](https://github.com/LedgerHQ/device-sdk-ts/commit/efe51677c3adcd858c497c2ae48061c9cb2ec460) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Bump ethers to v6.13.2

### Patch Changes

- [#376](https://github.com/LedgerHQ/device-sdk-ts/pull/376) [`e8ddd2f`](https://github.com/LedgerHQ/device-sdk-ts/commit/e8ddd2f59e993e8a1ecd3798ee4b5a9208bf3a06) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Fix 1inch external plugin clear signing

- [#367](https://github.com/LedgerHQ/device-sdk-ts/pull/367) [`d89e529`](https://github.com/LedgerHQ/device-sdk-ts/commit/d89e529ea0e6948ffe182457cf37ce36fca08f10) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Use descriptors_eip712 instead of eip712_signatures

- [#380](https://github.com/LedgerHQ/device-sdk-ts/pull/380) [`b9b1d1a`](https://github.com/LedgerHQ/device-sdk-ts/commit/b9b1d1a7a426426d62ca16162e195fc83823e922) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add branch ref support for cal service

- [`5e224ba`](https://github.com/LedgerHQ/device-sdk-ts/commit/5e224ba475f7fefa8df14d0aad325bc9f9636f57) Thanks [@valpinkman](https://github.com/valpinkman)! - Rename packages

- [#216](https://github.com/LedgerHQ/device-sdk-ts/pull/216) [`16b84b0`](https://github.com/LedgerHQ/device-sdk-ts/commit/16b84b04413ad9602f1dad6b8229d8d0afec185b) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Improve code visibility and update command implementations

- [#170](https://github.com/LedgerHQ/device-sdk-ts/pull/170) [`e073436`](https://github.com/LedgerHQ/device-sdk-ts/commit/e0734365a2cedc79aa7786038d5f47880fba4319) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Update readme file

- [#159](https://github.com/LedgerHQ/device-sdk-ts/pull/159) [`861f9c5`](https://github.com/LedgerHQ/device-sdk-ts/commit/861f9c56b7b10034df156e369400dfd614b545f1) Thanks [@aussedatlo](https://github.com/aussedatlo)! - add HexaString to handle `0x${string}` type

- Updated dependencies [[`899d151`](https://github.com/LedgerHQ/device-sdk-ts/commit/899d15152c2cf67b19cb6ca83dc1fbbd0e79ae27), [`af2f0e6`](https://github.com/LedgerHQ/device-sdk-ts/commit/af2f0e61f370fd4728ebec2daa60599997859f05), [`ea615d7`](https://github.com/LedgerHQ/device-sdk-ts/commit/ea615d7e75667cab30a3107bf9032edae48867fa), [`41892b3`](https://github.com/LedgerHQ/device-sdk-ts/commit/41892b3dbd27c71b091d4c8203286702a81f380b), [`c6822ba`](https://github.com/LedgerHQ/device-sdk-ts/commit/c6822ba275946200333a8e64f240bf52c62e649c), [`0ef0626`](https://github.com/LedgerHQ/device-sdk-ts/commit/0ef06260b4cf87c3cb41fe2819e8efd849b2f336), [`f708627`](https://github.com/LedgerHQ/device-sdk-ts/commit/f708627965617b40951016448b8f90d71c19a2f8), [`5e224ba`](https://github.com/LedgerHQ/device-sdk-ts/commit/5e224ba475f7fefa8df14d0aad325bc9f9636f57), [`d9e0164`](https://github.com/LedgerHQ/device-sdk-ts/commit/d9e0164d69bede69269d0989c24a8631b9a0875d), [`3b59289`](https://github.com/LedgerHQ/device-sdk-ts/commit/3b592899168ecedfa3698041b77e09764c1cf4d7), [`a25f529`](https://github.com/LedgerHQ/device-sdk-ts/commit/a25f529ed08206d38d00026a3589bbbaa21075bc), [`c5b5cc1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c5b5cc11d0b0dfec4e1e76ecd98d4ad09a6c9d89), [`5018129`](https://github.com/LedgerHQ/device-sdk-ts/commit/501812904cbb7eb519651b4c8dbb613198e1e89c), [`6884d4c`](https://github.com/LedgerHQ/device-sdk-ts/commit/6884d4cce615f32b128c672bfefa74d249d5ca48), [`2893f92`](https://github.com/LedgerHQ/device-sdk-ts/commit/2893f92e023741ef33e72dd5bc40e18b42052ca8), [`f25bb8f`](https://github.com/LedgerHQ/device-sdk-ts/commit/f25bb8feec3e733d1ebb13b2d7c7ea08e61fae3e), [`73825aa`](https://github.com/LedgerHQ/device-sdk-ts/commit/73825aaa5869c9026bd1a5a1b142a74a9484662f), [`8cba13a`](https://github.com/LedgerHQ/device-sdk-ts/commit/8cba13a3fb720ecd15b2464c45be30fc9851bd0a), [`861f9c5`](https://github.com/LedgerHQ/device-sdk-ts/commit/861f9c56b7b10034df156e369400dfd614b545f1)]:
  - @ledgerhq/device-management-kit@0.4.0
