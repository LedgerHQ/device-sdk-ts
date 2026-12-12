import { NativeModules } from "react-native";

import type { NativeTransportModuleType } from "./types";

// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment -- NativeModules entries are untyped; the cast is enforced by NativeTransportModuleType
export const NativeTransportModule: NativeTransportModuleType =
  NativeModules["LDMKTransportHIDModule"];
