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

`e2e/cases/` holds the cases the `[Tests] Mobile e2e Nightly` workflow runs on the release app every night. They are shaped like the desktop sample's Playwright cases: same fixtures (`mockClient`, `device`, `deviceActions`, `ethSigner`, `disablePolling`), drivers and `toEqual` assertions. The drivers run the Maestro subflows in `e2e/subflows/`, and `lastResult()` reads the device action output back through a local endpoint on port 9753.

A case also fails when the app reports a runtime error: an uncaught error, an unhandled promise rejection, or an SDK log naming an API Hermes lacks. The app prints these to logcat as `E2E_RUNTIME_ERROR` lines, and each case's logcat is saved to `e2e/out/`.

```sh
# With the mock server running as above, and the release app installed
adb reverse tcp:9752 tcp:9752
pnpm e2e:nightly
# One case only
pnpm e2e:nightly -t "native transfer"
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
