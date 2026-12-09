# Ledger Keyring Protocol v2

Device Management Kit client for LKRP v2. It lives next to the v1 kit (`@ledgerhq/device-trusted-app-kit-ledger-keyring-protocol`), which stays as it is.

The builder has two modes, defined in `lkrpV2Modes`:

- `device`: built with a `dmk` and a `sessionId`. Changes go through intents, and the Ledger device signs.
- `keypair`: built with a member `keyPair` and a `rootId`. The key pair signs, no device is involved.

```ts
const lkrp = new LedgerKeyringProtocolV2Builder({
  config: { baseUrl, apiKey },
})
  .withSecureKeyStore(store)
  .build({ mode: lkrpV2Modes.DEVICE, dmk, sessionId });
```

The app picks the backend with `baseUrl` and passes its Gravity `apiKey`.

Every method except `getEncryptionKey` returns a device action in both modes; in `keypair` mode it completes without any device interaction. `getEncryptionKey` returns a `DmkResult` and only works in `keypair` mode, with the kit's key pair.

The kit authenticates its own backend calls and refreshes its JWT when needed, so no method takes a JWT. `authenticate()` always gets a new JWT from the backend and returns it with the `rootId`, for apps that call the backend themselves (cloudsync). The app keeps that JWT and calls `authenticate()` again when it is rejected.

`addMembers`, `removeMembers`, `closeStream`, `getMembers` and `getEncryptionKey` take a `streamPath`: plain indices without hardening, like `[0, 16]`. The kit derives the full path, which `EncryptionKey.path` returns (`0'/0'/16'/1'`).

```ts
const { observable } = lkrp.getMembers({ streamPath: [0, 16] });
```

> **Note:** This package is a skeleton. Every method returns a `LKRPV2NotImplementedError`.
