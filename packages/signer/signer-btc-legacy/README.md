# Ledger Bitcoin Legacy Signer Implementation

This module provides the implementation of the Ledger signer of the Device Management Kit for the apps on the legacy Bitcoin protocol (CLA `0xE0`), such as Litecoin, Dogecoin or Bitcoin Cash. Each coin is a profile of this kit: its app name, its error map, its extended public key version, whether it has SegWit and how it signs.

It also exports its inversify module (`btcLegacyModuleFactory`), its tokens (`btcLegacyTypes`) and its services, for the signer kits built on the same protocol, such as `@ledgerhq/device-signer-kit-zcash`.

## Installation

```bash
pnpm add @ledgerhq/device-signer-kit-bitcoin-legacy
```

## Usage

```typescript
import {
  LITECOIN_PROFILE,
  SignerBtcLegacyBuilder,
} from "@ledgerhq/device-signer-kit-bitcoin-legacy";

const signer = new SignerBtcLegacyBuilder({
  dmk,
  sessionId,
  profile: LITECOIN_PROFILE,
}).build();

const { observable, cancel } = signer.getAddress("84'/2'/0'/0/0", {
  checkOnDevice: true,
  addressFormat: "bech32",
});
```

`getAddress` options:

- `checkOnDevice`: display the address on the device for the user to verify. Defaults to `false`.
- `skipOpenApp`: do not open the app before sending the command. Defaults to `false`.
- `addressFormat`: `legacy`, `p2sh`, `bech32` or `cashaddr`. Defaults to `legacy`.

The output holds the `publicKey`, the `address` and the `chainCode`.

### Extended public key

```typescript
const { observable, cancel } = signer.getExtendedPublicKey("84'/2'/0'");
```

The legacy protocol has no command for it: the kit reads the account key and its parent's key with two get address calls, then builds the BIP32 extended key with the profile's `xpubVersion`, as Ledger Wallet does with hw-app-btc. The path needs at least two levels. The output holds the `extendedPublicKey`.

`getExtendedPublicKey` options:

- `skipOpenApp`: do not open the app before sending the commands. Defaults to `false`.

### Transaction

```typescript
const { observable, cancel } = signer.signTransaction({
  inputs: [[previousTransaction, outputIndex, null, sequence]],
  associatedKeysets: ["44'/2'/0'/0/0"],
  changePath: "44'/2'/0'/1/0",
  outputScriptHex,
  lockTime: 0,
});
```

The argument has the shape of hw-app-btc's `createPaymentTransaction` argument, with `Uint8Array`s instead of `Buffer`s:

- `inputs`: for each input, the previous transaction (`version`, `inputs`, `outputs`, `locktime`, and when it has them `nVersionGroupId`, `nExpiryHeight` and `extraData`), the index of the spent output, an optional redeem script in hexadecimal, and an optional sequence (defaults to `0xffffffff`). As in hw-app-btc, the redeem script is only hashed: the signed input script holds the signature and the public key, so P2SH inputs are not supported.
- `associatedKeysets`: the derivation path of each input's key.
- `changePath`: the derivation path of the change output, if any.
- `outputScriptHex`: the serialized outputs, count included.
- `lockTime`: defaults to `0`. `sigHashType`: defaults to the profile's, `SIGHASH_ALL` or, for Bitcoin Cash and Bitcoin Gold, `SIGHASH_ALL | SIGHASH_FORKID`.
- `segwit`: the inputs spend SegWit outputs and are signed with BIP143. They are native with `"bech32"` in `additionals`, P2SH-wrapped otherwise. The kit fails before any APDU when the profile has no SegWit, such as Dogecoin.
- `additionals`: hw-app-btc's flags. The kit reads `"bech32"`, and `"cashaddr"` for a Bitcoin Cash transaction to show its outputs as cashaddr addresses. It ignores the others.

Each profile picks a transaction format (the profile's `transactionFormat`):

- `legacy`: Litecoin (`LITECOIN_PROFILE`), Dogecoin (`DOGECOIN_PROFILE`), Dash (`DASH_PROFILE`), DigiByte (`DIGIBYTE_PROFILE`) and Horizen (`HORIZEN_PROFILE`). Only SegWit inputs are hashed with BIP143.
- `bip143`: Bitcoin Cash (`BITCOIN_CASH_PROFILE`) and Bitcoin Gold (`BITCOIN_GOLD_PROFILE`). Every transaction is hashed with BIP143.
- `sapling`: Komodo (`KOMODO_PROFILE`). Its v4 transactions are hashed with BIP143 with no expiry height, as Ledger Wallet sends them, and the app commits the outputs before signing the inputs.

The output is the signed transaction in hexadecimal.

`signTransaction` options:

- `skipOpenApp`: do not open the app before sending the commands. Defaults to `false`.

The trusted input and signing tasks are services of the module (`btcLegacyTypes.GetTrustedInputTask`, `btcLegacyTypes.SignTransactionTask`). Their format steps are hooks behind `btcLegacyTypes.TrustedInputSerializer` and `btcLegacyTypes.TransactionSerializer`, bound to the profile's format: a kit on another format rebinds them in its container.

### Message

```typescript
const { observable, cancel } = signer.signMessage("44'/2'/0'/0/0", "Hello");
```

The message is a string, UTF-8 encoded, or a `Uint8Array`, of 1 to 65535 bytes: the kit rejects any other length before opening the app. The output holds the signature's `r` and `s` in hexadecimal and its recovery id `v`. Unlike hw-app-btc's `signMessage`, `r` and `s` are prefixed with `0x` and always 32 bytes long, so they can be joined into a compact signature as is.

`signMessage` options:

- `skipOpenApp`: do not open the app before sending the commands. Defaults to `false`.
