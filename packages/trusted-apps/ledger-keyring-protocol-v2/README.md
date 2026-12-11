# Ledger Keyring Protocol v2

Device Management Kit client for LKRP v2. It lives next to the v1 kit (`@ledgerhq/device-trusted-app-kit-ledger-keyring-protocol`), which stays as it is.

The builder has two modes, defined in `lkrpV2Modes`:

- `device`: built with a `dmk` and a `sessionId`. Changes go through intents, and the Ledger device signs.
- `keypair`: built with a member `keyPair`, plus a `rootId` once the key pair is in a tree. The key pair signs, no device is involved.

Each kit works on one tree, known by its `rootId`. The kit keeps only the `rootId` and fetches the tree from the backend when it needs it. A `device` kit gets the `rootId` from `createTree`. A `keypair` kit gets it from the build input or from `requestMembership`. Until the kit has a `rootId`, its other methods return a `LKRPV2TreeNotFoundError`.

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

## Pairing

In `keypair` mode, a key pair joins a tree through a current member, with a QR code and no Ledger device. See ADR-0003 (LKRP v2 pairing API) in architecture-as-code.

- `requestMembership({ channel, streamPath, name, permissions })` asks the peer to add the key pair of the kit. It returns `{ rootId }`, which the kit keeps. Save it, and pass it to `build` at the next launch.
- `acceptMembershipRequest({ channel, streamPath })` adds the key pair of the peer. It needs write access to `streamPath`. It returns `{ member }`.

`channel` sets which side shows the QR code, whatever the role:

- `{ type: "create" }`: the kit gives a URL and a code to show.
- `{ type: "join", url }`: the kit opens the URL, and the user types the code.

The inputs hold only data. When the kit needs the user, the intermediate value holds the function to call. Its `step` comes from `requestMembershipDAStateSteps` or `acceptMembershipRequestDAStateSteps`:

| Step              | Gives                              | On                        |
| ----------------- | ---------------------------------- | ------------------------- |
| `SHOW_URL`        | `url`                              | `channel: create`         |
| `SHOW_CODE`       | `code`                             | `channel: create`         |
| `ENTER_CODE`      | `digits`, `submitCode(code)`       | `channel: join`           |
| `APPROVE_REQUEST` | `request`, `approve()`, `refuse()` | `acceptMembershipRequest` |

The other steps (`CONNECTING`, `PUSHING`, `VERIFY_MEMBERSHIP`) only report progress.

```ts
requester
  .requestMembership({
    streamPath,
    name,
    permissions,
    channel: { type: "join", url },
  })
  .observable.subscribe((state) => {
    if (state.status !== DeviceActionStatus.Pending) return;
    const value = state.intermediateValue;
    if (value.step === requestMembershipDAStateSteps.ENTER_CODE)
      showCodeInput(value.submitCode);
  });
```

Because of these functions, the intermediate value is not plain data: remove them before you log or store it. The kit ignores a late or second call.

> **Note:** This package is a skeleton. Once the kit has a `rootId`, every method that the mode supports returns a `LKRPV2NotImplementedError`. `createTree` does not set the `rootId` yet, so a `device` kit never has one.
