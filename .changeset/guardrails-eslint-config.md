---
"@ledgerhq/eslint-config-dsdk": minor
---

Add the guardrails rules: deps/no-deep, the signerKit() and transport() layer presets, and reasons on eslint-disable comments (in signer kits and transports). Every package that uses the base config now also reports unused eslint-disable directives as errors
