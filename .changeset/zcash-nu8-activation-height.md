---
"@ledgerhq/device-signer-kit-zcash": minor
---

Accept an NU8 activation height with a transparent Zcash transaction, and sign under the NU8 branch id from that height. Keep the `consensusBranchId` of a previous transaction whose input carries no height. Refuse a V7 (ZIP 248) previous transaction with `UnsupportedV7TransactionError` before any APDU.
