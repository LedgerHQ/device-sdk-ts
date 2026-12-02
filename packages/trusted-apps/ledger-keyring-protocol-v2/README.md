# Ledger Keyring Protocol v2

Device Management Kit client for LKRP v2. It lives next to the v1 kit (`@ledgerhq/device-trusted-app-kit-ledger-keyring-protocol`), which stays as it is.

The builder has two modes:

- `device`: changes go through intents, and the Ledger device signs.
- `keypair`: the member key pair signs, no device is involved.

> **Note:** This package is a skeleton. Every method returns a `LKRPV2NotImplementedError`.
