import {
  type CatalogApp,
  type Device,
  type DeviceConfig,
  type Mock,
  type MockConfig,
  type Session,
  type SessionExport,
} from "@ledgerhq/device-mockserver-client";
import { type Maybe } from "purify-ts";

import {
  type SessionRecord,
  type SpeculosProxySession,
} from "@internal/session/model/SessionModels";

/**
 * Port for the in-memory store of bearer-token sessions and everything they own
 * (devices, per-device mocks, Speculos proxies). Lookups return `Maybe`; the
 * eviction methods return the Speculos proxies discarded so the caller can
 * release the underlying instances.
 */
export interface SessionRepository {
  // --- Sessions -------------------------------------------------------------
  createSession(): { token: string; expiresAt: number };
  /** Resolve a session from its token, refreshing its sliding TTL. */
  findByToken(token: string): Maybe<SessionRecord>;
  /** Dispose a session; returns its active Speculos proxies. */
  deleteSession(token: string): SpeculosProxySession[];
  toSession(record: SessionRecord): Session;
  size(): number;
  /** Remove expired sessions; returns their active Speculos proxies. */
  sweep(): SpeculosProxySession[];
  /** Override the BIP39 mnemonic used for Speculos acquires in this session. */
  updateSeed(record: SessionRecord, seed: string): void;

  // --- Devices --------------------------------------------------------------
  /** The devices apps can find: disabled ones are left out. */
  listDevices(record: SessionRecord): Device[];
  /**
   * Attach a device with `config.id`, or a random UUID when it is omitted. The
   * caller checks that the id is free: a taken id replaces that device.
   */
  addDevice(record: SessionRecord, config: DeviceConfig): Device;
  findDevice(record: SessionRecord, deviceId: string): Maybe<Device>;
  editDevice(
    record: SessionRecord,
    deviceId: string,
    config: DeviceConfig,
  ): Maybe<Device>;
  /** Delete a device; returns its Speculos proxy if one was active. */
  deleteDevice(
    record: SessionRecord,
    deviceId: string,
  ): { removed: boolean; proxy: Maybe<SpeculosProxySession> };
  setConnected(
    record: SessionRecord,
    deviceId: string,
    connected: boolean,
  ): Maybe<Device>;

  // --- Secure-channel flows -------------------------------------------------
  /** Record that a secure-channel flow runs on this device. */
  bindSecureChannelFlow(
    record: SessionRecord,
    flowId: string,
    deviceId: string,
  ): void;
  /** Read and clear the device a secure-channel flow runs on, if any. */
  takeSecureChannelFlowDevice(
    record: SessionRecord,
    flowId: string,
  ): Maybe<Device>;

  // --- App store (catalog) / pending app operations -------------------------
  /**
   * Exact lookup of a seeded catalog app by its install hash. Used as an offline
   * override; unknown hashes are resolved via the Manager API by the install
   * resolver instead.
   */
  findCatalogAppByHash(record: SessionRecord, hash: string): Maybe<CatalogApp>;
  /**
   * Arm the app a secure-channel install/uninstall targets, to be applied to the
   * device registry when the final install block is acknowledged.
   */
  setPendingAppOperation(
    record: SessionRecord,
    deviceId: string,
    app: CatalogApp,
  ): void;
  /**
   * Apply a device's pending app operation and clear it: removes the app when it
   * is already installed (uninstall), adds it otherwise (install). Idempotent and
   * a no-op when nothing is pending.
   */
  commitPendingAppOperation(
    record: SessionRecord,
    deviceId: string,
  ): Maybe<Device>;
  /**
   * Arm the target `firmware_version` a secure-channel firmware install targets,
   * to be applied to the device registry when the final install block is
   * acknowledged. Used for both the OSU install (`<next>-osu`) and the final
   * firmware install (clean `<next>`).
   */
  setPendingFirmwareOperation(
    record: SessionRecord,
    deviceId: string,
    targetVersion: string,
  ): void;
  /**
   * Apply a device's pending firmware operation and clear it: sets the device's
   * `firmware_version` to the armed target and erases its installed apps, the
   * way a real OS update wipes the app storage — so the follow-up `apps/list`
   * comes back empty and the client reinstalls. Any app operation armed but not
   * yet committed is dropped for the same reason. Idempotent and a no-op when
   * nothing is pending.
   */
  commitPendingFirmwareOperation(
    record: SessionRecord,
    deviceId: string,
  ): Maybe<Device>;

  /**
   * Arm a device's in-flight language-pack load with the language its create
   * command named, or `undefined` when the mock does not know that language.
   */
  setPendingLanguageOperation(
    record: SessionRecord,
    deviceId: string,
    language: string | undefined,
  ): void;
  /** Read and clear a device's armed language-pack language. */
  takePendingLanguageOperation(
    record: SessionRecord,
    deviceId: string,
  ): Maybe<string>;

  // --- Speculos proxy -------------------------------------------------------
  findProxy(
    record: SessionRecord,
    deviceId: string,
  ): Maybe<SpeculosProxySession>;
  setProxy(
    record: SessionRecord,
    deviceId: string,
    session: SpeculosProxySession,
  ): void;
  deleteProxy(
    record: SessionRecord,
    deviceId: string,
  ): Maybe<SpeculosProxySession>;

  // --- Mocks (device-scoped) ------------------------------------------------
  listMocks(record: SessionRecord, deviceId: string): Maybe<Mock[]>;
  addMock(
    record: SessionRecord,
    deviceId: string,
    config: MockConfig,
  ): Maybe<Mock>;
  editMock(
    record: SessionRecord,
    deviceId: string,
    mockId: string,
    config: MockConfig,
  ): Maybe<Mock>;
  deleteMock(record: SessionRecord, deviceId: string, mockId: string): boolean;
  clearMocks(record: SessionRecord, deviceId: string): void;
  consumeResponse(record: SessionRecord, deviceId: string, mock: Mock): string;

  // --- Onboarding simulation ------------------------------------------------
  /** Whether a device is running the onboarding simulation. */
  onboardingActive(record: SessionRecord, deviceId: string): boolean;
  /** The 4-byte GetOsVersion `seFlags` (hex) for the device's current step. */
  currentOnboardingSeFlags(
    record: SessionRecord,
    deviceId: string,
  ): Maybe<string>;
  /** Advance one onboarding step (called per GetOsVersion poll). */
  advanceOnboarding(record: SessionRecord, deviceId: string): void;
  /** Apply a toggleOnboardingEarlyCheck transition (`enter`/`exit`). */
  toggleOnboardingEarlyCheck(
    record: SessionRecord,
    deviceId: string,
    enter: boolean,
  ): void;

  // --- Import / Export ------------------------------------------------------
  exportSession(record: SessionRecord): SessionExport;
  importSession(record: SessionRecord, snapshot: SessionExport): SessionExport;
}
