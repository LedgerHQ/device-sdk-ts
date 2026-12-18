import { array, boolean, Codec, number, optional, string } from "purify-ts";

import { type MockConfig, mockConfigCodec } from "./Mock";

export type DeviceConnectivityType = "USB" | "BLE";

export interface DeviceApp {
  readonly name: string;
  readonly version: string;
  readonly hash?: string;
}

export const deviceAppCodec = Codec.interface({
  name: string,
  version: string,
  hash: optional(string),
});

/**
 * An installable app known to the mock "app store", keyed by its install
 * `hash`. The secure-channel install flow resolves the hash sent by DMK to one
 * of these entries to learn which app is being installed.
 */
export interface CatalogApp {
  readonly hash: string;
  readonly name: string;
  readonly version: string;
}

export const catalogAppCodec = Codec.interface({
  hash: string,
  name: string,
  version: string,
});

/**
 * A mocked device attached to a session.
 *
 * The device exposes rich metadata (firmware
 * version, installed applications, memory masks) so DMK can build a realistic
 * device session.
 */
export interface Device {
  readonly id: string;
  readonly name: string;
  /** DeviceModelId enum value, e.g. "nanoX", "stax", "flex". */
  readonly device_type: string;
  readonly connectivity_type: string;
  readonly firmware_version?: string;
  readonly apps?: DeviceApp[];
  readonly masks?: number[];
  readonly connected?: boolean;
  /**
   * Whether the device is onboarded. Omitted/`true` reports a normal onboarded
   * device; `false` starts the onboarding simulation (the device reports itself
   * as not onboarded and auto-advances through the onboarding steps as it is
   * polled).
   */
  readonly onboarded?: boolean;
  /**
   * The installed language pack, by name (`"french"`, `"german"`, …). Omitted
   * means the device runs on its built-in English, as one with no pack
   * installed does. Installing a pack over the wire sets it.
   */
  readonly language?: string;
  /**
   * Omitted/`true` for a normal device. `false` keeps the device, its settings
   * and its mocks on the server, but `GET /devices` leaves it out and it cannot
   * connect or receive APDUs, so apps lose it until it is enabled again.
   */
  readonly enabled?: boolean;
}

export const deviceCodec = Codec.interface({
  id: string,
  name: string,
  device_type: string,
  connectivity_type: string,
  firmware_version: optional(string),
  apps: optional(array(deviceAppCodec)),
  masks: optional(array(number)),
  connected: optional(boolean),
  onboarded: optional(boolean),
  language: optional(string),
  enabled: optional(boolean),
});

/**
 * Payload used to attach (POST /devices) or edit (PATCH /devices/:id) a device.
 */
export interface DeviceConfig {
  /**
   * The id of a new device: 1 to 64 letters, digits, `-` or `_`. Omitted means
   * the server picks a random UUID. `POST /devices` and `POST /import` read it;
   * `PATCH /devices/:id` ignores it. Delete a device, then attach it again with
   * the same id, to make a known device go away and come back.
   */
  readonly id?: string;
  readonly name?: string;
  readonly device_type?: string;
  readonly connectivity_type?: string;
  readonly firmware_version?: string;
  readonly apps?: DeviceApp[];
  readonly masks?: number[];
  /** Device-scoped APDU mocks, used when attaching (POST) or importing a device. */
  readonly mocks?: MockConfig[];
  /** Installable apps the mock "app store" can resolve from an install hash. */
  readonly catalog?: CatalogApp[];
  /**
   * Whether the device is onboarded. Omitted/`true` reports a normal onboarded
   * device; `false` starts the onboarding simulation.
   */
  readonly onboarded?: boolean;
  /** The installed language pack, by name (`"french"`, `"german"`, …). */
  readonly language?: string;
  /** `false` disables the device, `true` enables it again. */
  readonly enabled?: boolean;
}

export const deviceConfigCodec = Codec.interface({
  id: optional(string),
  name: optional(string),
  device_type: optional(string),
  connectivity_type: optional(string),
  firmware_version: optional(string),
  apps: optional(array(deviceAppCodec)),
  masks: optional(array(number)),
  mocks: optional(array(mockConfigCodec)),
  catalog: optional(array(catalogAppCodec)),
  onboarded: optional(boolean),
  language: optional(string),
  enabled: optional(boolean),
});
