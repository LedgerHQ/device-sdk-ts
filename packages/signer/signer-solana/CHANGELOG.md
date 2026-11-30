# @ledgerhq/device-signer-kit-solana

## 1.17.0

### Minor Changes

- [#1959](https://github.com/LedgerHQ/device-sdk-ts/pull/1959) [`7b28f67`](https://github.com/LedgerHQ/device-sdk-ts/commit/7b28f67d61a4072a4a34980c718073a0e7d41e2f) Thanks [@daniel-choinski-ledger](https://github.com/daniel-choinski-ledger)! - Accept an optional Solana address book in `SignerSolanaBuilder.withAddressBook`. The snapshot is bound in the signer container and defaults to an empty book, so behaviour is unchanged when none is supplied.

- [#1981](https://github.com/LedgerHQ/device-sdk-ts/pull/1981) [`0907c0b`](https://github.com/LedgerHQ/device-sdk-ts/commit/0907c0bbe7627a85e37dbbe9716f1a53798cd44d) Thanks [@daniel-choinski-ledger](https://github.com/daniel-choinski-ledger)! - Match an SPL transfer to a saved contact through the owner of the recipient token account when it is not the contact's associated token account, using the owner attested by the clear-signing descriptors given to the device. The contact is then provided after those descriptors, before the signature is requested. Plain SPL `Transfer` instructions, which carry no mint, are matched the same way. When the generic clear-signing attempt falls back to the basic flow, which wipes what the device was given, the contact is provided again before the basic descriptors.

- [#2160](https://github.com/LedgerHQ/device-sdk-ts/pull/2160) [`9568758`](https://github.com/LedgerHQ/device-sdk-ts/commit/95687582a071f25d5eeb362c561225c5d4d30a7c) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Send the matching gating descriptor (INS 0x2A) before the transaction check. After a failed generic clear-sign attempt, the descriptor the device accepted is sent again before the basic fallback, with no new CAL lookup. Gating is a default feature: `disabledFeatures` can't turn it off. It stays off for now: its minimum Solana app version is 10.0.0 until the app ships it

- [#1959](https://github.com/LedgerHQ/device-sdk-ts/pull/1959) [`836c0fe`](https://github.com/LedgerHQ/device-sdk-ts/commit/836c0fe2bfd3db598db96e699b4fcb36489b8523) Thanks [@daniel-choinski-ledger](https://github.com/daniel-choinski-ledger)! - Show a saved contact name in place of the raw recipient address when reviewing a Solana transaction, matched against the address book given to `withAddressBook`. Native SOL transfers and SPL `TransferChecked` to an associated token account are matched when the transaction has a single recipient, and a contact the device rejects never costs the signature.

- [#2213](https://github.com/LedgerHQ/device-sdk-ts/pull/2213) [`6d180f0`](https://github.com/LedgerHQ/device-sdk-ts/commit/6d180f0ba6ff75fc916cc3fe7747e57de577ee2e) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Support witnessed reset scopes: read the witness from CAL and resolve the account at each end of it, as the clear-signing spec lists. A descriptor whose reset index is out of range of its instruction is now reported as stale before any descriptor is streamed, instead of failing at finalize

### Patch Changes

- [#2211](https://github.com/LedgerHQ/device-sdk-ts/pull/2211) [`12f87a6`](https://github.com/LedgerHQ/device-sdk-ts/commit/12f87a6fc9b9b730f3802af61281dc2e514635f6) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Stop fetching a token account state for the target of an IS_SIGNER hide rule. The Solana app (from 1.18) holds that rule only for the device's own key, so an attested owner can no longer change its answer

- Updated dependencies [[`76d5a03`](https://github.com/LedgerHQ/device-sdk-ts/commit/76d5a03b5a5bc3f596672fc0eb5b9f8a8cc47870), [`c9653f1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c9653f1881baa8faa3c4cd60026d4c3fb83faae0), [`f98c233`](https://github.com/LedgerHQ/device-sdk-ts/commit/f98c2332184f840a49b412a7ead4d5b47a97b917)]:
  - @ledgerhq/device-contacts-kit@0.6.0
  - @ledgerhq/signer-utils@1.3.1
  - @ledgerhq/device-management-kit@1.14.0

## 1.16.0

### Minor Changes

- [#2197](https://github.com/LedgerHQ/device-sdk-ts/pull/2197) [`0000aca`](https://github.com/LedgerHQ/device-sdk-ts/commit/0000aca0df800a5b530c3b54f3a89c773985865f) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Refresh the blockhash on delayed signing for multi-signer transactions when no signature is present yet and the caller supplies it through fetchBlockhash

### Patch Changes

- [#2066](https://github.com/LedgerHQ/device-sdk-ts/pull/2066) [`c9653f1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c9653f1881baa8faa3c4cd60026d4c3fb83faae0) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Exclude test files from the published package

## 1.15.0

### Minor Changes

- [#1995](https://github.com/LedgerHQ/device-sdk-ts/pull/1995) [`d0fed0d`](https://github.com/LedgerHQ/device-sdk-ts/commit/d0fed0d2f6cf29bad88e7f8d5f0ca6fe7a11ee11) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Refuse unsupported or invalid Solana transaction versions early with typed errors

### Patch Changes

- [#1997](https://github.com/LedgerHQ/device-sdk-ts/pull/1997) [`4f8d776`](https://github.com/LedgerHQ/device-sdk-ts/commit/4f8d7768049b491b9e321b4d3022d35b6de6f635) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Parse Solana v1 transactions for clear signing, still behind the closed v1 gate

- [#2002](https://github.com/LedgerHQ/device-sdk-ts/pull/2002) [`839be48`](https://github.com/LedgerHQ/device-sdk-ts/commit/839be4854c54f3ed36056ff9d2211cb3997b5197) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Accept Solana v1 transactions on Solana app 1.18.0 and later

- [#1937](https://github.com/LedgerHQ/device-sdk-ts/pull/1937) [`e3341e0`](https://github.com/LedgerHQ/device-sdk-ts/commit/e3341e0c26fe42241869949b481b0f5fc1e35141) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Skip delayed signing when Solana runs inside Exchange so swap payouts are signed once, without a preview that wipes swap memory

- [#1993](https://github.com/LedgerHQ/device-sdk-ts/pull/1993) [`0374cf2`](https://github.com/LedgerHQ/device-sdk-ts/commit/0374cf236b5fd0ee2fc7a5d71b8087dd660da0da) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add an internal Solana v1 message validator

## 1.14.0

### Minor Changes

- [#2012](https://github.com/LedgerHQ/device-sdk-ts/pull/2012) [`8c76bfe`](https://github.com/LedgerHQ/device-sdk-ts/commit/8c76bfe940ee6d59ff0cefd641d7c655cd1f0229) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Read the Solana basic-flow routing rules from CAL through the context module, merged over the bundled default by rule id. The lookup is bounded by a 3 s deadline

- [#2010](https://github.com/LedgerHQ/device-sdk-ts/pull/2010) [`e52d332`](https://github.com/LedgerHQ/device-sdk-ts/commit/e52d3324d23128be898a2b9f128b49a052e0d7db) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Route native staking transactions (stake, unstake, withdraw) straight to the basic flow through a rules-driven matcher, skipping generic clear signing. Only shapes the Solana app's basic flow can display are routed: one staking operation, ComputeBudget only at the start, and no address lookup tables

### Patch Changes

- Updated dependencies [[`d9d4089`](https://github.com/LedgerHQ/device-sdk-ts/commit/d9d4089ba0975e8b22d3c9b4e0a2ed3af3219987)]:
  - @ledgerhq/context-module@2.8.0

## 1.13.4

### Patch Changes

- [#1983](https://github.com/LedgerHQ/device-sdk-ts/pull/1983) [`b83e7d7`](https://github.com/LedgerHQ/device-sdk-ts/commit/b83e7d7d4c94214aaa7684d6aa23394d8331d876) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Re-send the transaction check before the basic sign when generic clear signing falls back, since the failed attempt wipes it on the device

- [#1978](https://github.com/LedgerHQ/device-sdk-ts/pull/1978) [`6a05d6f`](https://github.com/LedgerHQ/device-sdk-ts/commit/6a05d6f2d47eaca7d0793d9706837a6b4683342e) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Improve transaction input detection: a raw message or a full transaction is only recognised when it decodes to a well-formed message ending exactly at the input end

- Updated dependencies [[`ffd105c`](https://github.com/LedgerHQ/device-sdk-ts/commit/ffd105c2b1f271ab7203abff8ab56ab4f344439d)]:
  - @ledgerhq/context-module@2.7.0

## 1.13.3

### Patch Changes

- [#1918](https://github.com/LedgerHQ/device-sdk-ts/pull/1918) [`b0e5f6d`](https://github.com/LedgerHQ/device-sdk-ts/commit/b0e5f6d4e4fbac5c9a4968f6e3df3bd40eb4e634) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Keep the original blockhash on delayed signing for durable-nonce transactions, transactions with other required signers, and undecodable messages; locate the blockhash correctly in V1 transactions

- [#1916](https://github.com/LedgerHQ/device-sdk-ts/pull/1916) [`c19d65c`](https://github.com/LedgerHQ/device-sdk-ts/commit/c19d65cba2f40bd9396da60b2c219ba826acf0ee) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Stop zeroing the blockhash before provisioning: the transaction check and the previews now use the original transaction, fixing "Transaction Check unavailable" on generic clear signing

- Updated dependencies [[`a22cb77`](https://github.com/LedgerHQ/device-sdk-ts/commit/a22cb77690d23e0d800c8336d6aca1d2b8ee8964)]:
  - @ledgerhq/device-management-kit@1.10.0

## 1.13.2

### Patch Changes

- [#1912](https://github.com/LedgerHQ/device-sdk-ts/pull/1912) [`3ce19ab`](https://github.com/LedgerHQ/device-sdk-ts/commit/3ce19ab6f6cdb7194516ba2a3c588a1463c2283d) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Stop requesting TOKEN_ACCOUNT_STATE for IS_SIGNER predicate targets that the message header already marks as signers

## 1.13.1

### Patch Changes

- [#1889](https://github.com/LedgerHQ/device-sdk-ts/pull/1889) [`2a313be`](https://github.com/LedgerHQ/device-sdk-ts/commit/2a313be056dd59c0bb3eb0e4e76db8bb0c876ad2) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Support blind-signing Solana v1 transactions

- [#1888](https://github.com/LedgerHQ/device-sdk-ts/pull/1888) [`9ff5a40`](https://github.com/LedgerHQ/device-sdk-ts/commit/9ff5a4006756a7b6429116b15f2ff0f7f4481b34) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Lock in substructure framing + warn on pinned skips

- [#1877](https://github.com/LedgerHQ/device-sdk-ts/pull/1877) [`ac41ccc`](https://github.com/LedgerHQ/device-sdk-ts/commit/ac41ccc40158ac1edd3493bf88a7d7c25f2c60b9) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Plumb ACCOUNT_RESET domain fields + TOKEN_ACCOUNT_STATE paths 2 & 5 + ALT for resets

- [#1886](https://github.com/LedgerHQ/device-sdk-ts/pull/1886) [`5030e85`](https://github.com/LedgerHQ/device-sdk-ts/commit/5030e85dea4f36a2307609dcabe20eee607f08ab) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add ACCOUNT_SCHEMA host pre-check for stale CAL descriptors

- [#1834](https://github.com/LedgerHQ/device-sdk-ts/pull/1834) [`fd2c61d`](https://github.com/LedgerHQ/device-sdk-ts/commit/fd2c61d88c41747aca78d24c5a4a77a7ab936ef4) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Fix generic clear-signing when a hide-rule target, an owner association or a token-value fallback account is supplied by an Address Lookup Table.

- Updated dependencies [[`ac41ccc`](https://github.com/LedgerHQ/device-sdk-ts/commit/ac41ccc40158ac1edd3493bf88a7d7c25f2c60b9), [`5030e85`](https://github.com/LedgerHQ/device-sdk-ts/commit/5030e85dea4f36a2307609dcabe20eee607f08ab), [`1fe060e`](https://github.com/LedgerHQ/device-sdk-ts/commit/1fe060e78f76b03960c0a23c6bb93fa54cad8915), [`f275d1e`](https://github.com/LedgerHQ/device-sdk-ts/commit/f275d1ea15dc3a4fd58379c47a5219b1f84967de), [`c6a2056`](https://github.com/LedgerHQ/device-sdk-ts/commit/c6a205652ebb21f154b26f6dda2b22d7119ccbaa), [`f4a3bee`](https://github.com/LedgerHQ/device-sdk-ts/commit/f4a3beea6aa3c3764771fbb01caee16c0d2becb7), [`856461c`](https://github.com/LedgerHQ/device-sdk-ts/commit/856461cb582efdcb52ddd371797a646ee20264fe), [`acd0c05`](https://github.com/LedgerHQ/device-sdk-ts/commit/acd0c050d9fbf6f306cd4bf43ad3594272da6b20), [`762139e`](https://github.com/LedgerHQ/device-sdk-ts/commit/762139ee3348882aef30bc17a07328b697c9725f)]:
  - @ledgerhq/context-module@2.6.0
  - @ledgerhq/device-management-kit@1.9.1

## 1.13.0

### Minor Changes

- [#1796](https://github.com/LedgerHQ/device-sdk-ts/pull/1796) [`089b421`](https://github.com/LedgerHQ/device-sdk-ts/commit/089b421cd1d2e7d16d99cfaf145c1776522c5cfb) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Implement blind-sign event reporting for the Solana transaction signing flow

### Patch Changes

- [#1765](https://github.com/LedgerHQ/device-sdk-ts/pull/1765) [`22e9953`](https://github.com/LedgerHQ/device-sdk-ts/commit/22e995346c436a8eab425ce8a09c025b77282fce) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Refactor error logging in the generic and basic clear-sign tasks

- [#1771](https://github.com/LedgerHQ/device-sdk-ts/pull/1771) [`5a862b1`](https://github.com/LedgerHQ/device-sdk-ts/commit/5a862b19a4b748e1c663c9cc0dc77a021b1adf3d) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Ensure no raw Error objects reach logger data fields

- [#1764](https://github.com/LedgerHQ/device-sdk-ts/pull/1764) [`2ff5cfa`](https://github.com/LedgerHQ/device-sdk-ts/commit/2ff5cfacfc46d8412d2b43b1bd97aa802827544c) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Refactor context-providers to return CommandResult instead of throwing

- [#1821](https://github.com/LedgerHQ/device-sdk-ts/pull/1821) [`3ca316a`](https://github.com/LedgerHQ/device-sdk-ts/commit/3ca316af40c39deb1fe1aa724453f985920c1a5a) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Request ALT_RESOLUTION for every ALT-backed account the device dereferences at finalize: writable instruction accounts, all value-flow-port candidates, port token references, PARAM_TOKEN_AMOUNT token refs and account-reset targets, on top of the display-field and mint-association accounts already covered

## 1.12.1

### Patch Changes

- [#1785](https://github.com/LedgerHQ/device-sdk-ts/pull/1785) [`66580d2`](https://github.com/LedgerHQ/device-sdk-ts/commit/66580d288bc851d0af192c9c751944fdafaf7da7) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Clean signer solana logs

- [#1756](https://github.com/LedgerHQ/device-sdk-ts/pull/1756) [`b31f2cd`](https://github.com/LedgerHQ/device-sdk-ts/commit/b31f2cd9340ccb6b6cd9805913e53b3df8a54c9a) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Gate app-solana 1.17 for general clear sign

- [#1757](https://github.com/LedgerHQ/device-sdk-ts/pull/1757) [`6c6a845`](https://github.com/LedgerHQ/device-sdk-ts/commit/6c6a8459e76c3e5d009a08b2d88aa3085a5da07b) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add full instruction logging for Solana transactions

- [#1778](https://github.com/LedgerHQ/device-sdk-ts/pull/1778) [`c7dac5c`](https://github.com/LedgerHQ/device-sdk-ts/commit/c7dac5c1be39893e8b213de350e4f06e4618ac1f) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Deduplicate TOKEN_ACCOUNT_STATE descriptors in generic clear signing

- Updated dependencies [[`6c6a845`](https://github.com/LedgerHQ/device-sdk-ts/commit/6c6a8459e76c3e5d009a08b2d88aa3085a5da07b)]:
  - @ledgerhq/context-module@2.4.1

## 1.12.0

### Minor Changes

- [#1680](https://github.com/LedgerHQ/device-sdk-ts/pull/1680) [`e849490`](https://github.com/LedgerHQ/device-sdk-ts/commit/e84949059e83ec7bd1547b6c2955a40590bdfec4) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Try to resolve mintAddress from tx

- [#1679](https://github.com/LedgerHQ/device-sdk-ts/pull/1679) [`5cea7e4`](https://github.com/LedgerHQ/device-sdk-ts/commit/5cea7e4f958a6cabb5604d7b03ec89245ca5b4a9) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Accept and use mintAddress param for signTransaction

### Patch Changes

- [#1736](https://github.com/LedgerHQ/device-sdk-ts/pull/1736) [`e6bbdd5`](https://github.com/LedgerHQ/device-sdk-ts/commit/e6bbdd55fbb96c2d9a45a2afbd64dd496eae439d) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Match discriminator-less instruction descriptors against any instruction data of their program.

- [#1740](https://github.com/LedgerHQ/device-sdk-ts/pull/1740) [`9590110`](https://github.com/LedgerHQ/device-sdk-ts/commit/959011039a71817dba956c6ba84598b07687e373) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Extract transaction-check states into TransactionCheckDeviceAction child machine

- [#1679](https://github.com/LedgerHQ/device-sdk-ts/pull/1679) [`cf0f66d`](https://github.com/LedgerHQ/device-sdk-ts/commit/cf0f66da87cef406616c08608a8290768a9c7a17) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Simplify solana signer docs

- [#1712](https://github.com/LedgerHQ/device-sdk-ts/pull/1712) [`0e942f4`](https://github.com/LedgerHQ/device-sdk-ts/commit/0e942f43b2a14f7eb482da5d418696dc493d17f7) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - `signTransaction` now accepts both `tx.serialize()` (full wire-format) and `tx.serializeMessage()` (raw message bytes). When the full wire-format is provided, co-signer signatures are forwarded to Transaction Check automatically. The `serializedTransactionForTransactionCheck` field has been removed from `SolanaTransactionOptionalConfig`.

- [#1738](https://github.com/LedgerHQ/device-sdk-ts/pull/1738) [`f43b32b`](https://github.com/LedgerHQ/device-sdk-ts/commit/f43b32b7c042e0d6b57d1acf23425684c4aef407) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add `disabledFeatures` kill-switch for Solana signer features (e.g. bypass transaction checks) and export `SolanaSignerFeaturesNames`.

- Updated dependencies [[`5cea7e4`](https://github.com/LedgerHQ/device-sdk-ts/commit/5cea7e4f958a6cabb5604d7b03ec89245ca5b4a9), [`f69cebd`](https://github.com/LedgerHQ/device-sdk-ts/commit/f69cebdc2ec7ec76a231cb0f176625b39cbc8943), [`e6bbdd5`](https://github.com/LedgerHQ/device-sdk-ts/commit/e6bbdd55fbb96c2d9a45a2afbd64dd496eae439d), [`0e942f4`](https://github.com/LedgerHQ/device-sdk-ts/commit/0e942f43b2a14f7eb482da5d418696dc493d17f7), [`f5b3738`](https://github.com/LedgerHQ/device-sdk-ts/commit/f5b3738b3ffca4d6ced75497f50b494777a9c073), [`e946c4f`](https://github.com/LedgerHQ/device-sdk-ts/commit/e946c4fddcc770b32f9cf95a84cf7047bf14a06f), [`72eb0a4`](https://github.com/LedgerHQ/device-sdk-ts/commit/72eb0a484a43ad9195afe059b406d6941aeb8c10), [`911eb1d`](https://github.com/LedgerHQ/device-sdk-ts/commit/911eb1d9945aecd1b0f323a802ad0585e36f8da4), [`79c2060`](https://github.com/LedgerHQ/device-sdk-ts/commit/79c2060dd9ddf9872a73c24518a7875bf03a3f61), [`9552e82`](https://github.com/LedgerHQ/device-sdk-ts/commit/9552e829121e9d428c49084136744152c08c0b1c), [`3c071ba`](https://github.com/LedgerHQ/device-sdk-ts/commit/3c071ba2023b1f35e8dc28e4e9d46a46c582b568), [`57ddf0b`](https://github.com/LedgerHQ/device-sdk-ts/commit/57ddf0ba8ac2503f92d1bfb9c8f936a7a402da4a), [`fadb5c2`](https://github.com/LedgerHQ/device-sdk-ts/commit/fadb5c24d1bb7ce588f2d26d6fbc5692f5b29e95), [`575457e`](https://github.com/LedgerHQ/device-sdk-ts/commit/575457e53cfd6d59e6a273b897d4262b18d1611b), [`37ba2fd`](https://github.com/LedgerHQ/device-sdk-ts/commit/37ba2fd5583ab6477442627f182c2d493858a3b0), [`221cb79`](https://github.com/LedgerHQ/device-sdk-ts/commit/221cb79340eee27b0364e27db2b80e7dfef1b163), [`3f2f0cd`](https://github.com/LedgerHQ/device-sdk-ts/commit/3f2f0cddb28cd4b5fb142e27e983ac59110e17f1), [`c7ce54e`](https://github.com/LedgerHQ/device-sdk-ts/commit/c7ce54e5658266d0c1c3d3d76a820f82b6cdcd0a), [`95e2ce0`](https://github.com/LedgerHQ/device-sdk-ts/commit/95e2ce06155042764ee2ea8a8a0a9edab4366da5), [`bbab1db`](https://github.com/LedgerHQ/device-sdk-ts/commit/bbab1dbb4704f89506d0780d2ce0a044992a31d6)]:
  - @ledgerhq/context-module@2.4.0
  - @ledgerhq/device-management-kit@1.8.0

## 1.11.0

### Minor Changes

- [#1652](https://github.com/LedgerHQ/device-sdk-ts/pull/1652) [`1b7e722`](https://github.com/LedgerHQ/device-sdk-ts/commit/1b7e7226bd657809941778740e13a916781b203f) Thanks [@pdeville-ledger](https://github.com/pdeville-ledger)! - Expose the sign-transaction device action publicly via `SignTransactionDeviceActionFactory` and promote `SignTransactionDAInput`, `signTransactionDAStateSteps`, `SignTransactionDAStateStep` and `ClearSignMode` so consumers can compose their own device action flow (e.g. OpenApp → GetAddress → SignTransaction)

- [#1649](https://github.com/LedgerHQ/device-sdk-ts/pull/1649) [`1a23c49`](https://github.com/LedgerHQ/device-sdk-ts/commit/1a23c49ceb29693839897399e9b163d52f599cd2) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Resolve CAL trusted names for account display field

- [#1641](https://github.com/LedgerHQ/device-sdk-ts/pull/1641) [`6c3bc74`](https://github.com/LedgerHQ/device-sdk-ts/commit/6c3bc749971f13824b67489dadfc3c8c88e62ade) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Align Solana clear-signing with the updated spec: remove the 2-byte length prefix from generic PROVIDE framing, align trusted-name clear-signing, and make optional descriptor failures non-fatal in generic clear-signing

### Patch Changes

- [#1656](https://github.com/LedgerHQ/device-sdk-ts/pull/1656) [`6758ce2`](https://github.com/LedgerHQ/device-sdk-ts/commit/6758ce29b2f9ea28e038bc85545c3c5acba84a33) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Fix LiFi System Program Transfer descriptor selection

- Updated dependencies [[`a10c22d`](https://github.com/LedgerHQ/device-sdk-ts/commit/a10c22da56656a1a7c65bfa26ba12501a9fa68cb), [`6758ce2`](https://github.com/LedgerHQ/device-sdk-ts/commit/6758ce29b2f9ea28e038bc85545c3c5acba84a33)]:
  - @ledgerhq/context-module@2.3.1

## 1.10.0

### Minor Changes

- [#1571](https://github.com/LedgerHQ/device-sdk-ts/pull/1571) [`eba9c16`](https://github.com/LedgerHQ/device-sdk-ts/commit/eba9c161314306c1de73d6160c03e6f54e714184) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add generic clear sign providers

- [#1614](https://github.com/LedgerHQ/device-sdk-ts/pull/1614) [`c7a449d`](https://github.com/LedgerHQ/device-sdk-ts/commit/c7a449d1920a864ec09211edbb6be95aaa737c3d) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Enable transaction check

- [#1536](https://github.com/LedgerHQ/device-sdk-ts/pull/1536) [`459d017`](https://github.com/LedgerHQ/device-sdk-ts/commit/459d017301c5d860579df9df61cdd0dd94405062) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add requirement builder

- [#1533](https://github.com/LedgerHQ/device-sdk-ts/pull/1533) [`61d837f`](https://github.com/LedgerHQ/device-sdk-ts/commit/61d837f04a021933e417b74964a717a7e230108c) Thanks [@sprohaszka-ledger](https://github.com/sprohaszka-ledger)! - Use APDU chunk mechanism factorized into signer-utils package

- [#1534](https://github.com/LedgerHQ/device-sdk-ts/pull/1534) [`1e2d977`](https://github.com/LedgerHQ/device-sdk-ts/commit/1e2d97758bf07726d73658ff7710700c2668dcda) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add the Solana clear-signing IDL_TYPE_POOL walker

- [#1572](https://github.com/LedgerHQ/device-sdk-ts/pull/1572) [`274dac3`](https://github.com/LedgerHQ/device-sdk-ts/commit/274dac3c81bfcbd2ab2f1bb3568a3a9655c4ac9c) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add generic clear-sign device action

- [#1519](https://github.com/LedgerHQ/device-sdk-ts/pull/1519) [`0f1ade9`](https://github.com/LedgerHQ/device-sdk-ts/commit/0f1ade9f1ecacbaccd93cf5a972e1cd239e0962b) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add solana clear sign commands

- [#1581](https://github.com/LedgerHQ/device-sdk-ts/pull/1581) [`fef79ae`](https://github.com/LedgerHQ/device-sdk-ts/commit/fef79aeb6db3bf900cf449bc8402aadc50407a58) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Switch from hand-parsing signed TLV bytes to CAL's provided

- [#1572](https://github.com/LedgerHQ/device-sdk-ts/pull/1572) [`274dac3`](https://github.com/LedgerHQ/device-sdk-ts/commit/274dac3c81bfcbd2ab2f1bb3568a3a9655c4ac9c) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Split the generic clear-sign phase into FINALIZE + PROMPT and split the terminal sign into two machines. `ProvisionGenericClearSignDeviceAction` now streams descriptors then runs the new `FINALIZE GENERIC CLEAR SIGNING` (0x0C) command to validate session completeness (no UI), resolving to `"prepared"`/`"degraded"`. A new `SignGenericClearSignDeviceAction` owns `PROMPT UI DISPLAY` + blockhash refresh + `SIGN MESSAGE DELAYED`; on a non-cancel prompt failure it degrades and the parent falls back to the legacy `SignBasicClearSignDeviceAction`. Both terminal machines share the new `RefreshBlockhashDeviceAction` child (best-effort fetch + patch). The internal `SigningOperationsDeviceAction` and its `alreadyArmed` input were removed.

- [#1620](https://github.com/LedgerHQ/device-sdk-ts/pull/1620) [`92be6dd`](https://github.com/LedgerHQ/device-sdk-ts/commit/92be6dd802f3dca001762d74200205262567f44d) Thanks [@pdeville-ledger](https://github.com/pdeville-ledger)! - Expose public `SignMessageDeviceActionFactory` and `GetAddressDeviceActionFactory` (mirroring the Ethereum signer kit) so consumers can compose their own `OpenApp -> GetAddress -> Sign` flows without deep-importing from `/internal/`. Also expose the user-rejection error publicly via the `isSolanaAppError` type guard and the `SolanaAppCommandError` class. `SolanaAppBinder.signMessage` and `.getAddress` now delegate to these factories to guarantee a single source of truth.

- [#1529](https://github.com/LedgerHQ/device-sdk-ts/pull/1529) [`5e8d1fa`](https://github.com/LedgerHQ/device-sdk-ts/commit/5e8d1fa54874bcc9ca81ab3363ffc2e406695148) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Extend the Solana transaction parser for clear-signing

### Patch Changes

- [#1592](https://github.com/LedgerHQ/device-sdk-ts/pull/1592) [`6cfbd6b`](https://github.com/LedgerHQ/device-sdk-ts/commit/6cfbd6b1dfaa39f6f96df0e7341a8e4e9e75760d) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Align OCMS (offchain message signing) V1 with the finalized sRFC 38 spec.

- [#1547](https://github.com/LedgerHQ/device-sdk-ts/pull/1547) [`75a969c`](https://github.com/LedgerHQ/device-sdk-ts/commit/75a969ca676b67921760273769d581670b27e52b) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Decode base64 instruction data without importing Node `Buffer`.

- [#1589](https://github.com/LedgerHQ/device-sdk-ts/pull/1589) [`361e6ac`](https://github.com/LedgerHQ/device-sdk-ts/commit/361e6acbe940ef57690335e194779bc0c2937adc) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Remove the `@solana/spl-token` dependency entirely from the dependency graph and the lockfile.

- [#1614](https://github.com/LedgerHQ/device-sdk-ts/pull/1614) [`c7a449d`](https://github.com/LedgerHQ/device-sdk-ts/commit/c7a449d1920a864ec09211edbb6be95aaa737c3d) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Fix Solana transaction check showing "unavailable" on device: fetch the scan descriptor over the blockhash-zeroed message so the verdict matches the fingerprint the device computes when signing

- [#1604](https://github.com/LedgerHQ/device-sdk-ts/pull/1604) [`9c87a98`](https://github.com/LedgerHQ/device-sdk-ts/commit/9c87a983663f6bd534c209c6d9aa301dbbe4e36f) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Simplify solana basic clear sign flow

- Updated dependencies [[`9c87a98`](https://github.com/LedgerHQ/device-sdk-ts/commit/9c87a983663f6bd534c209c6d9aa301dbbe4e36f), [`f424b9e`](https://github.com/LedgerHQ/device-sdk-ts/commit/f424b9e3effa196e3dd7a17b889d9fbdf7004836), [`fef79ae`](https://github.com/LedgerHQ/device-sdk-ts/commit/fef79aeb6db3bf900cf449bc8402aadc50407a58), [`eba9c16`](https://github.com/LedgerHQ/device-sdk-ts/commit/eba9c161314306c1de73d6160c03e6f54e714184), [`61d837f`](https://github.com/LedgerHQ/device-sdk-ts/commit/61d837f04a021933e417b74964a717a7e230108c)]:
  - @ledgerhq/context-module@2.2.0
  - @ledgerhq/signer-utils@1.3.0

## 1.9.1

### Patch Changes

- [#1502](https://github.com/LedgerHQ/device-sdk-ts/pull/1502) [`cf99116`](https://github.com/LedgerHQ/device-sdk-ts/commit/cf991169273d7bf271e37f11eb442e430316ce01) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Patch web3check

- Updated dependencies [[`5159b42`](https://github.com/LedgerHQ/device-sdk-ts/commit/5159b42fd33f25e5e595c58ced972df170bd925f), [`7c6c065`](https://github.com/LedgerHQ/device-sdk-ts/commit/7c6c06537912fb6c3f746ad75e6541846a07f399), [`cf99116`](https://github.com/LedgerHQ/device-sdk-ts/commit/cf991169273d7bf271e37f11eb442e430316ce01), [`4883a27`](https://github.com/LedgerHQ/device-sdk-ts/commit/4883a277615d2db18d3e885d42ef7a7c5d788482), [`d26b6c4`](https://github.com/LedgerHQ/device-sdk-ts/commit/d26b6c4717eff4d1c9b4e0c7d197b438e15c010b)]:
  - @ledgerhq/context-module@2.1.0
  - @ledgerhq/device-management-kit@1.5.1

## 1.9.0

### Minor Changes

- [#1471](https://github.com/LedgerHQ/device-sdk-ts/pull/1471) [`2ac3c1e`](https://github.com/LedgerHQ/device-sdk-ts/commit/2ac3c1e6f817348079c0ba2dd64f30a63c9b4b72) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Adaptation to ContextModule 2.0

- [#1461](https://github.com/LedgerHQ/device-sdk-ts/pull/1461) [`8051f90`](https://github.com/LedgerHQ/device-sdk-ts/commit/8051f908e987c178e3e54aa5132d4111a354969d) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add additional signers input for solana signMessage v1

- [#1481](https://github.com/LedgerHQ/device-sdk-ts/pull/1481) [`5da4263`](https://github.com/LedgerHQ/device-sdk-ts/commit/5da4263bf6fa73a5803663a8ba0745a7368d4e36) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add transaction check

### Patch Changes

- Updated dependencies [[`95d1bf8`](https://github.com/LedgerHQ/device-sdk-ts/commit/95d1bf8ea5a122dbb46573dea0b7fb315de8bbfb), [`5da4263`](https://github.com/LedgerHQ/device-sdk-ts/commit/5da4263bf6fa73a5803663a8ba0745a7368d4e36)]:
  - @ledgerhq/context-module@2.0.0
  - @ledgerhq/device-management-kit@1.5.0

## 1.8.0

### Minor Changes

- [#1358](https://github.com/LedgerHQ/device-sdk-ts/pull/1358) [`fc8c132`](https://github.com/LedgerHQ/device-sdk-ts/commit/fc8c132c59e5e0aaa3a9c2563006c32f7093ba34) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add delayed transaction signing feature

### Patch Changes

- [#1432](https://github.com/LedgerHQ/device-sdk-ts/pull/1432) [`e3b3421`](https://github.com/LedgerHQ/device-sdk-ts/commit/e3b3421fc481fa2f952760d66e65654bab5e4336) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Patch application resolver for all swap cases

- [#1336](https://github.com/LedgerHQ/device-sdk-ts/pull/1336) [`ee21448`](https://github.com/LedgerHQ/device-sdk-ts/commit/ee21448eaabe25dbb9713f432a7b2b9725e75ac7) Thanks [@pdeville-ledger](https://github.com/pdeville-ledger)! - Extract hardcoded appName string literals into shared APP_NAME constants

- [#1432](https://github.com/LedgerHQ/device-sdk-ts/pull/1432) [`bc9784d`](https://github.com/LedgerHQ/device-sdk-ts/commit/bc9784db39098a14a06c46f44e01ea43e4c4ba2a) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Remove RPC fallback and warn upon missing config on signTransaction

- [#1396](https://github.com/LedgerHQ/device-sdk-ts/pull/1396) [`9d9a3cf`](https://github.com/LedgerHQ/device-sdk-ts/commit/9d9a3cf5dc91d3b1c4171d3f93972d2d63aa1d9c) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Update docs

## 1.7.1

### Patch Changes

- [`98af6cf`](https://github.com/LedgerHQ/device-sdk-ts/commit/98af6cf4d1b25dcf2940b5607524c7552ea886e9) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Patch solana app version gating for sign transaction

- [#1347](https://github.com/LedgerHQ/device-sdk-ts/pull/1347) [`ae31fcc`](https://github.com/LedgerHQ/device-sdk-ts/commit/ae31fcc504186452ed86c18dc6f656ac356998a3) Thanks [@pdeville-ledger](https://github.com/pdeville-ledger)! - Extract hardcoded appName string literals into shared APP_NAME constants

## 1.7.0

### Minor Changes

- [#1346](https://github.com/LedgerHQ/device-sdk-ts/pull/1346) [`5f5a61f`](https://github.com/LedgerHQ/device-sdk-ts/commit/5f5a61f06a13540fb013bf748fcc1a25ad16474d) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Edit solana CAL response and use Lifi loaders in context module

- [#1165](https://github.com/LedgerHQ/device-sdk-ts/pull/1165) [`a2fb7f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/a2fb7f83bc45e6c4c3fdacbd91f67d962960a595) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add transaction crafter

- [#1344](https://github.com/LedgerHQ/device-sdk-ts/pull/1344) [`f7c9a69`](https://github.com/LedgerHQ/device-sdk-ts/commit/f7c9a6930fb588b7a24e6bcbf539be13ad88ebe0) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add support for OCMS v1 in signMessage

### Patch Changes

- [#1193](https://github.com/LedgerHQ/device-sdk-ts/pull/1193) [`7db6392`](https://github.com/LedgerHQ/device-sdk-ts/commit/7db639274cc57366f2172a7a2b37a3341b7d9654) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Moved ApplicationChecker into SignerUtils

- [#1314](https://github.com/LedgerHQ/device-sdk-ts/pull/1314) [`e3522eb`](https://github.com/LedgerHQ/device-sdk-ts/commit/e3522eb5342658ef232a559baf7a164f996d016a) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Refactor transactionInspector

- Updated dependencies [[`a2fb7f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/a2fb7f83bc45e6c4c3fdacbd91f67d962960a595), [`f42443c`](https://github.com/LedgerHQ/device-sdk-ts/commit/f42443c2fbbcef0d5a563a8ed3bee29e7579885d), [`0ffd62d`](https://github.com/LedgerHQ/device-sdk-ts/commit/0ffd62da50e41a6725cde92dd67ff73448a3ecb7), [`7db6392`](https://github.com/LedgerHQ/device-sdk-ts/commit/7db639274cc57366f2172a7a2b37a3341b7d9654), [`5f5a61f`](https://github.com/LedgerHQ/device-sdk-ts/commit/5f5a61f06a13540fb013bf748fcc1a25ad16474d), [`09b2291`](https://github.com/LedgerHQ/device-sdk-ts/commit/09b2291bd8883697788606465f0fe41929671b94), [`4dab467`](https://github.com/LedgerHQ/device-sdk-ts/commit/4dab467e3db460c4b47cf5ec38f72e65dcf86b49)]:
  - @ledgerhq/device-management-kit@1.2.0
  - @ledgerhq/context-module@1.15.0
  - @ledgerhq/signer-utils@1.1.3

## 1.6.2

### Patch Changes

- [#1291](https://github.com/LedgerHQ/device-sdk-ts/pull/1291) [`b2674ef`](https://github.com/LedgerHQ/device-sdk-ts/commit/b2674ef33d08e87444d40c6c089972db5f1e4f4b) Thanks [@ianleck](https://github.com/ianleck)! - fix(signer-solana): populate app_domain in off-chain message header and surface APDU errors in SignOffChainMessageCommand

  - Added `appDomain` option to `signMessage()` to allow callers to specify the application domain in the off-chain message header, per the Anza off-chain message signing spec. Defaults to 32 zero bytes for backwards compatibility.
  - Added `CommandErrorHelper` to `SignOffChainMessageCommand.parseResponse()` to properly surface APDU error status words (e.g. 0x6a81 "Invalid off-chain message header"), enabling the existing v0→legacy fallback mechanism to trigger correctly.

- [#1114](https://github.com/LedgerHQ/device-sdk-ts/pull/1114) [`974e0f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/974e0f8789d711e3be8966d4b19f3128bf70bb28) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Update InternalApi type in test

- [#1283](https://github.com/LedgerHQ/device-sdk-ts/pull/1283) [`80f7372`](https://github.com/LedgerHQ/device-sdk-ts/commit/80f737276d5e9a3cda58e548f454fa2114384efd) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Improve logger structure in device action logger and unify logger pattern

- Updated dependencies [[`974e0f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/974e0f8789d711e3be8966d4b19f3128bf70bb28), [`974e0f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/974e0f8789d711e3be8966d4b19f3128bf70bb28), [`8be2767`](https://github.com/LedgerHQ/device-sdk-ts/commit/8be2767b8c46066151a594525f9c29db18313428), [`c97b5c0`](https://github.com/LedgerHQ/device-sdk-ts/commit/c97b5c08f7d096e8c2a1c1ec8140fe47379d6289), [`8e17253`](https://github.com/LedgerHQ/device-sdk-ts/commit/8e17253324ce604ca58e01717b1360243ba8f9aa), [`958dab7`](https://github.com/LedgerHQ/device-sdk-ts/commit/958dab7762604749a8d2faaef4ebae6af1951ddb), [`b63acfa`](https://github.com/LedgerHQ/device-sdk-ts/commit/b63acfad259df50e824b8eab08d305eed1b0f888), [`0031856`](https://github.com/LedgerHQ/device-sdk-ts/commit/0031856a68ad10a461bbefe43d134a897c736ef2), [`80f7372`](https://github.com/LedgerHQ/device-sdk-ts/commit/80f737276d5e9a3cda58e548f454fa2114384efd), [`4d4a890`](https://github.com/LedgerHQ/device-sdk-ts/commit/4d4a89011c3ec765b1de756fc4894df40e4cfa97), [`974e0f8`](https://github.com/LedgerHQ/device-sdk-ts/commit/974e0f8789d711e3be8966d4b19f3128bf70bb28)]:
  - @ledgerhq/device-management-kit@1.1.0
  - @ledgerhq/context-module@1.14.0

## 1.6.1

### Patch Changes

- [#1256](https://github.com/LedgerHQ/device-sdk-ts/pull/1256) [`1b0c772`](https://github.com/LedgerHQ/device-sdk-ts/commit/1b0c772f186359790f35bfcb151eb38b37a3b0fe) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Polish loggers

- [#1240](https://github.com/LedgerHQ/device-sdk-ts/pull/1240) [`9b50644`](https://github.com/LedgerHQ/device-sdk-ts/commit/9b506446ed469adb332b73ab847d2dd7406c366c) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Move logger into XStateDeviceAction

- Updated dependencies [[`1c5b7e6`](https://github.com/LedgerHQ/device-sdk-ts/commit/1c5b7e65c53aba67d7aa49b03818ecad837e83f2), [`1b0c772`](https://github.com/LedgerHQ/device-sdk-ts/commit/1b0c772f186359790f35bfcb151eb38b37a3b0fe), [`b2c8d80`](https://github.com/LedgerHQ/device-sdk-ts/commit/b2c8d8010d9788715a27d15c54d2cacbf9491b87), [`9b50644`](https://github.com/LedgerHQ/device-sdk-ts/commit/9b506446ed469adb332b73ab847d2dd7406c366c), [`777f003`](https://github.com/LedgerHQ/device-sdk-ts/commit/777f003715cd863b0e4630b132a9e8583276608a)]:
  - @ledgerhq/context-module@1.13.0
  - @ledgerhq/device-management-kit@1.0.1

## 1.6.0

### Minor Changes

- [#1179](https://github.com/LedgerHQ/device-sdk-ts/pull/1179) [`0f098cf`](https://github.com/LedgerHQ/device-sdk-ts/commit/0f098cf60e95c91cb1a7b0bd5c13563548bea7a6) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add logger in context module and solana loaders

- [#1179](https://github.com/LedgerHQ/device-sdk-ts/pull/1179) [`52fe14e`](https://github.com/LedgerHQ/device-sdk-ts/commit/52fe14e0698ab32e84014bae4a92e5d85e961f88) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Export logger factory from dmk and use it in solana signer

- [#1162](https://github.com/LedgerHQ/device-sdk-ts/pull/1162) [`d175ceb`](https://github.com/LedgerHQ/device-sdk-ts/commit/d175ceb6635bbbab1ed6822a5f4d54735e39cc88) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add transaction flow revamp

- [#1210](https://github.com/LedgerHQ/device-sdk-ts/pull/1210) [`4e97b9e`](https://github.com/LedgerHQ/device-sdk-ts/commit/4e97b9e8225e7083f6d39001eae6948197e7c768) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Transition to SignTransaction if any errors in SignTransactionDeviceAction

### Patch Changes

- [#1219](https://github.com/LedgerHQ/device-sdk-ts/pull/1219) [`76c0406`](https://github.com/LedgerHQ/device-sdk-ts/commit/76c0406177b926075aba99df5c8c02666944e408) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Patched getLoggerFactory invocation in solanaSigner

- [#1215](https://github.com/LedgerHQ/device-sdk-ts/pull/1215) [`9b368ef`](https://github.com/LedgerHQ/device-sdk-ts/commit/9b368efe7dbc3aa08d0a1fc90a3c9cfb413acd94) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Fallback to NullLoggerFactory if dmk.getLoggerFactory is undefined

- [#1216](https://github.com/LedgerHQ/device-sdk-ts/pull/1216) [`7bf9a04`](https://github.com/LedgerHQ/device-sdk-ts/commit/7bf9a042c4ea37fdf0cc2af6c5c832ad62a7b1b1) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Rename NullLoggerFactory to NullLoggerPublisherService

- Updated dependencies [[`df480c2`](https://github.com/LedgerHQ/device-sdk-ts/commit/df480c2072cdc6e9a0865bf1e92a2950be04c0a8), [`f4da0a6`](https://github.com/LedgerHQ/device-sdk-ts/commit/f4da0a66cd530c811af595cb91ac0c11370862f0), [`0f098cf`](https://github.com/LedgerHQ/device-sdk-ts/commit/0f098cf60e95c91cb1a7b0bd5c13563548bea7a6), [`7bf9a04`](https://github.com/LedgerHQ/device-sdk-ts/commit/7bf9a042c4ea37fdf0cc2af6c5c832ad62a7b1b1), [`52fe14e`](https://github.com/LedgerHQ/device-sdk-ts/commit/52fe14e0698ab32e84014bae4a92e5d85e961f88)]:
  - @ledgerhq/device-management-kit@1.0.0
  - @ledgerhq/context-module@2.0.0

## 1.5.1

### Patch Changes

- [#1181](https://github.com/LedgerHQ/device-sdk-ts/pull/1181) [`044b764`](https://github.com/LedgerHQ/device-sdk-ts/commit/044b764dba7d0b7e6948a8f2de0c7c5ca7373f72) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Bump patch versions to use ^ instead of \* to avoid duplication in LW and prepare a release

- Updated dependencies [[`044b764`](https://github.com/LedgerHQ/device-sdk-ts/commit/044b764dba7d0b7e6948a8f2de0c7c5ca7373f72), [`b550c02`](https://github.com/LedgerHQ/device-sdk-ts/commit/b550c02bff4ec5cf99d76ee362697bccedc88120)]:
  - @ledgerhq/context-module@1.11.1
  - @ledgerhq/signer-utils@1.1.1
  - @ledgerhq/device-management-kit@0.13.0

## 1.5.0

### Minor Changes

- [#1138](https://github.com/LedgerHQ/device-sdk-ts/pull/1138) [`c79bce9`](https://github.com/LedgerHQ/device-sdk-ts/commit/c79bce92fd0832bbe405e3ef5b452efb6a448a51) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add support to LiFi in Solana signer

- [#1138](https://github.com/LedgerHQ/device-sdk-ts/pull/1138) [`29d4c1c`](https://github.com/LedgerHQ/device-sdk-ts/commit/29d4c1cafdfe3f365fe90d685bdd3a5bdf87db61) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Fix sign Transaction descriptors bug

- [#1138](https://github.com/LedgerHQ/device-sdk-ts/pull/1138) [`c723a92`](https://github.com/LedgerHQ/device-sdk-ts/commit/c723a9254ab4f243047602702e762759bc8d03c4) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Refactor ClearSignContext type and added new SolanaContextType in ContextModule

### Patch Changes

- Updated dependencies [[`c79bce9`](https://github.com/LedgerHQ/device-sdk-ts/commit/c79bce92fd0832bbe405e3ef5b452efb6a448a51), [`29d4c1c`](https://github.com/LedgerHQ/device-sdk-ts/commit/29d4c1cafdfe3f365fe90d685bdd3a5bdf87db61), [`eb243bb`](https://github.com/LedgerHQ/device-sdk-ts/commit/eb243bb343ae5f6434c0c33147f9d11b79c8c3ea), [`c723a92`](https://github.com/LedgerHQ/device-sdk-ts/commit/c723a9254ab4f243047602702e762759bc8d03c4)]:
  - @ledgerhq/context-module@1.11.0
  - @ledgerhq/device-management-kit@0.11.2

## 1.4.1

### Minor Changes

- [#1107](https://github.com/LedgerHQ/device-sdk-ts/pull/1107) [`38485bd`](https://github.com/LedgerHQ/device-sdk-ts/commit/38485bd789a0c8f9c4cecdef7fa19e963ad442f9) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add name attribute to all command objects

### Patch Changes

- [#1070](https://github.com/LedgerHQ/device-sdk-ts/pull/1070) [`2b17ba8`](https://github.com/LedgerHQ/device-sdk-ts/commit/2b17ba859b26af3dea824d7a737095f85c4a503d) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Improve tests to not depend on specific context module changes

- Updated dependencies [[`81c0d0c`](https://github.com/LedgerHQ/device-sdk-ts/commit/81c0d0c5efaad26571534f8a04621d51e49e99e4), [`38485bd`](https://github.com/LedgerHQ/device-sdk-ts/commit/38485bd789a0c8f9c4cecdef7fa19e963ad442f9)]:
  - @ledgerhq/device-management-kit@0.11.0

## 1.4.0

### Minor Changes

- [#1081](https://github.com/LedgerHQ/device-sdk-ts/pull/1081) [`b66d278`](https://github.com/LedgerHQ/device-sdk-ts/commit/b66d278a07505f5864b7f84b9440e9c3ee1f376d) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add message chunking and format to offchain message

### Patch Changes

- Updated dependencies [[`9aea690`](https://github.com/LedgerHQ/device-sdk-ts/commit/9aea690da8dc1b51fd2827d40bbdbfb4541545bd), [`c8bb7a3`](https://github.com/LedgerHQ/device-sdk-ts/commit/c8bb7a39202206bffcd82190fa9e3074e9663dde), [`1fe7a10`](https://github.com/LedgerHQ/device-sdk-ts/commit/1fe7a10f2ea93793ad9125c657ec888c04226335), [`4feb921`](https://github.com/LedgerHQ/device-sdk-ts/commit/4feb9217d67f6981b3a8e58ab51526d0a961a5b1), [`1fe7a10`](https://github.com/LedgerHQ/device-sdk-ts/commit/1fe7a10f2ea93793ad9125c657ec888c04226335)]:
  - @ledgerhq/device-management-kit@0.9.2
  - @ledgerhq/context-module@1.9.0

## 1.3.0

### Minor Changes

- [#1039](https://github.com/LedgerHQ/device-sdk-ts/pull/1039) [`792f0e4`](https://github.com/LedgerHQ/device-sdk-ts/commit/792f0e48f292b3f912acf483d79ed38b4cbe7019) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Polished transaction inspector and transaction options

- [#1018](https://github.com/LedgerHQ/device-sdk-ts/pull/1018) [`3af58c6`](https://github.com/LedgerHQ/device-sdk-ts/commit/3af58c62cc82e37a41b6325bd7fca8aaa0a8ac5a) Thanks [@ofreyssinet-ledger](https://github.com/ofreyssinet-ledger)! - Fix cert address on solana signTransaction

- [#1039](https://github.com/LedgerHQ/device-sdk-ts/pull/1039) [`946b59f`](https://github.com/LedgerHQ/device-sdk-ts/commit/946b59fc1c98d597c45ef834cd0d0723c6b4ca60) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add OCM envelope support in sign message

### Patch Changes

- [#1011](https://github.com/LedgerHQ/device-sdk-ts/pull/1011) [`a995e7f`](https://github.com/LedgerHQ/device-sdk-ts/commit/a995e7fb79bc086593c8ecdb60b0e9792c6f3329) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Change context module mock in test file

## 1.2.0

### Minor Changes

- [#962](https://github.com/LedgerHQ/device-sdk-ts/pull/962) [`b0dab28`](https://github.com/LedgerHQ/device-sdk-ts/commit/b0dab28c33481ea25ff9363ee4173c15c1217cb8) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Fix error 6A81 in signOffChainMsg

- [#879](https://github.com/LedgerHQ/device-sdk-ts/pull/879) [`f4d73bf`](https://github.com/LedgerHQ/device-sdk-ts/commit/f4d73bf3dd94327fa5d8469cd7a981a7595bc0ca) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add Solana SPL support

- [#909](https://github.com/LedgerHQ/device-sdk-ts/pull/909) [`4c1b20a`](https://github.com/LedgerHQ/device-sdk-ts/commit/4c1b20a89a23c8bb0bb683bf475f0a3b1a78c226) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add GenerateTransactionDeviceAction

- [#911](https://github.com/LedgerHQ/device-sdk-ts/pull/911) [`5cd464c`](https://github.com/LedgerHQ/device-sdk-ts/commit/5cd464c3a5c897c3a3a6000c1d8d5cbae6562e45) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Polish TransactionInspector

### Patch Changes

- Updated dependencies [[`a3ba9e5`](https://github.com/LedgerHQ/device-sdk-ts/commit/a3ba9e5b40a437669b32a00bc6150231c04381c3), [`62486e7`](https://github.com/LedgerHQ/device-sdk-ts/commit/62486e7c92998afd0831f19192c8a8dd1bb8d10e), [`23f08d8`](https://github.com/LedgerHQ/device-sdk-ts/commit/23f08d8e4947d34ce839238628590b0431b07b5e), [`090a3ab`](https://github.com/LedgerHQ/device-sdk-ts/commit/090a3ab350f3341b4222971a003738836e635e28), [`efac23f`](https://github.com/LedgerHQ/device-sdk-ts/commit/efac23fc8164d23d27713f30e40e575693d536d4), [`f4d73bf`](https://github.com/LedgerHQ/device-sdk-ts/commit/f4d73bf3dd94327fa5d8469cd7a981a7595bc0ca), [`5c1178c`](https://github.com/LedgerHQ/device-sdk-ts/commit/5c1178cb1e191d1c98bea352879da01e11762612), [`b164403`](https://github.com/LedgerHQ/device-sdk-ts/commit/b16440340617576b0fe4e0db9d8d345a7f37e5cd), [`2a047a8`](https://github.com/LedgerHQ/device-sdk-ts/commit/2a047a8c2eb23a6c3833eeb42e35a43f902f9a8a), [`40bfafc`](https://github.com/LedgerHQ/device-sdk-ts/commit/40bfafcb467723c1364b149e336bc7450d8cf376), [`0df32be`](https://github.com/LedgerHQ/device-sdk-ts/commit/0df32bef22cbfab7bfde2ee5341225b19147543f), [`d090358`](https://github.com/LedgerHQ/device-sdk-ts/commit/d0903582af8a6f0a2df35dcef7b457f3f730a0f4), [`265e902`](https://github.com/LedgerHQ/device-sdk-ts/commit/265e902f22cb647a2dd5ea2e5b789480afd2bd17), [`f1c1949`](https://github.com/LedgerHQ/device-sdk-ts/commit/f1c1949d288cee1369a34978c6e13b1be99e8712), [`ccbf2ef`](https://github.com/LedgerHQ/device-sdk-ts/commit/ccbf2ef37d5d8831711f5e995d25d4697cf250ab)]:
  - @ledgerhq/context-module@2.0.0
  - @ledgerhq/device-management-kit@0.8.0
  - @ledgerhq/signer-utils@2.0.0

## 1.1.1

### Patch Changes

- [#649](https://github.com/LedgerHQ/device-sdk-ts/pull/649) [`1364525`](https://github.com/LedgerHQ/device-sdk-ts/commit/1364525e1092b69700e83819d00df1222dc32dc1) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Factorize device actions calling a task in an app

- [#663](https://github.com/LedgerHQ/device-sdk-ts/pull/663) [`5c4a2d6`](https://github.com/LedgerHQ/device-sdk-ts/commit/5c4a2d624a4196f62051514ec211dca4c618023e) Thanks [@jiyuzhuang](https://github.com/jiyuzhuang)! - Add sendApdu in internal API interface

- [#828](https://github.com/LedgerHQ/device-sdk-ts/pull/828) [`f7e2ad2`](https://github.com/LedgerHQ/device-sdk-ts/commit/f7e2ad2ea1267ab0d868a0c353e21832b0c659f4) Thanks [@paoun-ledger](https://github.com/paoun-ledger)! - Allow to skip opening the application

- [#700](https://github.com/LedgerHQ/device-sdk-ts/pull/700) [`61b17b3`](https://github.com/LedgerHQ/device-sdk-ts/commit/61b17b3df1946b0f3f9370d7bacc243fdfd7880c) Thanks [@valpinkman](https://github.com/valpinkman)! - Update internalApi interface

## 1.1.0

### Patch Changes

- [#626](https://github.com/LedgerHQ/device-sdk-ts/pull/626) [`22d1ec0`](https://github.com/LedgerHQ/device-sdk-ts/commit/22d1ec0298a51aab4ee1e5de14e4d87f00cdc04d) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Improve error handling

- [#627](https://github.com/LedgerHQ/device-sdk-ts/pull/627) [`dc52c78`](https://github.com/LedgerHQ/device-sdk-ts/commit/dc52c78231d9bd51f5549d51df84731df216e79e) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Polish readme

- [#540](https://github.com/LedgerHQ/device-sdk-ts/pull/540) [`8ca777b`](https://github.com/LedgerHQ/device-sdk-ts/commit/8ca777b1ccc835d4922efcbaeff0d32882914eb2) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Remove debug logs

- Updated dependencies [[`a7984cd`](https://github.com/LedgerHQ/device-sdk-ts/commit/a7984cdcbd8e18aec614d6f07fda293971bd61eb), [`a00e30c`](https://github.com/LedgerHQ/device-sdk-ts/commit/a00e30cc1559d364a4654668a6492945de1163f5), [`a56740a`](https://github.com/LedgerHQ/device-sdk-ts/commit/a56740a608dc95ab3545d90666c71aeff2f67212), [`1bf2166`](https://github.com/LedgerHQ/device-sdk-ts/commit/1bf2166776ed16c2adf8a4d9d796a567629f983b), [`8f6907a`](https://github.com/LedgerHQ/device-sdk-ts/commit/8f6907a9fd99546d88520f2d167485ef59f8ca2e), [`df4ef37`](https://github.com/LedgerHQ/device-sdk-ts/commit/df4ef37d39a2e214a06930b7ff3c09cf22befb7f), [`1153a78`](https://github.com/LedgerHQ/device-sdk-ts/commit/1153a78b1b56f1767dae380466a8bc7fd86fec73), [`eafad9e`](https://github.com/LedgerHQ/device-sdk-ts/commit/eafad9e1b39573ad3321413b7adaa0814245da96), [`cc342e5`](https://github.com/LedgerHQ/device-sdk-ts/commit/cc342e5335ef1bc91b82967f6f59808796f88b36), [`8799e83`](https://github.com/LedgerHQ/device-sdk-ts/commit/8799e83c92baeb5ccba53546a3d59867d3d6185c)]:
  - @ledgerhq/device-management-kit@0.6.0
  - @ledgerhq/signer-utils@1.0.3

## 1.0.1

### Patch Changes

- Updated dependencies []:
  - @ledgerhq/device-management-kit@0.5.1
  - @ledgerhq/signer-utils@1.0.2

## 1.0.0

### Minor Changes

- [#441](https://github.com/LedgerHQ/device-sdk-ts/pull/441) [`7dc299f`](https://github.com/LedgerHQ/device-sdk-ts/commit/7dc299ffff00e970ca2934fb4e69687c5a7de5ae) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add GetPubKey command

- [`5085f6d`](https://github.com/LedgerHQ/device-sdk-ts/commit/5085f6dd397b5800849e34f593e71fd9c61c0e40) Thanks [@valpinkman](https://github.com/valpinkman)! - Add solana getAppConfiguration use case

- [#442](https://github.com/LedgerHQ/device-sdk-ts/pull/442) [`85c3d9a`](https://github.com/LedgerHQ/device-sdk-ts/commit/85c3d9a29ba5332247477ce1f7460f4db96688ac) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add DefaultSignerSolana and SolanaAppBinder

- [#451](https://github.com/LedgerHQ/device-sdk-ts/pull/451) [`c11b4b8`](https://github.com/LedgerHQ/device-sdk-ts/commit/c11b4b8cc793f2af70dde4eb0265939e758d0271) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add GetAddressUseCase

- [#489](https://github.com/LedgerHQ/device-sdk-ts/pull/489) [`d9b50a2`](https://github.com/LedgerHQ/device-sdk-ts/commit/d9b50a28e406046d60ccda9c0ae1f217ce7892a1) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add SignTransaction usecase

- [#439](https://github.com/LedgerHQ/device-sdk-ts/pull/439) [`ec81d50`](https://github.com/LedgerHQ/device-sdk-ts/commit/ec81d50bb671ad2616ff3c6e32fe7cecc6c2c988) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add SignerSolana interface and models

### Patch Changes

- [#460](https://github.com/LedgerHQ/device-sdk-ts/pull/460) [`6acddca`](https://github.com/LedgerHQ/device-sdk-ts/commit/6acddca516f1fe3d0b95c31b717e9f59b29e762e) Thanks [@jdabbech-ledger](https://github.com/jdabbech-ledger)! - Rename keyring to signer

- [#449](https://github.com/LedgerHQ/device-sdk-ts/pull/449) [`a598a71`](https://github.com/LedgerHQ/device-sdk-ts/commit/a598a71fc5cc1c5850672632cd95733130cec5db) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Added getAppConfigurationCommand in solana-signer

- [#459](https://github.com/LedgerHQ/device-sdk-ts/pull/459) [`35706ec`](https://github.com/LedgerHQ/device-sdk-ts/commit/35706ec654f8cb6ad3ae5b765c065da9bd074f50) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Add solana SignDataTask and utils

- [#495](https://github.com/LedgerHQ/device-sdk-ts/pull/495) [`3557142`](https://github.com/LedgerHQ/device-sdk-ts/commit/3557142c6e5ebebd8643b93c118bc6591e28154f) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Added custom Solana errors

- [#453](https://github.com/LedgerHQ/device-sdk-ts/pull/453) [`a23980f`](https://github.com/LedgerHQ/device-sdk-ts/commit/a23980f8746f7a804b59e0122b5e92ebf0336ef1) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add SignTransaction Command

- [#460](https://github.com/LedgerHQ/device-sdk-ts/pull/460) [`a99fe1b`](https://github.com/LedgerHQ/device-sdk-ts/commit/a99fe1bfd362b6b5f9e8ee2489d285766e06272a) Thanks [@jdabbech-ledger](https://github.com/jdabbech-ledger)! - Rename SDK to DMK

- [#500](https://github.com/LedgerHQ/device-sdk-ts/pull/500) [`4995a57`](https://github.com/LedgerHQ/device-sdk-ts/commit/4995a57598f6e599d548dc657ebc5ee8c74a320b) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Update documentation

- [#455](https://github.com/LedgerHQ/device-sdk-ts/pull/455) [`6394fc9`](https://github.com/LedgerHQ/device-sdk-ts/commit/6394fc9f502fd2f292b5e9c75605b835dd399b26) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Added SignOffChainMsg

- [#467](https://github.com/LedgerHQ/device-sdk-ts/pull/467) [`925cb91`](https://github.com/LedgerHQ/device-sdk-ts/commit/925cb911297c85ac56d45cdbe0cd4f7e72c2234d) Thanks [@fAnselmi-Ledger](https://github.com/fAnselmi-Ledger)! - Added Solana SignMessageUseCase

- Updated dependencies [[`d6273ed`](https://github.com/LedgerHQ/device-sdk-ts/commit/d6273ed00b61d273ebc42bd5dfa16ce4c5641af5), [`123bec8`](https://github.com/LedgerHQ/device-sdk-ts/commit/123bec87ebd6c23922138c44a397bc72919d88e5), [`64e8886`](https://github.com/LedgerHQ/device-sdk-ts/commit/64e88863fd93c7140c32be5c91fde231293be7be), [`a99fe1b`](https://github.com/LedgerHQ/device-sdk-ts/commit/a99fe1bfd362b6b5f9e8ee2489d285766e06272a), [`55d62f2`](https://github.com/LedgerHQ/device-sdk-ts/commit/55d62f2dfe9cd979c99fbc8f8aeed7909c653807), [`5085f6d`](https://github.com/LedgerHQ/device-sdk-ts/commit/5085f6dd397b5800849e34f593e71fd9c61c0e40), [`afaeb64`](https://github.com/LedgerHQ/device-sdk-ts/commit/afaeb64c1fd2643d74ea8a2cc541c450d78c470c), [`5085f6d`](https://github.com/LedgerHQ/device-sdk-ts/commit/5085f6dd397b5800849e34f593e71fd9c61c0e40), [`9c2daf9`](https://github.com/LedgerHQ/device-sdk-ts/commit/9c2daf90391d5219cfa0f98e500a6f2e1295b454), [`5085f6d`](https://github.com/LedgerHQ/device-sdk-ts/commit/5085f6dd397b5800849e34f593e71fd9c61c0e40), [`629900d`](https://github.com/LedgerHQ/device-sdk-ts/commit/629900d681acdc4398445d4167a70811d041dad4), [`bd19f5c`](https://github.com/LedgerHQ/device-sdk-ts/commit/bd19f5c27f5a74dc9d58bd25fb021a260ff5e602)]:
  - @ledgerhq/device-management-kit@0.4.1
  - @ledgerhq/signer-utils@1.0.1
