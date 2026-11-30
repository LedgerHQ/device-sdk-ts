# @ledgerhq/device-contacts-kit

## 0.6.0

### Minor Changes

- [#1957](https://github.com/LedgerHQ/device-sdk-ts/pull/1957) [`76d5a03`](https://github.com/LedgerHQ/device-sdk-ts/commit/76d5a03b5a5bc3f596672fc0eb5b9f8a8cc47870) Thanks [@daniel-choinski-ledger](https://github.com/daniel-choinski-ledger)! - Add Solana app support for Contacts: app version requirement and 32-byte public key identifier validation.

### Patch Changes

- [#2066](https://github.com/LedgerHQ/device-sdk-ts/pull/2066) [`c9653f1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c9653f1881baa8faa3c4cd60026d4c3fb83faae0) Thanks [@gre-ledger](https://github.com/gre-ledger)! - Exclude test files from the published package

- Updated dependencies [[`c9653f1`](https://github.com/LedgerHQ/device-sdk-ts/commit/c9653f1881baa8faa3c4cd60026d4c3fb83faae0), [`f98c233`](https://github.com/LedgerHQ/device-sdk-ts/commit/f98c2332184f840a49b412a7ead4d5b47a97b917)]:
  - @ledgerhq/signer-utils@1.3.1
  - @ledgerhq/device-management-kit@1.14.0

## 0.5.0

### Minor Changes

- [#1902](https://github.com/LedgerHQ/device-sdk-ts/pull/1902) [`acf298b`](https://github.com/LedgerHQ/device-sdk-ts/commit/acf298b8deadbed10c516553d4b824015618a0d3) Thanks [@aussedatlo](https://github.com/aussedatlo)! - Add Tron blockchain family and app version requirements for Contacts.

### Patch Changes

- Updated dependencies [[`f4a3bee`](https://github.com/LedgerHQ/device-sdk-ts/commit/f4a3beea6aa3c3764771fbb01caee16c0d2becb7), [`856461c`](https://github.com/LedgerHQ/device-sdk-ts/commit/856461cb582efdcb52ddd371797a646ee20264fe), [`acd0c05`](https://github.com/LedgerHQ/device-sdk-ts/commit/acd0c050d9fbf6f306cd4bf43ad3594272da6b20), [`762139e`](https://github.com/LedgerHQ/device-sdk-ts/commit/762139ee3348882aef30bc17a07328b697c9725f)]:
  - @ledgerhq/device-management-kit@1.9.1

## 0.4.1

### Patch Changes

- [#1864](https://github.com/LedgerHQ/device-sdk-ts/pull/1864) [`3b8b2a0`](https://github.com/LedgerHQ/device-sdk-ts/commit/3b8b2a00bba274239ecd2f7690dddb06899c3dc6) Thanks [@daniel-choinski-ledger](https://github.com/daniel-choinski-ledger)! - Fix Rename Contact failing with 0x686A on OS builds that still require the EDIT
  CONTACT NAME derivation path (e.g. Flex 1.7.0-rc2). The kit now sends the
  `DERIVATION_PATH` (tag 0x69) conditionally, based on the device OS version read
  freshly from the device: OS builds below the model's cutoff
  (`renameDerivationPathRequiredBelowOsVersion`, e.g. `1.7.0-rc3` for Flex) get the
  path they require, while the cutoff build and later (rc3, final, GA) get the
  path-free payload they expect — so no build ever receives the wrong shape. The
  cutoff lives as data in `ContactsVersionRequirements` and can be removed in one
  commit once no in-the-field OS predates it.

Also map 0x686A to an actionable message, and give every address-book command a
sane default for unmapped status words, so a host never receives a bare
`UnknownDeviceExchangeError`.

- [#1863](https://github.com/LedgerHQ/device-sdk-ts/pull/1863) [`d133b46`](https://github.com/LedgerHQ/device-sdk-ts/commit/d133b469fe8f8d93d9f08bf27859e9169b0c49f9) Thanks [@daniel-choinski-ledger](https://github.com/daniel-choinski-ledger)! - Fix Rename Contact failing with a false version-requirement error. The OS
  version guard now reads the firmware version freshly via `GetOsVersion` after
  reaching the dashboard, instead of the device session state (whose
  `firmwareVersion` is often absent when an app was open at start). A
  `GetOsVersion` failure surfaces as the command error itself, not a
  `ContactsVersionRequirementError`.

## 0.4.0

### Minor Changes

- [#1822](https://github.com/LedgerHQ/device-sdk-ts/pull/1822) [`6f51c2e`](https://github.com/LedgerHQ/device-sdk-ts/commit/6f51c2eda5321d30690330459f673c8e0a9044a2) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Add the PROVIDE CONTACT operation, so a signer can have the device show a registered contact name while reviewing.

- [#1840](https://github.com/LedgerHQ/device-sdk-ts/pull/1840) [`30100b5`](https://github.com/LedgerHQ/device-sdk-ts/commit/30100b5a19cd977320a18338c08590a7830b58eb) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Update the Contacts version requirements: raise the minimum OS versions for Stax, Flex and Apex, raise the minimum Ethereum app version, and add Nano X and Nano SP as supported models (Nano S stays unsupported). Version comparison now ignores prerelease and build tags, so a device on a release candidate of a minimum counts as meeting it. Removes `isContactsSupported`: the OS and app minimums gate different operations and are checked independently, so compose them from `resolveContactsVersionRequirements` and `isVersionAtLeast` instead

### Patch Changes

- [#1822](https://github.com/LedgerHQ/device-sdk-ts/pull/1822) [`7e4bc4e`](https://github.com/LedgerHQ/device-sdk-ts/commit/7e4bc4e92c213dcafd34f7f969356bb13d01bf3b) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Stop sending the DERIVATION_PATH TLV on Register Identity and Edit Contact Name. Current embedded apps reject a payload carrying it.

- Updated dependencies [[`30100b5`](https://github.com/LedgerHQ/device-sdk-ts/commit/30100b5a19cd977320a18338c08590a7830b58eb), [`943650b`](https://github.com/LedgerHQ/device-sdk-ts/commit/943650b911a9c9a07c3ad29ea2057eb8a4b99c07)]:
  - @ledgerhq/device-management-kit@1.9.0

## 0.3.1

### Patch Changes

- [#1835](https://github.com/LedgerHQ/device-sdk-ts/pull/1835) [`7a5810a`](https://github.com/LedgerHQ/device-sdk-ts/commit/7a5810a802059d5523bdfddd50617d4614005dc8) Thanks [@OlivierFreyssinet](https://github.com/OlivierFreyssinet)! - Drop the minimum OS version check for Register External Address, Edit External Address Scope, and Edit External Address Identifier — the minimum app version check is sufficient for these app-owned operations. Rename Contact is unaffected, as it is served by the device OS and keeps its OS-only check.

## 0.3.0

### Minor Changes

- [#1803](https://github.com/LedgerHQ/device-sdk-ts/pull/1803) [`8b6e876`](https://github.com/LedgerHQ/device-sdk-ts/commit/8b6e876044963167b24a34e532d6612318c8d844) Thanks [@daniel-choinski-ledger](https://github.com/daniel-choinski-ledger)! - Add `ContactsManager.editExternalAddressIdentifier`: the EDIT IDENTIFIER operation (replace the identifier bytes of an existing external-address entry within a contact group), with a version-guarded device action that opens the app by default, checks the Contacts version requirements, and supports `skipOpenApp`. Rotates only the address-level `hmacRest` and preserves the contact-group `hmacProof`.

- [#1825](https://github.com/LedgerHQ/device-sdk-ts/pull/1825) [`7180695`](https://github.com/LedgerHQ/device-sdk-ts/commit/718069578914efea354c8b81b6e52c8455acc00f) Thanks [@daniel-choinski-ledger](https://github.com/daniel-choinski-ledger)! - Add `ContactsManager.editExternalAddressScope`: the EDIT SCOPE operation (replace the scope of an existing external-address entry within a contact group, keeping the same contact name and identifier), with a version-guarded device action that opens the app by default, checks the Contacts version requirements, and supports `skipOpenApp`. Rotates only the address-level `hmacRest` and preserves the contact-group `hmacProof`.

### Patch Changes

- [#1830](https://github.com/LedgerHQ/device-sdk-ts/pull/1830) [`8d5f425`](https://github.com/LedgerHQ/device-sdk-ts/commit/8d5f425e3d913dc5a6eaa0e83117ce1498e9cf99) Thanks [@daniel-choinski-ledger](https://github.com/daniel-choinski-ledger)! - Stop sending the `DERIVATION_PATH` TLV (tag `0x69`) on the external-address operations — Register External Address, Edit External Address Identifier, and Edit External Address Scope. The current Ethereum app rejects the tag on these ops (`0x6a80`) and no longer requires it; the path was a temporary coin-app requirement and is Ledger-Account only. The path was kit-internal (never part of the public input), so this is not a breaking API change. Note: this requires an Ethereum app build that has dropped the requirement — older apps that still mandate the path will fail these ops.

## 0.2.0

### Minor Changes

- [#1716](https://github.com/LedgerHQ/device-sdk-ts/pull/1716) [`3a10c68`](https://github.com/LedgerHQ/device-sdk-ts/commit/3a10c68db0b6571514dd0b4fd1960c85fb0669d1) Thanks [@daniel-choinski-ledger](https://github.com/daniel-choinski-ledger)! - Scaffold the Contacts (Address Book) kit package following the signer-kit public/internal architecture and dependency-injection conventions. Exposes the `ContactsManager` interface and `ContactsManagerBuilder` (receiving `dmk`, `sessionId`, `appName`), with the DI container binding `dmk`, `sessionId`, `appName`, and `ContactsAppBinder`. No concrete Contacts operations yet — those are added by their dedicated tickets.

- [#1739](https://github.com/LedgerHQ/device-sdk-ts/pull/1739) [`d831ae1`](https://github.com/LedgerHQ/device-sdk-ts/commit/d831ae1b622b0e0d87cb246988da0c087b93976b) Thanks [@daniel-choinski-ledger](https://github.com/daniel-choinski-ledger)! - Add `ContactsManager.registerExternalAddress`: the REGISTER IDENTITY operation (register an external address, either in a new contact group or added to an existing one), with the shared Contacts protocol foundation (TLV serializer, chunked framing, error model, validation) and a version-guarded device action that opens the app by default, checks the Contacts version requirements, and supports `skipOpenApp`

- [#1733](https://github.com/LedgerHQ/device-sdk-ts/pull/1733) [`131a330`](https://github.com/LedgerHQ/device-sdk-ts/commit/131a330511ccc8af0a63548db27237ac029118e3) Thanks [@daniel-choinski-ledger](https://github.com/daniel-choinski-ledger)! - Add Contacts version-requirements API: static per-device-model minimum OS and app versions, with pure `resolveContactsVersionRequirements` / `isContactsSupported` helpers for hosts and an internal session-aware check for Contacts device actions
