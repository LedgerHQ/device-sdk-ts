---
"@ledgerhq/device-signer-kit-ethereum": minor
---

Signing fails explicitly for a field resolved by an ERC-7730 oracle (Trust Service), not supported yet. Maps are now used from Ethereum app 1.25.0, which requires the source of MAP_ENTRY and MAP_REF and refuses a map entry provided twice: an entry looked up by several fields is now provided once
