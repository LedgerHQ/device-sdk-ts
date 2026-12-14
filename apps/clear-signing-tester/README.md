# Clear Signing Tester

TypeScript CLI that tests Ethereum and Solana transactions using the Ledger Device Management Kit with a [Speculinho](https://ledgerhq.atlassian.net/wiki/spaces/PE/pages/7100399635)-provisioned Speculos emulator.

## How it works

The tester acquires a remote Speculos pod from Speculinho, runs signing tests against it, then releases it. No Docker, no local coin apps required.

## Prerequisites

- **Node.js** 20+

## Installation

```bash
pnpm install
pnpm build:libs
```

## Environment variables

| Variable          | Required                       | Default                                 | Description                                                                  |
| ----------------- | ------------------------------ | --------------------------------------- | ---------------------------------------------------------------------------- |
| `GATING_TOKEN`    | For CAL origin-gated features  | —                                       | Origin token                                                                 |
| `ERC7730_API_URL` | For CAL test mode              | `https://app.devicesdk.ledger-test.com` | The sample app's signer API, see [CAL branch and mode](#cal-branch-and-mode) |
| `SPECULINHO_URL`  | No                             | `https://speculinho.ledgerlabs.net`     | Speculinho operator URL                                                      |
| `SPECULOS_SEED`   | For `solana-transaction-check` | Speculos' default test mnemonic         | Seed that group's emulators boot with: a funded wallet's, see below          |

## Running scenarios

Every test is a **scenario**: a device, a coin app, an action, and its input.
Each one is a file under [`ressources/`](./ressources) that describes how to run
itself, so running one is a selection rather than a bespoke command, and adding
one is a new file rather than a code change.

The unit of work is a **case**, not a scenario. Selected fixtures are flattened
to their individual cases and spread over as many emulators as `--concurrency`
allows, each on its own pod, released when the case ends. So an eighteen-case
fixture is eighteen independent tests rather than one long one: `erc7730:1inch`
takes about 73s over six pods instead of roughly four minutes on one. A pod that
dies costs exactly one case rather than every case after it.

Scenarios whose cases depend on each other declare `"mode": "sequential"` and
run whole on one device — `gating:every-10-tx` counts transactions
on the device, and `contacts:register` asserts the first contact is still there
when the second registers. Splitting either would make it pass without testing
anything.

```bash
# everything
pnpm cs-tester cli test all

# one or more groups
pnpm cs-tester cli test erc7730 gating contacts

# a single scenario
pnpm cs-tester cli test core:complete

# what a CI job runs: one device, everything that supports it
pnpm cs-tester cli test all --device stax --concurrency 6

# see what exists
pnpm cs-tester cli list
```

A selector is `all`, a group name, or a scenario name. Unknown selectors fail
before any emulator is acquired, and a scenario that does not support the
requested `--device` is skipped rather than failed.

### Groups

| Group                       | Devices           | What it covers                                    |
| --------------------------- | ----------------- | ------------------------------------------------- |
| `core`                      | stax, nanox       | Ethereum transaction and typed-data fixtures      |
| `contacts`                  | flex              | Ethereum Address Book registration and signing    |
| `gating`                    | stax, flex        | Unauthenticated callers fall back to gating       |
| `safe`                      | stax, flex        | Safe account address verification                 |
| `erc7730`                   | stax, nanox, flex | Per-dapp calldata descriptors                     |
| `erc7730-typed-data`        | stax, nanox, flex | Per-dapp typed-data descriptors                   |
| `erc7730-typed-data-v2`     | flex              | EIP-712 V2 descriptors                            |
| `solana`                    | stax, nanox, flex | Solana transaction fixtures                       |
| `solana-general-clear-sign` | stax, nanox, flex | Solana general (IDL-based) clear-signing fixtures |
| `solana-transaction-check`  | stax, flex        | Transaction Check on the live backend, CI only    |
| `solana-programs`           | —                 | Live program transactions — disabled, see below   |
| `solana-v1`                 | —                 | Solana v1 fixtures — disabled, see below          |
| `tron`                      | stax, nanox, flex | TRC10/TRC20 transfers, and Address Book on flex   |
| `btc-legacy`                | stax, nanox, flex | Coin apps on the legacy Bitcoin protocol          |

The `erc7730-typed-data-v2` cases assert the title EIP-712 V2 gives a described
message, `Review typed message to <intent>`, and the formatted values, and forbid
V1's `Contract <intent>` field, so a message signed through V1 or signed raw fails
them. The one case that CAL does not describe asserts V2's raw display: a `From`
field and no `Review struct`.

The `solana-programs` group is **disabled**. Its cases pull transactions from an
RPC rather than a fixture, so they carry no `expectedTexts` — and a case with
nothing to assert cannot fail the clear-signing check, since the check passes
when every expected text is found and there are none. A blind signature would
report as clear-signed.

Re-enabling it needs a way for an RPC-derived case to assert what the device
showed. Two smaller obstacles are worth knowing first: the default endpoint
answers the Stake program's address with `-32602 Address is not supported`, and
a public endpoint answers a scan of this size with `429`.

Note develop reports these scenarios green. That is not evidence they work —
develop exits 0 when a scan finds nothing at all.

The `solana:native-staking` scenario checks the signer's basic-flow routing for
native staking. The `Basic flow:` cases (Stake `delegateStake`, `deactivate`,
`withdraw`, alone or as the Ledger Wallet create-and-delegate) must show the
Solana app's native stake screens. The `Generic flow:` cases must stay on
generic clear signing: transactions outside the rule, and shapes the basic flow
can't display (more than one staking operation, ComputeBudget after another
instruction). They assert the basic flow's labels are absent; a wrong route
would also blind-sign them. The fee payer and stake authority are the Speculos
key, so crafting leaves them alone.

The `solana-v1` group is **disabled** until a released Solana app signs v1
transactions: until then the signer refuses every v1 transaction before it
reaches the device. Its cases are earlier fixtures re-encoded as v1 (SIMD-0385)
messages (same accounts and instructions, ComputeBudget values moved into the
v1 config where present), plus a durable-nonce transfer. To switch it on, drop
`"enabled": false` from `ressources/solana-v1/v1-transactions.json` and add
`solana-v1` to the scenarios run by `pull_request.yml` and `nightly_solana.yml`.

The `solana-transaction-check` group tests Transaction Check end to end: the
Solana app, the signer and the live Transaction Check backend. Its scenario
sets the `transactionCheckEnabled` option, so the tester accepts the opt-in
("Yes, enable") instead of declining it. The signer then sends each
transaction to the production Transaction Check API with the run's origin
token (`GATING_TOKEN`), and the device checks the signed report against the
transaction it reviews. Each case expects the verdict line its review should
show in `expectedTexts` — "No threat detected by Transaction Check.",
"Potential risk detected." or "Critical threat detected." — and lists
"Transaction Check unavailable", which the app shows when no valid report
reached it, in `unexpectedTexts`. A scenario with the option is refused unless
every case expects one of those lines, trailing period included: the period
keeps the risk and threat warnings ("… Detected by Transaction_Checks") from
matching. The warning that a risk or threat verdict shows first is accepted,
so the review is still checked to its end. The Nano models have no Transaction
Check, so the option is refused for them, and for any coin app but Solana.

The backend simulates each transaction on mainnet, and a simulation reverts
when its fee payer has no SOL — even for a transaction that moves nothing. The
crafter makes the device the fee payer, and Speculos' default wallet is empty
(and public, so it cannot be funded), so the group needs `SPECULOS_SEED`: the
BIP39 mnemonic of a dedicated test wallet whose `44'/501'/0'` address holds at
least 0.01 SOL and 1 JUP. That covers both cases — a 0.0001 SOL transfer and
a 1 JUP transfer — plus the fee and the rent-exempt minimum; nothing is ever
broadcast, so nothing is spent. Only the scenarios with the option boot on the
seed: every other one keeps the default wallet, whose addresses its expected
texts carry, so one run can mix them. The seed never reaches the logs: the
tester replaces it with `<seed>`.

The group runs only in the Solana nightly, on `develop`, in its own job bound
to the `solana-tx-check` environment. The seed is that environment's
`SPECULOS_SEED` secret, and the environment only accepts `develop`, so no pull
request can read it. Without the variable, `all` skips the group and naming it
fails at once with `needs GH SPECULOS_SEED`. To run it locally, export a funded
wallet's seed.

### Options

| Option                         | Default           | Description                                           |
| ------------------------------ | ----------------- | ----------------------------------------------------- |
| `--device <device>`            | every supported   | Run only scenarios supporting this device             |
| `--concurrency <n>`            | `4`               | How many cases may hold an emulator at once           |
| `--no-split`                   | split             | Run a whole fixture on one emulator, in order         |
| `--log-level <level>`          | `info`            | Console log level                                     |
| `--log-dir <path>`             | —                 | One log file per case                                 |
| `--file-log-level <level>`     | `--log-level`     | File log level                                        |
| `--screenshot-folder-path`     | —                 | Save signing screenshots                              |
| `--speculinho-url <url>`       | `SPECULINHO_URL`  | Speculinho operator URL                               |
| `--speculos-http-timeout <ms>` | `0` (none)        | Timeout for Speculos pod requests                     |
| `--rpc-url <url>`              | Ledger endpoint   | Solana RPC, unused while `solana-programs` is off     |
| `--derivation-path <path>`     | `44'/60'/0'/0/0`  | Ethereum derivation path                              |
| `--solana-derivation-path`     | `44'/501'/0'`     | Solana derivation path                                |
| `--tron-derivation-path`       | `44'/195'/0'/0/0` | Tron derivation path                                  |
| `--os-version <version>`       | defaults file     | Override the default OS version for a one-off run     |
| `--app-eth-version <version>`  | defaults file     | Override the default Ethereum app version             |
| `--app-sol-version <version>`  | defaults file     | Override the default Solana app version               |
| `--app-trx-version <version>`  | defaults file     | Override the default Tron app version                 |
| `--cal-branch <branch>`        | `main`            | CAL branch to read: `main`, `next` or `demo`          |
| `--erc7730-files <files...>`   | —                 | Inject descriptors; they also switch CAL to test mode |

### Scenario files

A scenario file carries its own metadata and its cases, so the catalog is
whatever `ressources/` holds:

```json
{
  "group": "core",
  "name": "erc20",
  "action": "signTransaction",
  "devices": ["stax", "nanox"],
  "coinApp": "Ethereum",
  "mode": "parallel",
  "cases": [{ "rawTx": "0x02f8b4…", "expectedTexts": ["USDT", "5000"] }]
}
```

The selector is `group:name`, so this file is `core:erc20`. The directory it
sits in is free — `erc7730/uniswap/` holds one scenario of each group.

| Field                     | Required | Meaning                                                                                                 |
| ------------------------- | -------- | ------------------------------------------------------------------------------------------------------- |
| `group`, `name`           | yes      | Selector `group:name`; the group is selectable on its own                                               |
| `action`                  | yes      | `signTransaction`, `signTypedData`, `registerContact`, `solanaProgram`                                  |
| `devices`                 | yes      | Devices this scenario supports; a run picks one                                                         |
| `coinApp`                 | yes      | `Ethereum`, `Solana`, `Tron` or a legacy Bitcoin app (see below)                                        |
| `cases`                   | yes\*    | The inputs; `solanaProgram` takes none, its input comes from the RPC                                    |
| `mode`                    | no       | `parallel` (default) or `sequential`                                                                    |
| `osVersion`, `appVersion` | no       | Override the device's pin, together; `osVersion` may map each device to its own OS                      |
| `options`                 | no       | `blindSigningEnabled`, `skipOriginToken`, `addressBook`, `useRpc`, `distill`, `transactionCheckEnabled` |

A case may carry keys prefixed with `_`, which the tester never reads. They are
notes for whoever maintains the fixture — `_txHash` records the transaction this
calldata was taken from on chain, so a case can be traced back to a real
transaction without the tester ever fetching it.

A file counts as a scenario only once it declares an `action`, so plain data
like an address book sits alongside untouched. A malformed scenario file fails
the run and the unit tests by name rather than silently shrinking a selection.

A scenario kept in the repo but not run says so, rather than by being
unreferenced:

```json
{ "enabled": false }
```

Disabled scenarios are skipped by every selector, including `all`. Naming one
explicitly fails with what to do about it, and `cs-tester list` prints them
under the enabled ones. Nine ship disabled today — alternate-chain fixtures
nobody wired up, and three descriptors known to be broken.

### Legacy Bitcoin apps

The `btc-legacy` group signs with `@ledgerhq/device-signer-kit-bitcoin-legacy`,
one scenario per coin app: `Litecoin`, `Dogecoin`, `Bitcoin Cash`,
`Bitcoin Gold`, `Horizen`, `Komodo`, `Dash` and `Digibyte`. The `coinApp`
picks the signer profile, so another coin on the protocol is a profile entry, a
pin and a scenario file.

```bash
pnpm cs-tester cli test btc-legacy --device nanox
```

The legacy protocol has no single transaction to sign, so a case carries
hw-app-btc's `createPaymentTransaction` argument as `transaction`, with hex
strings for its bytes. Each case names its own input paths, so no derivation
path flag applies:

```json
{
  "transaction": {
    "inputs": [[{ "version": "01000000", "inputs": […], "outputs": […], "locktime": "00000000" }, 1, null, null]],
    "associatedKeysets": ["44'/2'/0'/0/0"],
    "outputScriptHex": "01c022…"
  },
  "expectedTexts": ["4.99 LTC", "LcBryeHg1XTFpprQAk3EZTEKzTfMBgLNVX", "0.01 LTC"]
}
```

The cases are the signer's reference transactions, recorded with hw-app-btc.
Their change outputs pay the change path's address on the default Speculos
seed, so the app hides them: the change amount and address are
`unexpectedTexts`.

The `cs-tester` pull-request job runs the group when `signer-btc-legacy` or
the tester changes, and `nightly_btc_legacy.yml` runs it every night on all
three devices.

## App and OS versions

Speculinho requires an explicit app and OS version on every run and resolves no
"latest" of its own, so [`default_versions.json`](./default_versions.json) pins the pair each run
asks for, keyed **device > OS > coin app > app version**:

```json
{
  "stax": {
    "1.10.1": { "Solana": "1.17.1" },
    "1.11.0": { "Ethereum": "1.24.0" }
  },
  "flex": {
    "1.6.1": { "Solana": "1.17.1" },
    "1.7.0": { "Ethereum": "1.24.0" }
  }
}
```

The OS is not chosen separately: an app is pinned under exactly one OS per
device, so `--device flex` plus an Ethereum run resolves `1.7.0` and `1.24.0`.
Pin an app under two OS versions for one device and the lookup fails as ambiguous
rather than guessing.

A scenario needing a different pair states it in its own file:

```json
{
  "group": "contacts",
  "name": "sign",
  "osVersion": "1.7.0-rc2",
  "appVersion": "1.23.0-dev"
}
```

That is how the contacts scenarios reach the Address Book pre-release while the
rest of flex Ethereum stays on the released app. Keep the exception on the
scenario — moving it into `default_versions.json` drags every flex Ethereum run
onto the pre-release, which is what once cost the erc7730 typed-data runs three
cases. A unit test fails if a contacts scenario stops pinning its own version,
and another resolves `default_versions.json` for every scenario and device so a
bad edit fails in CI rather than while acquiring a pod.

The EIP-712 V1 typed-data scenarios (`erc7730-typed-data`, and the typed-data
files of `gating` and `core`) pin Ethereum 1.23.0, the last app the signer drives
through V1: from 1.24.0 it signs typed data through V2. Each device carries 1.23.0
under its own OS, so `osVersion` maps each device to its own:

```json
{
  "osVersion": { "stax": "1.11.0", "nanox": "2.8.0", "flex": "1.7.0" },
  "appVersion": "1.23.0"
}
```

Bumps never move these pins, so V1 keeps running on the last builds that have
it. Every V1 case forbids V2's `Review typed message to` title, and every case
that CAL describes also expects V1's `Contract <intent>` field. A unit test fails
if a V1 typed-data scenario follows `default_versions.json`.

Resolution order is the scenario's own pin first, then `--os-version` /
`--app-eth-version` / `--app-sol-version` for a one-off, then
`default_versions.json`. A scenario pins itself because the feature exists in no
other build, so a blanket flag must not drag it onto a build that answers `6e00`
to the very APDU it tests — the run prints which scenarios it left on their own
pin. Both CI and a local run read the same defaults file, so they cannot
disagree.

Pins are bumped automatically. Every day at 02:00 UTC, the
[`bump_cs_tester_versions`](../../.github/workflows/bump_cs_tester_versions.yml)
workflow reads Speculinho's `/catalogue` and, for each nightly family (ethereum,
solana, tron, btc-legacy) with a newer stable app version, opens a draft PR,
runs that family's nightly on it and comments the result. A green PR is marked
ready; merging stays manual. Dev and RC builds are ignored, and the OS only moves
when the current one does not carry the new version. The same bump runs locally
with `pnpm bump-versions <family>`.

## CAL branch and mode

A run reads one CAL branch, `main` unless `--cal-branch` names another, and
verifies one of CAL's two signature sets:

| Mode   | The device verifies                        | Speculos                    | CAL interceptor |
| ------ | ------------------------------------------ | --------------------------- | --------------- |
| `prod` | CAL's production signatures                | production PKI root (`-p`)  | off             |
| `test` | CAL's staging-key signatures (`test` slot) | its own test root (no `-p`) | on              |

Only `main` carries valid production signatures throughout. On `next`, an entry
has none until the quorum signs it (once or twice a week), or the stale one of
its previous payload, while its `test` signature is re-made on every push. So
any other branch runs in `test` mode, and so does `--erc7730-files`, whose
descriptors the test key signs; `main` without them runs in `prod` mode. Without
either option a run is unchanged: `main`, prod mode, no interceptor.

Test mode starts the CAL interceptor from `@ledgerhq/cal-interceptor` for the
whole process. It relies on the sample app's signer API, at `ERC7730_API_URL`:

- `/api/certificates` serves CAL's certificates for the staging key, re-signed
  with Speculos's test root. They load once at startup, and the run fails there
  if they cannot be loaded;
- metadata-service descriptors, which only carry a prod signature, are fetched
  through its re-signing proxy, `/api/dynamic-descriptor-proxy/…`;
- `--erc7730-files` go through `/api/process-erc7730-descriptor`.

`pnpm sample flask-dev` serves the signer locally on port 5328. The run first
checks `/api/signer-info` and stops if the signer's re-signing proxy is older
than the tester needs, as the deployed sample app can be until its next deploy:
run the signer locally then.

```bash
# CAL next
pnpm cs-tester cli test erc7730 solana --cal-branch next

# Against a local signer
ERC7730_API_URL=http://127.0.0.1:5328 pnpm cs-tester cli test erc7730:uniswap --cal-branch next
```

The run header and the summary name the branch and the mode. On another branch
than `main`, they also name the crypto-assets commit CAL served, from the
`X-Ledger-Commit` header of one request made at startup: `next` moves several
times a day. If it cannot be read, the run warns and carries on.

A branch other than `main` changes nothing for Tron, whose TRC10 descriptors
carry the same prod payload in both signature slots, checked by a key built
into the app, nor for the legacy Bitcoin apps, which use no CAL. The tester
warns when such a run selects them.

Local runs need `GATING_TOKEN`: CAL's `/dapps` answers 403 without an origin
token and 401 with an invalid one, so no calldata descriptor would load.

## ERC7730 Clear Signing Support

Inject custom ERC7730 descriptors to test contracts not yet in the production
CAL. The run is in test mode, see [CAL branch and mode](#cal-branch-and-mode):

```bash
# One descriptor, against a single scenario
pnpm cs-tester cli test erc7730:aave --erc7730-files ./descriptor.json

# Several descriptors
pnpm cs-tester cli test erc7730 --erc7730-files ./d1.json ./d2.json
```

## Logging

```bash
# Verbose console output
pnpm cs-tester cli test core --log-level debug

# One log file per case, at debug level
pnpm cs-tester cli test all --log-dir /tmp/logs --file-log-level debug

# Silent console, verbose files
pnpm cs-tester cli test all --log-level none --log-dir /tmp/logs --file-log-level debug
```

## Screenshots

```bash
pnpm cs-tester cli test core:erc20 --screenshot-folder-path ./screenshots
```

Screenshots are saved as `screenshot_1.png`, `screenshot_2.png`, etc.

### Contacts (Address Book) Support

Two flows, both in the `contacts` group.

**`contacts:register`** checks the Ethereum app's Address Book behaviour: it
registers each contact with `@ledgerhq/device-contacts-kit` and asserts the
review screens. No signing.

```bash
pnpm cs-tester cli test contacts:register
```

```json
[
  {
    "description": "Registering an external address shows the contact name for review",
    "contactName": "Alice",
    "scope": "Ethereum",
    "address": "0xa1b2c3d4e5f60718293a4b5c6d7e8f90a1b2c3d4",
    "chainId": "1",
    "expectedTexts": ["Review contact details", "Alice"]
  }
]
```

**`contacts:sign`** checks the signing side: the scenario names an address book,
which is bound to the signer when it is built, so the review resolves the
recipient to a contact name.

```bash
pnpm cs-tester cli test contacts:sign
```

The proofs in an address-book file are device-issued and seed-bound.
`contacts:register` logs the ones it gets back, which is how `address-book.json`
was produced; re-record them if the pinned device identity or the seed changes. `address-book-rejected.json` carries a flipped
group handle, so the device answers `0x6982` and the transaction signs against the
raw address — the guard that a bad book never costs a signature.

#### Tron

The same three flows exist for Tron, in the `tron` group:
`tron:contacts-register`, `tron:contacts-sign` and `tron:contacts-sign-rejected`,
with their own books under [`ressources/tron/`](./ressources/tron). They read
the same file shape, except that a Tron contact is a base58 address and carries
no chain id — the firmware specification has one for Ethereum only. The chain a
scenario's coin app names decides the family byte, how an address becomes the
identifier the device proves over, and whether a chain id is required, so a
fixture states neither.

```bash
pnpm cs-tester cli test tron:contacts-sign
```

Tron Contacts need app `0.8.0`, the first release with the Address Book
APDU — older apps answer `6a80`/`6e00` to it — so the three scenarios
pin it alongside OS `1.7.0`.

`chainId` is a decimal string or number, since JSON has no bigint.
`unexpectedTexts` asserts a text is **absent**; the negative cases need it, because
"the raw address renders" only means something alongside "the contact name does
not". It works on any signing case, not just contacts ones.

#### Case isolation

A coin app caches provided contacts in RAM for the whole app session, so a
name provided by one case stays resolvable for every later case in the same run.
Give each case its own recipient address; do not reuse one across cases.

#### Requirements

Contacts need an RC firmware pair — the newest _stable_ Ethereum app answers
`6e00 "CLA not supported"` to the first address-book APDU, and that also drops
the Speculos session, so every later case fails as `DeviceSessionNotFound`. The
three contacts scenario files carry that pair themselves, so a contacts run
only needs `--device flex`. The Address Book HMACs are OS syscalls
that 1.6.1 does not implement, which is why the OS pin matters as much as the app
one.

The proofs are also bound to the emulator's user and attestation keys, which
Speculos regenerates on every boot. `SpeculinhoServiceController` pins them so a
recorded address book stays valid across pods; change those pins and the recorded
proofs must be re-recorded.

All six flows run on pull requests via the `cs-tester` job: the Ethereum ones
with the `contacts` group, gated on changes to `signer-eth`,
`device-contacts-kit` or this app, and the Tron ones with the `tron` group,
gated on `signer-trx` or `device-contacts-kit`. The job passes no versions of
its own, so CI and a local run resolve the same pair from the scenario files.

## Cancelling a run

A Speculinho pod stays `ready` until someone posts `/release`, so an interrupted
run has to hand back what it holds. `SIGINT` (Ctrl+C), `SIGTERM` and `SIGHUP`
release every emulator in flight, refuse to acquire more, and exit `130`:

```
^C
SIGINT received, releasing emulators…
Released 6 emulator(s).
```

Anything that kills the process outright — `SIGKILL`, a crashed machine, a
runner reaped mid-job — cannot run that, and strands one pod per worker. Those
have to be released by run id:

```bash
curl -X POST https://speculinho.ledgerlabs.net/release \
  -H 'Content-Type: application/json' -d '{"run_id":"cs-tester-…"}'
```

The ids are in the run's own output, on the `Acquiring Speculinho pod` lines.

## Output

### Exit codes

- **`0`**: All tests passed
- **Non-zero**: Number of failed tests

A case that cannot run because something it relies on went stale, such as a
Solana transaction whose address lookup table was closed or no longer found on chain, fails with
`Needs maintenance: …`. It still counts in the exit code. In the report,
a scenario whose only failures are of that kind gets `🔧 needs maintenance`
instead of `❌ failed` and is listed under `NEEDING MAINTENANCE`. One
real failure in the same scenario keeps it `❌ failed`, and its maintenance cases
are marked `🔧` in that list.

### Status types

- **✅ `clear_signed`**: Transaction/typed data was clear signed – all expected texts found on screen
- **⚠️ `partially_clear_signed`**: Signed successfully but at least one expected text was not visible
- **🙈 `blind_signed`**: Signed with blind signing (clear signing not available)
- **❌ `error`**: Operation failed (device communication failure, parsing error, timeout, etc.)

Clear signing is what every case expects, except one that sets
`"expectBlindSigned": true`. Such a case exists to prove the blind-signing
fallback is still detected, so it passes on `blind_signed` — shown as
`🙈 blind signed (expected)` — and fails if it ever clear-signs or errors.
