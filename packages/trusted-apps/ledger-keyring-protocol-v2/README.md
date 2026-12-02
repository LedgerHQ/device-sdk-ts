# Ledger Keyring Protocol v2

Device Management Kit client for LKRP v2. It lives next to the v1 kit (`@ledgerhq/device-trusted-app-kit-ledger-keyring-protocol`), which stays as it is.

The builder has two modes, defined in `lkrpV2Modes`:

- `device`: built with a `dmk` and a `sessionId`. Changes go through intents, and the Ledger device signs.
- `keypair`: built with a member `keyPair` and a `rootId`. The key pair signs, no device is involved.

```ts
const lkrp = new LedgerKeyringProtocolV2Builder({
  config: { env: LKRPEnv.STAGING },
})
  .withSecureKeyStore(store)
  .build({ mode: lkrpV2Modes.DEVICE, dmk, sessionId });
```

Methods that change the trustchain return a device action in both modes; in `keypair` mode it completes without any device interaction. `getMembers` and `getEncryptionKey` return a `DmkResult`.

> **Note:** This package is a skeleton. Every method returns a `LKRPV2NotImplementedError`.
