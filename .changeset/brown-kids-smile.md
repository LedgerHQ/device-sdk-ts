---
"@ledgerhq/device-signer-kit-solana": minor
---

Upgrade @solana/web3.js to v3 (pinned to 3.0.0 so the signer still installs on Node 22), which is built on @solana/kit. This removes the legacy web3.js v1 dependency tree (bn.js, borsh, jayson, rpc-websockets, superstruct) from the signer. No API change. web3.js v3 needs a global `TextEncoder` at import time: on React Native, use 0.74 or later or install a polyfill. Next.js 14 apps should add `transpilePackages: ["@solana/web3.js"]` (see the README).
