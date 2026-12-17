This is a new [**React Native**](https://reactnative.dev) project, bootstrapped using [`@react-native-community/cli`](https://github.com/react-native-community/cli).

# Getting Started

⚠️ **IMPORTANT**: Make sure you have completed the [React Native - Environment Setup](https://reactnative.dev/docs/set-up-your-environment) instructions on both iOS and Android targets before proceeding.

## Step 1: Start the Metro Server

First, you will need to start **Metro**, the JavaScript _bundler_ that ships _with_ React Native.

To start Metro, run the following command from the _root_ of your React Native project:

```bash
pnpm start
```

## Step 2: Start your Application

Let Metro Bundler run in its _own_ terminal. Open a _new_ terminal from the _root_ of your React Native project. Run the following command to start your _Android_ or _iOS_ app:

### For Android

```bash
pnpm android
```

### For iOS

```bash
pnpm ios
```

If everything is set up _correctly_, you should see your new app running in your _Android Emulator_ or _iOS Simulator_ shortly provided you have set up your emulator/simulator correctly.

This is one way to run your app — you can also run it directly from within Android Studio and Xcode respectively.

## Step 3: Modifying your App

Now that you have successfully run the app, let's modify it.

1. Open `App.tsx` in your text editor of choice and edit some lines.
2. For **Android**: Press the <kbd>R</kbd> key twice or select **"Reload"** from the **Developer Menu** (<kbd>Ctrl</kbd> + <kbd>M</kbd> (on Window and Linux) or <kbd>Cmd ⌘</kbd> + <kbd>M</kbd> (on macOS)) to see your changes!

   For **iOS**: Hit <kbd>Cmd ⌘</kbd> + <kbd>R</kbd> in your iOS Simulator to reload the app and see your changes!

## Congratulations! :tada:

You've successfully run and modified your React Native App. :partying_face:

### Now what?

- If you want to add this new React Native code to an existing application, check out the [Integration guide](https://reactnative.dev/docs/integration-with-existing-apps).
- If you're curious to learn more about React Native, check out the [Introduction to React Native](https://reactnative.dev/docs/getting-started).

# End-to-end tests

`e2e/` signs an Ethereum transaction through the device mock server: Vitest sets up the mock server session and mocks the Ethereum app's APDU responses, [Maestro](https://maestro.dev) drives the app.

Prerequisites: Maestro and JDK 17, an Android emulator with at least 4 cores and 4 GB of RAM, and a local mock server built with `pnpm --filter @ledgerhq/device-mock-server build`.

```sh
# Terminal 1: the mock server, without Speculos
cd ../device-mock-server && SPECULINHO_URL= node lib/cjs/src/main.js
# Terminal 2: Metro
pnpm start
# Terminal 3: install the debug app, forward the ports, run the test
pnpm e2e:android:build
adb reverse tcp:9752 tcp:9752
pnpm e2e
```

To test the release app instead, which runs the SDK as Hermes bytecode like a production app, skip Metro and install it with `pnpm e2e:android:build:release`. It replaces any debug app on the emulator. Building for your emulator's ABI only is much faster, e.g. `ORG_GRADLE_PROJECT_reactNativeArchitectures=arm64-v8a pnpm e2e:android:build:release` on Apple silicon.

## Nightly suite

`e2e/cases/` holds the cases the `[Tests] Mobile e2e Nightly` workflow runs on the release app every night. They are shaped like the desktop sample's Playwright cases: the same fixtures (`mockClient`, `device`, `signers`, `<kit>Signer`, `speculos`, `disablePolling`), plus `ledgerWallet` for the Ledger Wallet kit, and the same drivers, testIDs and case paths. The drivers run Maestro flows: the subflows in `e2e/subflows/` to move around the app, and steps they build to fill a form.

The signer cases are the desktop's happy-path flows, run against a live Speculos as the desktop's `@speculos` specs are: the local mock server forwards the app's commands to Speculinho, and the `speculos` fixture approves on the emulated screen. Those cases only run with `SPECULOS=1`. Without it, the suite runs the smoke case, the custom lock screen case on the mock server's simulation, and an Ethereum case on fixed device answers. CI can't reach Speculinho yet, so it runs without `SPECULOS=1`; run the Speculos cases locally on the VPN. Once a runner with KVM reaches Speculinho and its Speculos instances, set the repository variables `MOBILE_E2E_RUNNER` to its label and `MOBILE_E2E_SPECULOS` to `1`. A manual run of the workflow can try it first with its `runner` and `speculos` inputs.

A case checks that each action completes, without comparing its output: the unit and desktop suites check outputs, these cases check the code runs on Hermes. The one exception is the ETH case on fixed device answers, which also checks the signature: its answers are fixed, so it can't go stale.

The harness serves a local endpoint on port 9753, where Maestro posts back what it reads on screen, such as the action output `lastResult()` parses.

The context module's origin token comes from the `GATING_TOKEN` environment variable. It is passed to the app as a launch argument and read from the activity's launch options, so it is never built into the app. It does appear in Maestro's command line and logs, which the workflow scrubs before uploading them. The mock server URL and session token are passed the same way, as `mockServerUrl` and `mockServerToken`: the app then starts on that session rather than on Bluetooth and USB devices. Without them, the Settings tab switches between the two.

The app's Signers tab builds every SDK kit when it opens: Ethereum, Bitcoin, Litecoin, Dogecoin, Solana, XRP, the contacts kit, Ledger Wallet and the Ledger Keyring Protocol. `cases/smoke/signers-tab.spec.ts` checks they all load on Hermes.

A case also fails when the app reports a runtime error: an uncaught error, an unhandled promise rejection, or an SDK log naming an API Hermes lacks. The app prints these to logcat as `E2E_RUNTIME_ERROR` lines, and each case's logcat is saved to `e2e/out/`.

The app only provides what the SDK may rely on globally in a React Native app (`polyfills.ts`). `Buffer` isn't one of them: `babel.config.js` gives it only to the libraries that need it, so new code using a global `Buffer` fails the nightly.

```sh
# Terminal 1: the mock server, without Speculos as above
cd ../device-mock-server && SPECULINHO_URL= node lib/cjs/src/main.js
# Terminal 2: with the release app installed
adb reverse tcp:9752 tcp:9752
GATING_TOKEN=<token> pnpm e2e:nightly
# One case only
pnpm e2e:nightly -t "native transfer"
```

To run the Speculos cases too, connect to the VPN and start the mock server so that it proxies to Speculinho:

```sh
# Terminal 1: stop the mock server above first, it holds port 9752
cd ../device-mock-server && node lib/cjs/src/main.js
# Terminal 2
SPECULOS=1 GATING_TOKEN=<token> pnpm e2e:nightly
```

# Troubleshooting

If you can't get this to work, see the [Troubleshooting](https://reactnative.dev/docs/troubleshooting) page.

# Learn More

To learn more about React Native, take a look at the following resources:

- [React Native Website](https://reactnative.dev) - learn more about React Native.
- [Getting Started](https://reactnative.dev/docs/environment-setup) - an **overview** of React Native and how setup your environment.
- [Learn the Basics](https://reactnative.dev/docs/getting-started) - a **guided tour** of the React Native **basics**.
- [Blog](https://reactnative.dev/blog) - read the latest official React Native **Blog** posts.
- [`@facebook/react-native`](https://github.com/facebook/react-native) - the Open Source; GitHub **repository** for React Native.
