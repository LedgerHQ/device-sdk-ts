// What the SDK may rely on globally in a React Native app. Buffer is left out:
// babel.config.js gives it only to the libraries that need it, so a new global
// Buffer use fails the e2e nightly instead of being hidden by a polyfill.
import "react-native-get-random-values";
import "text-encoding-polyfill";
