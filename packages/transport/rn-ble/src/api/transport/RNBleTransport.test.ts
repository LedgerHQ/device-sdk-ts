/* eslint @typescript-eslint/consistent-type-imports: off */
import { type Platform } from "react-native";
import { BleManager, type Device, State } from "react-native-ble-plx";
import {
  type ApduReceiverServiceFactory,
  type ApduSenderServiceFactory,
  BleDeviceInfos,
  DeviceConnectionStateMachine,
  type DeviceConnectionStateMachineParams,
  type DeviceModelDataSource,
  DeviceModelId,
  type DmkConfig,
  type LoggerPublisherService,
  OpeningConnectionError,
  TransportConnectedDevice,
  TransportDeviceModel,
  type TransportDiscoveredDevice,
} from "@ledgerhq/device-management-kit";
import { Left, Right } from "purify-ts";
import { firstValueFrom, Subject, Subscription } from "rxjs";
import { beforeEach, expect } from "vitest";

import { CONNECTION_LOST_DELAY, SCAN_STOP_DELAY_MS } from "@api/model/Const";
import {
  BleNotSupported,
  BlePermissionsNotGranted,
  BlePoweredOff,
} from "@api/model/Errors";
import { DefaultPermissionsService } from "@api/permissions/DefaultPermissionsService";
import { PermissionsService } from "@api/permissions/PermissionsService";

import { type RNBleApduSenderDependencies } from "./RNBleApduSender";
import { RNBleTransport } from "./RNBleTransport";
import { RNBleTransportFactory } from "./RNBleTransportFactory";

// ===== MOCKS =====
const fakeLogger: LoggerPublisherService = {
  error: vi.fn(),
  info: vi.fn(),
  warn: vi.fn(),
  debug: vi.fn(),
  subscribers: [],
};

const consoleLogger: LoggerPublisherService = {
  error: console.error,
  info: console.info,
  warn: console.warn,
  debug: console.debug,
  subscribers: [],
};

vi.mock("react-native", () => ({
  Platform: {},
  PermissionsAndroid: {},
}));

vi.mock("react-native-ble-plx", () => ({
  Device: vi.fn(),
  State: {
    PoweredOn: "PoweredOn",
    Unknown: "Unknown",
    PoweredOff: "PoweredOff",
    Resetting: "Resetting",
    Unsupported: "Unsupported",
    Unauthorized: "Unauthorized",
  },
  BleError: vi.fn(),
  BleManager: vi.fn().mockReturnValue({
    onStateChange: vi.fn(),
    startDeviceScan: vi.fn(),
    stopDeviceScan: vi.fn(),
    connectToDevice: vi.fn(),
    disconnectFromDevice: vi.fn(),
    cancelDeviceConnection: vi.fn(),
    connectedDevices: vi.fn(),
    monitorCharacteristicForDevice: vi.fn(),
    writeCharacteristicWithoutResponseForDevice: vi.fn(),
    discoverAllServicesAndCharacteristicsForDevice: vi.fn(),
    onDeviceDisconnected: vi.fn(),
    isDeviceConnected: vi.fn(),
  }),
}));

// ===== TEST DATA =====
const FAKE_DEVICE_MODEL = new TransportDeviceModel({
  id: DeviceModelId.FLEX,
  productName: "Ledger Flex",
  usbProductId: 0x70,
  bootloaderUsbProductId: 0x0007,
  usbOnly: false,
  memorySize: 1533 * 1024,
  getBlockSize: () => 32,
  masks: [0x33300000],
});

const IOS_PLATFORM = { OS: "ios" as const } as Platform;
const ANDROID_PLATFORM = { OS: "android" as const } as Platform;
const WINDOWS_PLATFORM = { OS: "windows" as const } as Platform;

// ===== TEST HELPERS =====
class TestTransportBuilder {
  private deviceModelDataSource: DeviceModelDataSource = createFakeDataSource();
  private loggerServiceFactory = () =>
    fakeLogger as unknown as LoggerPublisherService;
  private apduSenderServiceFactory =
    (() => {}) as unknown as ApduSenderServiceFactory;
  private apduReceiverServiceFactory =
    (() => {}) as unknown as ApduReceiverServiceFactory;
  private bleManager = new BleManager();
  private platform: Platform = IOS_PLATFORM;
  private permissionsService: PermissionsService =
    new DefaultPermissionsService();
  private deviceConnectionStateMachineFactory?: (
    args: DeviceConnectionStateMachineParams<RNBleApduSenderDependencies>,
  ) => DeviceConnectionStateMachine<RNBleApduSenderDependencies>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private deviceApduSenderFactory?: (args: any, loggerFactory: any) => any;
  private scanThrottleDelayMs: number = 1000;

  withDeviceModelDataSource(dataSource: DeviceModelDataSource) {
    this.deviceModelDataSource = dataSource;
    return this;
  }

  withPlatform(platform: Platform) {
    this.platform = platform;
    return this;
  }

  withPermissionsService(permissions: PermissionsService) {
    this.permissionsService = permissions;
    return this;
  }

  withBleManager(bleManager: BleManager) {
    this.bleManager = bleManager;
    return this;
  }

  withDeviceConnectionStateMachineFactory(
    factory: (
      args: DeviceConnectionStateMachineParams<RNBleApduSenderDependencies>,
    ) => DeviceConnectionStateMachine<RNBleApduSenderDependencies>,
  ) {
    this.deviceConnectionStateMachineFactory = factory;
    return this;
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  withDeviceApduSenderFactory(factory: (args: any, loggerFactory: any) => any) {
    this.deviceApduSenderFactory = factory;
    return this;
  }

  withLogger(logger: LoggerPublisherService = consoleLogger) {
    this.loggerServiceFactory = () => logger;
    return this;
  }

  withScanThrottleDelayMs(delayMs: number) {
    this.scanThrottleDelayMs = delayMs;
    return this;
  }

  build(): RNBleTransport {
    return new RNBleTransport(
      this.deviceModelDataSource,
      this.loggerServiceFactory,
      this.apduSenderServiceFactory,
      this.apduReceiverServiceFactory,
      this.bleManager,
      this.platform,
      this.permissionsService,
      this.scanThrottleDelayMs,
      this.deviceConnectionStateMachineFactory,
      this.deviceApduSenderFactory,
    );
  }
}

function createFakeDataSource() {
  const getBluetoothServicesMock = vi.fn(() => ["ledgerId"]);
  const getBluetoothServicesInfosMock = vi.fn(() => ({
    ledgerId: new BleDeviceInfos(
      FAKE_DEVICE_MODEL,
      "serviceUuid",
      "notifyUuid",
      "writeCmdUuid",
      "readCmdUuid",
    ),
  }));

  return {
    getBluetoothServices: getBluetoothServicesMock,
    getBluetoothServicesInfos: getBluetoothServicesInfosMock,
    getAllDeviceModels: vi.fn(),
    getDeviceModel: vi.fn(),
    filterDeviceModels: vi.fn(),
  } as unknown as DeviceModelDataSource;
}

function createMockDevice(overrides: Partial<Device> = {}): Device {
  return {
    id: "deviceId",
    localName: "deviceName",
    serviceUUIDs: ["ledgerId"],
    services: vi.fn().mockResolvedValue([{ uuid: "ledgerId" }]),
    ...overrides,
  } as unknown as Device;
}

function createMockBleManager(
  overrides: Partial<BleManager> = {},
  initialState: State = State.PoweredOn,
): BleManager {
  const mockBleManager = {
    onStateChange: vi
      .fn()
      .mockImplementation(
        (listener: (state: State) => void, emitInitialState: boolean) => {
          if (emitInitialState) listener(initialState);
          return { remove: vi.fn() };
        },
      ),
    startDeviceScan: vi.fn(),
    stopDeviceScan: vi.fn(),
    connectToDevice: vi.fn(),
    disconnectFromDevice: vi.fn(),
    cancelDeviceConnection: vi.fn(),
    connectedDevices: vi.fn().mockResolvedValue([]),
    monitorCharacteristicForDevice: vi.fn(),
    writeCharacteristicWithoutResponseForDevice: vi.fn(),
    discoverAllServicesAndCharacteristicsForDevice: vi.fn(),
    onDeviceDisconnected: vi.fn(),
    isDeviceConnected: vi.fn(),
    state: vi.fn(),
    ...overrides,
  } as unknown as BleManager;

  return mockBleManager;
}

// ===== TEST SUITES =====
describe("RNBleTransportFactory", () => {
  it("should return a RNBleTransport", () => {
    const fakeArgs = {
      deviceModelDataSource:
        createFakeDataSource() as unknown as DeviceModelDataSource,
      loggerServiceFactory: () =>
        fakeLogger as unknown as LoggerPublisherService,
      apduSenderServiceFactory:
        (() => {}) as unknown as ApduSenderServiceFactory,
      apduReceiverServiceFactory:
        (() => {}) as unknown as ApduReceiverServiceFactory,
      config: {} as DmkConfig,
    };

    const transport = RNBleTransportFactory(fakeArgs);

    expect(transport).toBeInstanceOf(RNBleTransport);
  });
});

describe("RNBleTransport", () => {
  let subscription: Subscription | undefined;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
  });

  afterEach(() => {
    if (subscription) {
      subscription.unsubscribe();
    }
  });

  describe("BLE state monitoring", () => {
    test("the constructor should call BleManager.onStateChange with a parameter requesting the initial state", () => {
      const mockedOnStateChange = vi.fn();

      new TestTransportBuilder()
        .withBleManager(
          createMockBleManager({
            onStateChange: mockedOnStateChange,
          }),
        )
        .build();

      expect(mockedOnStateChange).toHaveBeenCalledWith(
        expect.any(Function),
        true,
      );
    });

    describe("observeBleState", () => {
      it("should emit the initial BLE state", async () => {
        const mockedOnStateChange = vi
          .fn()
          .mockImplementation(
            (listener: (state: State) => void, emitInitialState: boolean) => {
              if (emitInitialState) listener(State.PoweredOn);
              return { remove: vi.fn() };
            },
          );
        const transport = new TestTransportBuilder()
          .withBleManager(
            createMockBleManager({
              onStateChange: mockedOnStateChange,
            }),
          )
          .build();

        const observable = transport.observeBleState();

        const initialState = await firstValueFrom(observable);

        expect(initialState).toBe(State.PoweredOn);
      });

      it("should emit the new BLE state values", async () => {
        const statesSubject = new Subject<State>();

        const transport = new TestTransportBuilder()
          .withBleManager(
            createMockBleManager({
              onStateChange: (listener: (state: State) => void) => {
                listener(State.PoweredOn);
                statesSubject.subscribe((newState) => listener(newState));
                return { remove: vi.fn() };
              },
            }),
          )
          .build();

        const observable = transport.observeBleState();

        // When a new state is emitted
        statesSubject.next(State.PoweredOff);

        // Then observeBleState should emit the new state
        const newState = await firstValueFrom(observable);
        expect(newState).toBe(State.PoweredOff);

        // When a new state is emitted
        statesSubject.next(State.Resetting);

        // Then observeBleState should emit the new state
        const newState2 = await firstValueFrom(observable);
        expect(newState2).toBe(State.Resetting);
      });

      it("should recover from an Unknown state by calling BleManager.state() method and emitting the new state", async () => {
        vi.useFakeTimers();
        const statesSubject = new Subject<State>();

        const mockedStateFunction = vi.fn().mockImplementation(() => {
          return new Promise((resolve) => {
            setTimeout(() => {
              resolve(State.PoweredOn);
            }, 10);
          });
        });

        const transport = new TestTransportBuilder()
          .withBleManager(
            createMockBleManager({
              state: mockedStateFunction,
              onStateChange: (listener: (state: State) => void) => {
                statesSubject.subscribe((newState) => listener(newState));
                return { remove: vi.fn() };
              },
            }),
          )
          .build();

        const observable = transport.observeBleState();
        statesSubject.next(State.PoweredOff);

        expect(mockedStateFunction).not.toHaveBeenCalled();

        // Emit new state Unknown
        statesSubject.next(State.Unknown);

        // The value Unknown should be emitted
        const newState = await firstValueFrom(observable);
        expect(newState).toBe(State.Unknown);

        // BleManager.state() should be called
        expect(mockedStateFunction).toHaveBeenCalled();

        vi.advanceTimersByTime(11);

        await Promise.resolve();

        // And the value returned by BleManager.state() should be emitted
        const newState2 = await firstValueFrom(observable);
        expect(newState2).toBe(State.PoweredOn);
      });
    });
  });

  describe("getIdentifier", () => {
    it("should return rnBleTransportIdentifier", () => {
      const transport = new TestTransportBuilder().build();
      const identifier = transport.getIdentifier();
      expect(identifier).toStrictEqual("RN_BLE");
    });
  });

  describe("isSupported", () => {
    it("should return true if platform is ios", () => {
      const transport = new TestTransportBuilder()
        .withPlatform(IOS_PLATFORM)
        .build();

      const isSupported = transport.isSupported();

      expect(isSupported).toBe(true);
    });

    it("should return true if platform is android", () => {
      const transport = new TestTransportBuilder()
        .withPlatform(ANDROID_PLATFORM as Platform)
        .build();

      const isSupported = transport.isSupported();

      expect(isSupported).toBe(true);
    });

    it("should return false if platform is not android nor ios", () => {
      const transport = new TestTransportBuilder()
        .withPlatform(WINDOWS_PLATFORM)
        .build();

      const isSupported = transport.isSupported();

      expect(isSupported).toBe(false);
    });
  });

  describe("startDiscovering", () => {
    it("should emit an empty array", () =>
      new Promise((done, reject) => {
        const transport = new TestTransportBuilder()
          .withPlatform(IOS_PLATFORM)
          .withDeviceModelDataSource(
            createFakeDataSource() as unknown as DeviceModelDataSource,
          )
          .build();

        const observable = transport.startDiscovering();

        subscription = observable.subscribe({
          next: (discoveredDevice) => {
            try {
              expect(discoveredDevice).toStrictEqual([]);
            } catch (e) {
              reject(e);
            }
          },
          error: (e) => {
            reject(e);
            throw e;
          },
          complete: () => {
            done(undefined);
          },
        });
      }));
  });

  describe("stopDiscovering", () => {
    it("should do nothing: unsubscribing is what stops the scan", async () => {
      // GIVEN
      const stopDeviceScan = vi.fn();
      const bleManager = createMockBleManager({
        stopDeviceScan,
        connectedDevices: vi.fn().mockResolvedValueOnce([]),
      });

      const transport = new TestTransportBuilder()
        .withBleManager(bleManager)
        .withPlatform(IOS_PLATFORM)
        .withDeviceModelDataSource(
          createFakeDataSource() as unknown as DeviceModelDataSource,
        )
        .build();

      // WHEN
      await transport.stopDiscovering();

      // THEN
      expect(stopDeviceScan).not.toHaveBeenCalled();
    });
  });

  describe("listenToAvailableDevices", () => {
    it("should emit an error if platform is not android nor ios", async () => {
      const transport = new TestTransportBuilder()
        .withBleManager(createMockBleManager())
        .withPlatform(WINDOWS_PLATFORM)
        .build();

      return new Promise((done, reject) => {
        transport.listenToAvailableDevices().subscribe({
          error: (e) => {
            try {
              expect(e).toBeInstanceOf(BleNotSupported);
            } catch (innerError) {
              reject(innerError);
            }
            done(undefined);
          },
          complete: () => {
            reject(new Error("Should not complete"));
          },
        });
      });
    });

    it("should emit an error if BLE state is PoweredOff", async () => {
      const transport = new TestTransportBuilder()
        .withBleManager(createMockBleManager({}, State.PoweredOff))
        .build();

      const observable = transport.listenToAvailableDevices();

      let caughtError: unknown;
      await firstValueFrom(observable).catch((e) => {
        caughtError = e;
      });

      expect(caughtError).toBeInstanceOf(BlePoweredOff);
    });

    describe("permissions check", () => {
      const checkPermissions = vi.fn();
      const requestPermissions = vi.fn();

      const mockedPermissionsService = {
        checkRequiredPermissions: checkPermissions,
        requestRequiredPermissions: requestPermissions,
      };

      const startDeviceScan = vi.fn().mockImplementation(async () => {});
      const bleManager = createMockBleManager({
        startDeviceScan: startDeviceScan,
        stopDeviceScan: vi.fn(),
        connectedDevices: vi.fn().mockResolvedValue([]),
        onDeviceDisconnected: vi.fn(),
        isDeviceConnected: vi.fn(),
        onStateChange: (listener: (state: State) => void) => {
          listener(State.PoweredOn);
          return { remove: vi.fn() };
        },
      });

      it("should call checkPermissions", async () => {
        const transport = new TestTransportBuilder()
          .withBleManager(bleManager)
          .withPlatform(IOS_PLATFORM)
          .withPermissionsService(mockedPermissionsService)
          .build();

        const observable = transport.listenToAvailableDevices();

        await firstValueFrom(observable).catch((e) => {
          expect(e).toBeInstanceOf(BlePermissionsNotGranted);
        });

        expect(checkPermissions).toHaveBeenCalled();
      });

      it("should call BleManager.startDeviceScan if checkPermissions resolves to true", async () => {
        checkPermissions.mockResolvedValue(true);

        const transport = new TestTransportBuilder()
          .withBleManager(bleManager)
          .withPlatform(IOS_PLATFORM)
          .withPermissionsService(mockedPermissionsService)
          .build();

        const observable = transport.listenToAvailableDevices();

        await firstValueFrom(observable).catch((e) => {
          expect(e).toBeInstanceOf(BlePermissionsNotGranted);
        });

        expect(startDeviceScan).toHaveBeenCalled();
      });

      it("should call requestPermissions if checkPermissions resolves to false", async () => {
        checkPermissions.mockResolvedValue(false);

        const transport = new TestTransportBuilder()
          .withBleManager(bleManager)
          .withPlatform(IOS_PLATFORM)
          .withPermissionsService(mockedPermissionsService)
          .build();

        const observable = transport.listenToAvailableDevices();

        await firstValueFrom(observable).catch(() => {});

        expect(requestPermissions).toHaveBeenCalled();
      });

      it("should call BleManager.startDeviceScan if requestPermissions resolves to true", async () => {
        checkPermissions.mockResolvedValue(false);
        requestPermissions.mockResolvedValue(true);

        const transport = new TestTransportBuilder()
          .withBleManager(bleManager)
          .withPlatform(IOS_PLATFORM)
          .withPermissionsService(mockedPermissionsService)
          .build();

        const observable = transport.listenToAvailableDevices();
        await firstValueFrom(transport.observeBleState());
        await firstValueFrom(observable);

        expect(startDeviceScan).toHaveBeenCalled();
      });

      it("should emit an error if checkPermissions and requestPermissions resolve to false", async () => {
        checkPermissions.mockResolvedValue(false);
        requestPermissions.mockResolvedValue(false);

        const transport = new TestTransportBuilder()
          .withBleManager(bleManager)
          .withPlatform(IOS_PLATFORM)
          .withPermissionsService(mockedPermissionsService)
          .build();

        const observable = transport.listenToAvailableDevices();

        return new Promise((done, reject) => {
          observable.subscribe({
            error: (e) => {
              try {
                expect(e).toBeInstanceOf(BlePermissionsNotGranted);
              } catch (innerError) {
                reject(innerError);
              }
              done(undefined);
            },
            complete: () => {
              reject(new Error("Should not complete"));
            },
          });
        });
      });
    });

    it("should return already connected devices and scanned devices", () =>
      new Promise((done, reject) => {
        let scanInterval: NodeJS.Timeout | null = null;

        const connectedDevice = createMockDevice({
          id: "aConnectedDeviceId",
          localName: "aConnectedDeviceName",
        });

        const startScan = vi
          .fn()
          .mockImplementation(async (_uuids, _options, listener) => {
            scanInterval = setInterval(() => {
              // eslint-disable-next-line @typescript-eslint/no-unsafe-call
              listener(null, {
                id: "aScannedDeviceId",
                localName: "aScannedDeviceName",
                serviceUUIDs: ["ledgerId"],
                rssi: 1,
              });
            }, 10);

            // eslint-disable-next-line @typescript-eslint/no-unsafe-call
            listener(null, {
              id: "aNonLedgerScannedDeviceId",
              localName: "aNonLedgerScannedDeviceName",
              serviceUUIDs: ["notLedgerId"],
              rssi: 2,
            });
          });

        const stopScan = vi.fn().mockImplementation(() => {
          if (scanInterval) {
            clearInterval(scanInterval);
            scanInterval = null;
          }
        });

        const bleManager = createMockBleManager({
          connectedDevices: vi.fn().mockResolvedValue([connectedDevice]),
          startDeviceScan: startScan,
          stopDeviceScan: stopScan,
          onDeviceDisconnected: vi.fn(),
          isDeviceConnected: vi.fn(),
          onStateChange: (listener: (state: State) => void) => {
            listener(State.PoweredOn);
            return { remove: vi.fn() };
          },
        });

        const transport = new TestTransportBuilder()
          .withBleManager(bleManager)
          .withPlatform(IOS_PLATFORM)
          .withDeviceModelDataSource(
            createFakeDataSource() as unknown as DeviceModelDataSource,
          )
          .withScanThrottleDelayMs(1) // Use very fast throttle for tests
          .build();

        const availableDevicesEvents: TransportDiscoveredDevice[][] = [];

        subscription = transport.listenToAvailableDevices().subscribe({
          next: (devices) => {
            availableDevicesEvents.push(devices);
            if (availableDevicesEvents.length === 2) {
              try {
                expect(availableDevicesEvents).toEqual([
                  [
                    {
                      id: "aConnectedDeviceId",
                      name: "aConnectedDeviceName",
                      deviceModel: FAKE_DEVICE_MODEL,
                      transport: "RN_BLE",
                      rssi: undefined,
                    },
                  ],
                  [
                    {
                      id: "aConnectedDeviceId",
                      name: "aConnectedDeviceName",
                      deviceModel: FAKE_DEVICE_MODEL,
                      transport: "RN_BLE",
                      rssi: undefined,
                    },
                    {
                      id: "aScannedDeviceId",
                      name: "aScannedDeviceName",
                      deviceModel: FAKE_DEVICE_MODEL,
                      transport: "RN_BLE",
                      rssi: 1,
                    },
                  ],
                ]);
                done(undefined);
              } catch (e) {
                reject(e);
              }
            }
          },
        });
      }));

    it("should propagate the error if startDeviceScan throws an error", () => {
      const scanError = new Error("startDeviceScan error");
      const startScan = vi.fn().mockRejectedValueOnce(scanError);

      const transport = new TestTransportBuilder()
        .withBleManager(createMockBleManager({ startDeviceScan: startScan }))
        .build();

      const observable = transport.listenToAvailableDevices();

      return new Promise((done, reject) => {
        observable.subscribe({
          error: (observedError) => {
            try {
              expect(observedError).toBe(scanError);
              done(undefined);
            } catch (expectError) {
              reject(expectError);
            }
          },
          complete: () => reject(new Error("Should not complete")),
        });
      });
    });

    it("should propagate the error if startDeviceScan emits an error", () => {
      const scanError = new Error("startDeviceScan error");
      const startScan = vi
        .fn()
        .mockImplementation(
          async (
            _uuids,
            _options,
            listener: (error: Error | null, device: Device) => void,
          ) => {
            listener(scanError, {} as Device);
          },
        );

      const transport = new TestTransportBuilder()
        .withBleManager(createMockBleManager({ startDeviceScan: startScan }))
        .build();

      const observable = transport.listenToAvailableDevices();

      return new Promise((done, reject) => {
        observable.subscribe({
          error: (observedError) => {
            try {
              expect(observedError).toBe(scanError);
              done(undefined);
            } catch (expectError) {
              reject(expectError);
            }
            done(undefined);
          },
          complete: () => reject(new Error("Should not complete")),
        });
      });
    });

    it("should propagate an error if startDeviceScan emits a null device", () => {
      const startScan = vi
        .fn()
        .mockImplementation(
          async (
            _uuids,
            _options,
            listener: (error: Error | null, device: Device | null) => void,
          ) => {
            listener(null, null);
          },
        );

      const transport = new TestTransportBuilder()
        .withBleManager(createMockBleManager({ startDeviceScan: startScan }))
        .build();

      const observable = transport.listenToAvailableDevices();

      return new Promise((done, reject) => {
        observable.subscribe({
          error: (observedError) => {
            try {
              expect(observedError).toEqual(
                new Error("Null device in startDeviceScan callback"),
              );
              done(undefined);
            } catch (expectError) {
              reject(expectError);
            }
          },
        });
      });
    });

    it("should recover from a scanning error, allowing next calls of listenToAvailableDevices to succeed and emit the devices", async () => {
      vi.useFakeTimers();
      const scanError = new Error("A Scan Error");
      const startScan = vi.fn().mockRejectedValueOnce(scanError);

      const transport = new TestTransportBuilder()
        .withBleManager(createMockBleManager({ startDeviceScan: startScan }))
        .build();

      const observable1 = transport.listenToAvailableDevices();

      let caughtError: unknown;
      await firstValueFrom(observable1).catch((e) => {
        caughtError = e;
      });

      expect(caughtError).toBe(scanError);

      startScan.mockImplementation(async (_uuids, _options, listener) => {
        listener(null, {
          id: "aScannedDeviceId",
          localName: "aScannedDeviceName",
          serviceUUIDs: ["ledgerId"],
          rssi: 1,
        });
      });

      const observable2 = transport.listenToAvailableDevices();

      vi.advanceTimersByTime(2000);

      const devices = await firstValueFrom(observable2).catch(() => {
        throw new Error(
          "Caught error in second observable, this should not happen if listenToAvailableDevices recovers from the scanning error",
        );
      });

      expect(devices).toEqual([
        {
          id: "aScannedDeviceId",
          name: "aScannedDeviceName",
          deviceModel: FAKE_DEVICE_MODEL,
          transport: "RN_BLE",
          rssi: 1,
        },
      ]);
    });

    /**
     * Spec for when the list of available devices reaches the user:
     * 1. The devices already known (connected) are emitted right away, even
     *    if the list is incomplete because the scan has found nothing yet.
     * 2. The full list (connected + scanned) is emitted as soon as the first
     *    device is scanned.
     * 3. After that, updates are emitted at most once per second.
     * 4. Updates continue when the scan reports nothing, so a device that
     *    stopped advertising is removed from the list.
     */
    describe("when the device list is emitted", () => {
      // The real throttle delay: these tests use the default 1000 ms.
      const UPDATE_INTERVAL_MS = 1000;

      const CONNECTED_DEVICE = {
        id: "aConnectedDeviceId",
        name: "aConnectedDeviceName",
        deviceModel: FAKE_DEVICE_MODEL,
        transport: "RN_BLE",
        rssi: undefined,
      };
      const SCANNED_DEVICE = {
        id: "aScannedDeviceId",
        name: "aScannedDeviceName",
        deviceModel: FAKE_DEVICE_MODEL,
        transport: "RN_BLE",
        rssi: 1,
      };

      type ScanListener = (error: null, device: Partial<Device>) => void;

      // react-native-ble-plx calls the scan listener from a native event,
      // after startDeviceScan has returned. The mocks call it from timers: a
      // listener called synchronously would not reproduce the real timing.
      function scanThat(report: (listener: ScanListener) => void) {
        return vi
          .fn()
          .mockImplementation(
            (_uuids: string[], _options: unknown, listener: ScanListener) => {
              report(listener);
              return Promise.resolve();
            },
          );
      }

      function reportScannedDevice(listener: ScanListener) {
        listener(null, {
          id: SCANNED_DEVICE.id,
          localName: SCANNED_DEVICE.name,
          serviceUUIDs: ["ledgerId"],
          rssi: SCANNED_DEVICE.rssi,
        });
      }

      function buildTransport({
        startDeviceScan,
        connectedDevices,
      }: {
        startDeviceScan: ReturnType<typeof vi.fn>;
        connectedDevices: Device[];
      }) {
        return new TestTransportBuilder()
          .withBleManager(
            createMockBleManager({
              connectedDevices: vi.fn().mockResolvedValue(connectedDevices),
              startDeviceScan,
              stopDeviceScan: vi.fn(),
              onDeviceDisconnected: vi.fn(),
              isDeviceConnected: vi.fn(),
              onStateChange: (listener: (state: State) => void) => {
                listener(State.PoweredOn);
                return { remove: vi.fn() };
              },
            }),
          )
          .withPlatform(IOS_PLATFORM)
          .withDeviceModelDataSource(
            createFakeDataSource() as unknown as DeviceModelDataSource,
          )
          .build();
      }

      /** Subscribes and records each emitted list with its time (ms after subscription). */
      function recordEmissions(transport: RNBleTransport) {
        const emissions: {
          atMs: number;
          devices: TransportDiscoveredDevice[];
        }[] = [];
        const subscribedAt = Date.now();
        subscription = transport
          .listenToAvailableDevices()
          .subscribe((devices) =>
            emissions.push({ atMs: Date.now() - subscribedAt, devices }),
          );
        return emissions;
      }

      const connectedDevice = () =>
        createMockDevice({
          id: CONNECTED_DEVICE.id,
          localName: CONNECTED_DEVICE.name,
        });

      beforeEach(() => {
        vi.useFakeTimers();
      });

      it("should emit the devices already known (connected) right away, before any scan result", async () => {
        const transport = buildTransport({
          startDeviceScan: scanThat((listener) =>
            setTimeout(() => reportScannedDevice(listener), 500),
          ),
          connectedDevices: [connectedDevice()],
        });

        const emissions = recordEmissions(transport);
        await vi.advanceTimersByTimeAsync(0);

        expect(emissions).toEqual([{ atMs: 0, devices: [CONNECTED_DEVICE] }]);
      });

      it("should emit the full list (connected + scanned) as soon as the first device is scanned", async () => {
        const transport = buildTransport({
          startDeviceScan: scanThat((listener) =>
            setTimeout(() => reportScannedDevice(listener), 50),
          ),
          connectedDevices: [connectedDevice()],
        });

        const emissions = recordEmissions(transport);
        await vi.advanceTimersByTimeAsync(50);

        expect(emissions.at(-1)).toEqual({
          atMs: 50,
          devices: [CONNECTED_DEVICE, SCANNED_DEVICE],
        });
      });

      it("should list a connected device once, as connected, when the scan also finds it", async () => {
        // GIVEN
        const transport = buildTransport({
          startDeviceScan: scanThat((listener) =>
            setInterval(() => {
              listener(null, {
                id: CONNECTED_DEVICE.id,
                localName: CONNECTED_DEVICE.name,
                serviceUUIDs: ["ledgerId"],
                rssi: 2,
              });
              reportScannedDevice(listener);
            }, 100),
          ),
          connectedDevices: [connectedDevice()],
        });

        // WHEN
        const emissions = recordEmissions(transport);
        await vi.advanceTimersByTimeAsync(3 * UPDATE_INTERVAL_MS);

        // THEN
        emissions.forEach(({ devices }) => {
          const ids = devices.map(({ id }) => id);
          expect(ids).toEqual([...new Set(ids)]);
        });
        expect(emissions.at(-1)?.devices).toEqual([
          CONNECTED_DEVICE,
          SCANNED_DEVICE,
        ]);
      });

      it("should then emit at most one update per second", async () => {
        const transport = buildTransport({
          // A nearby device advertises every 10 ms.
          startDeviceScan: scanThat((listener) =>
            setInterval(() => reportScannedDevice(listener), 10),
          ),
          connectedDevices: [connectedDevice()],
        });

        const emissions = recordEmissions(transport);
        await vi.advanceTimersByTimeAsync(3 * UPDATE_INTERVAL_MS + 500);

        const updates = emissions.filter(({ devices }) =>
          devices.some(({ id }) => id === SCANNED_DEVICE.id),
        );
        // 300+ scan results in 3.5 s, but only one update per second.
        expect(updates.length).toBeGreaterThanOrEqual(3);
        expect(updates.length).toBeLessThanOrEqual(4);
        updates.slice(1).forEach((update, i) => {
          expect(update.atMs - updates[i]!.atMs).toBeGreaterThanOrEqual(
            UPDATE_INTERVAL_MS,
          );
        });
      });

      it("should keep emitting updates when the scan reports nothing, so a device that stopped advertising is removed", async () => {
        const transport = buildTransport({
          // The device advertises once, then is turned off.
          startDeviceScan: scanThat((listener) =>
            setTimeout(() => reportScannedDevice(listener), 50),
          ),
          connectedDevices: [],
        });

        const emissions = recordEmissions(transport);
        await vi.advanceTimersByTimeAsync(50);
        expect(emissions.at(-1)?.devices).toEqual([SCANNED_DEVICE]);

        await vi.advanceTimersByTimeAsync(CONNECTION_LOST_DELAY + 2000);
        expect(emissions.at(-1)?.devices).toEqual([]);
      });
    });
  });

  describe("connect", () => {
    it("should throw an error if device id is unknown", async () => {
      const bleManager = createMockBleManager({
        connectedDevices: vi.fn().mockResolvedValue([]),
        discoverAllServicesAndCharacteristicsForDevice: vi
          .fn()
          .mockRejectedValueOnce(
            new Error("discoverAllServicesAndCharacteristicsForDevice error"),
          ),
      });

      const deviceApduSenderFactory = vi.fn().mockReturnValue({
        setupConnection: vi.fn().mockResolvedValue(undefined),
      });

      const transport = new TestTransportBuilder()
        .withBleManager(bleManager)
        .withPlatform(IOS_PLATFORM)
        .withDeviceModelDataSource(
          createFakeDataSource() as unknown as DeviceModelDataSource,
        )
        .withDeviceApduSenderFactory(deviceApduSenderFactory)
        .build();

      const result = await transport.connect({
        // @ts-expect-error test case
        deviceId: null,
        onDisconnect: vi.fn(),
      });

      expect(result).toEqual(
        Left(
          new OpeningConnectionError(
            `discoverAllServicesAndCharacteristicsForDevice error`,
          ),
        ),
      );
    });

    it("should connect to a discovered device with correct MTU and discover services and setup apdu sender", async () => {
      const mockDevice = createMockDevice({
        id: "deviceId",
        localName: "name",
      });

      const startScan = vi
        .fn()
        .mockImplementation(async (_uuids, _options, listener) => {
          // Immediately emit a device to ensure we have results
          listener(null, {
            id: "deviceId",
            localName: "name",
            serviceUUIDs: ["ledgerId"],
            rssi: 42,
          });
        });

      const stopScan = vi.fn();

      const bleManager = createMockBleManager({
        connectedDevices: vi.fn().mockResolvedValue([]),
        startDeviceScan: startScan,
        stopDeviceScan: stopScan,
        connectToDevice: vi.fn().mockResolvedValueOnce(mockDevice),
        discoverAllServicesAndCharacteristicsForDevice: vi
          .fn()
          .mockResolvedValueOnce(mockDevice),
        monitorCharacteristicForDevice: vi.fn(),
        writeCharacteristicWithoutResponseForDevice: vi.fn(),
        onDeviceDisconnected: vi.fn(),
        isDeviceConnected: vi.fn(),
        onStateChange: (listener: (state: State) => void) => {
          listener(State.PoweredOn);
          return { remove: vi.fn() };
        },
      });

      const fakeSetupConnection = vi.fn().mockResolvedValue(undefined);
      const deviceConnectionStateMachineFactory = vi.fn().mockReturnValue({
        sendApdu: vi.fn(),
      });
      const deviceApduSenderFactory = vi.fn().mockReturnValue({
        setupConnection: fakeSetupConnection,
      });

      const transport = new TestTransportBuilder()
        .withBleManager(bleManager)
        .withPlatform(IOS_PLATFORM)
        .withDeviceModelDataSource(
          createFakeDataSource() as unknown as DeviceModelDataSource,
        )
        .withDeviceConnectionStateMachineFactory(
          deviceConnectionStateMachineFactory,
        )
        .withDeviceApduSenderFactory(deviceApduSenderFactory)
        .withScanThrottleDelayMs(1) // Use very fast throttle for tests
        .build();

      // Start listening to devices
      const observable = transport.listenToAvailableDevices();

      const devices = await firstValueFrom(observable);
      const [device] = devices;

      const result = await transport.connect({
        deviceId: device!.id,
        onDisconnect: vi.fn(),
      });

      expect(result.isRight()).toBe(true);
      expect(bleManager.connectToDevice).toHaveBeenCalledWith("deviceId", {
        requestMTU: 156,
      });
      expect(
        bleManager.discoverAllServicesAndCharacteristicsForDevice,
      ).toHaveBeenCalledWith("deviceId");
      expect(fakeSetupConnection).toHaveBeenCalled();
    });

    it("should return a connected device which calls state machine sendApdu", async () => {
      vi.useFakeTimers();

      const mockDevice = createMockDevice({
        id: "deviceId",
        localName: "name",
      });

      const startScan = vi
        .fn()
        .mockImplementation(async (_uuids, _options, listener) => {
          // Immediately emit a device to ensure we have results
          listener(null, {
            id: "deviceId",
            localName: "name",
            serviceUUIDs: ["ledgerId"],
            rssi: 42,
          });
        });

      const stopScan = vi.fn();

      const bleManager = createMockBleManager({
        connectedDevices: vi.fn().mockResolvedValue([]),
        startDeviceScan: startScan,
        stopDeviceScan: stopScan,
        connectToDevice: vi.fn().mockResolvedValueOnce(mockDevice),
        discoverAllServicesAndCharacteristicsForDevice: vi
          .fn()
          .mockResolvedValueOnce(mockDevice),
        monitorCharacteristicForDevice: vi.fn(),
        writeCharacteristicWithoutResponseForDevice: vi.fn(),
        onDeviceDisconnected: vi.fn(),
        isDeviceConnected: vi.fn(),
        onStateChange: (listener: (state: State) => void) => {
          listener(State.PoweredOn);
          return { remove: vi.fn() };
        },
      });

      const fakeSendApdu = vi.fn();
      const deviceConnectionStateMachineFactory = vi.fn().mockReturnValue({
        sendApdu: fakeSendApdu,
      });
      const deviceApduSenderFactory = vi.fn().mockReturnValue({
        setupConnection: vi.fn().mockResolvedValue(undefined),
      });

      const transport = new TestTransportBuilder()
        .withBleManager(bleManager)
        .withPlatform(IOS_PLATFORM)
        .withDeviceModelDataSource(
          createFakeDataSource() as unknown as DeviceModelDataSource,
        )
        .withDeviceConnectionStateMachineFactory(
          deviceConnectionStateMachineFactory,
        )
        .withDeviceApduSenderFactory(deviceApduSenderFactory)
        .build();

      // Start listening to devices
      const observable = transport.listenToAvailableDevices();

      // Advance timers to trigger the throttleTime and allow scan results to be emitted
      vi.advanceTimersByTime(2000);

      const devices = await firstValueFrom(observable);
      const [device] = devices;

      const result = await transport.connect({
        deviceId: device!.id,
        onDisconnect: vi.fn(),
      });

      const connectedDevice = result.extract() as TransportConnectedDevice;
      connectedDevice.sendApdu(Uint8Array.from([0x43, 0x32]));

      expect(result).toEqual(
        Right(
          new TransportConnectedDevice({
            id: "deviceId",
            deviceModel: FAKE_DEVICE_MODEL,
            type: "BLE",
            transport: "RN_BLE",
            // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
            sendApdu: expect.any(Function),
            name: "name",
          }),
        ),
      );
      expect(fakeSendApdu).toHaveBeenCalledWith(Uint8Array.from([0x43, 0x32]));
    });
  });

  describe("disconnect", () => {
    it("should disconnect gracefully", async () => {
      vi.useFakeTimers();

      const mockDevice = createMockDevice({
        id: "deviceId",
        localName: "name",
      });

      const startScan = vi
        .fn()
        .mockImplementation(async (_uuids, _options, listener) => {
          listener(null, {
            id: "deviceId",
            localName: "name",
            serviceUUIDs: ["ledgerId"],
            rssi: 42,
          });
        });

      const stopScan = vi.fn();

      const onDeviceDisconnected = vi.fn().mockImplementation(() => {
        return { remove: vi.fn() };
      });

      const fakeCloseConnection = vi.fn();

      const bleManager = createMockBleManager({
        connectedDevices: vi.fn().mockResolvedValue([]),
        startDeviceScan: startScan,
        stopDeviceScan: stopScan,
        connectToDevice: vi.fn().mockResolvedValueOnce(mockDevice),
        discoverAllServicesAndCharacteristicsForDevice: vi
          .fn()
          .mockResolvedValueOnce(mockDevice),
        monitorCharacteristicForDevice: vi.fn(),
        writeCharacteristicWithoutResponseForDevice: vi.fn(),
        onStateChange: (listener: (state: State) => void) => {
          listener(State.PoweredOn);
          return { remove: vi.fn() };
        },
        onDeviceDisconnected,
        isDeviceConnected: vi.fn(),
      });

      const deviceConnectionStateMachineFactory = (
        _args: DeviceConnectionStateMachineParams<RNBleApduSenderDependencies>,
      ) => {
        return new DeviceConnectionStateMachine({
          deviceId: "deviceId",
          deviceApduSender: _args.deviceApduSender,
          timeoutDuration: 1000,
          onTerminated: _args.onTerminated,
          tryToReconnect: _args.tryToReconnect,
        });
      };

      const deviceApduSenderFactory = vi.fn().mockReturnValue({
        setupConnection: vi.fn().mockResolvedValue(undefined),
        closeConnection: fakeCloseConnection,
      });

      const transport = new TestTransportBuilder()
        .withBleManager(bleManager)
        .withPlatform(IOS_PLATFORM)
        .withDeviceModelDataSource(
          createFakeDataSource() as unknown as DeviceModelDataSource,
        )
        .withDeviceConnectionStateMachineFactory(
          deviceConnectionStateMachineFactory,
        )
        .withDeviceApduSenderFactory(deviceApduSenderFactory)
        .build();

      const fakeOnDisconnect = vi.fn();

      // Start listening to devices
      const observable = transport.listenToAvailableDevices();

      // Advance timers to trigger the throttleTime and allow scan results to be emitted
      vi.advanceTimersByTime(2000);

      const devices = await firstValueFrom(observable);
      const [device] = devices;

      const result = await transport.connect({
        deviceId: device!.id,
        onDisconnect: fakeOnDisconnect,
      });

      const res = await transport.disconnect({
        connectedDevice: result.extract() as TransportConnectedDevice,
      });

      expect(res).toEqual(Right(undefined));
      expect(fakeOnDisconnect).toHaveBeenCalled();
      expect(fakeCloseConnection).toHaveBeenCalled();
    });

    it("should handle error while disconnecting", async () => {
      vi.useFakeTimers();

      const mockDevice = createMockDevice({
        id: "deviceId",
        localName: "name",
      });

      const startScan = vi
        .fn()
        .mockImplementation(async (_uuids, _options, listener) => {
          listener(null, {
            id: "deviceId",
            localName: "name",
            serviceUUIDs: ["ledgerId"],
            rssi: 42,
          });
        });

      const stopScan = vi.fn();

      const onDeviceDisconnected = vi.fn().mockImplementation(() => {
        return { remove: vi.fn() };
      });

      const fakeCloseConnection = vi.fn();

      const bleManager = createMockBleManager({
        connectedDevices: vi.fn().mockResolvedValue([]),
        startDeviceScan: startScan,
        stopDeviceScan: stopScan,
        connectToDevice: vi.fn().mockResolvedValueOnce(mockDevice),
        discoverAllServicesAndCharacteristicsForDevice: vi
          .fn()
          .mockResolvedValueOnce(mockDevice),
        monitorCharacteristicForDevice: vi.fn(),
        writeCharacteristicWithoutResponseForDevice: vi.fn(),
        onDeviceDisconnected,
        isDeviceConnected: vi.fn(),
        onStateChange: (listener: (state: State) => void) => {
          listener(State.PoweredOn);
          return { remove: vi.fn() };
        },
      });

      const deviceConnectionStateMachineFactory = (
        _args: DeviceConnectionStateMachineParams<RNBleApduSenderDependencies>,
      ) => {
        return new DeviceConnectionStateMachine({
          deviceId: "deviceId",
          deviceApduSender: _args.deviceApduSender,
          timeoutDuration: 1000,
          onTerminated: _args.onTerminated,
          tryToReconnect: _args.tryToReconnect,
        });
      };

      const deviceApduSenderFactory = vi.fn().mockReturnValue({
        setupConnection: vi.fn().mockResolvedValue(undefined),
        closeConnection: fakeCloseConnection,
      });

      const transport = new TestTransportBuilder()
        .withBleManager(bleManager)
        .withPlatform(IOS_PLATFORM)
        .withDeviceModelDataSource(
          createFakeDataSource() as unknown as DeviceModelDataSource,
        )
        .withDeviceConnectionStateMachineFactory(
          deviceConnectionStateMachineFactory,
        )
        .withDeviceApduSenderFactory(deviceApduSenderFactory)
        .build();

      const fakeOnDisconnect = vi.fn();

      // Start listening to devices
      const observable = transport.listenToAvailableDevices();

      // Advance timers to trigger the throttleTime and allow scan results to be emitted
      vi.advanceTimersByTime(2000);

      const devices = await firstValueFrom(observable);
      const [device] = devices;
      const result = await transport.connect({
        deviceId: device!.id,
        onDisconnect: fakeOnDisconnect,
      });

      const res = await transport.disconnect({
        connectedDevice: result.extract() as TransportConnectedDevice,
      });

      expect(res).toEqual(Right(undefined));
      expect(fakeOnDisconnect).toHaveBeenCalled();
    });
  });

  describe("scan lifecycle", () => {
    type ScanListener = (
      error: unknown,
      device: Partial<Device> | null,
    ) => void;

    function deferred<T>() {
      let resolve!: (value: T) => void;
      let reject!: (reason: unknown) => void;
      const promise = new Promise<T>((res, rej) => {
        resolve = res;
        reject = rej;
      });
      return { promise, resolve, reject };
    }

    function scannedDevice(id: string): Partial<Device> {
      return { id, localName: id, serviceUUIDs: ["ledgerId"], rssi: 1 };
    }

    function connectedMockDevice(id: string): Device {
      const device = createMockDevice({ id, localName: id });
      Object.assign(device, {
        discoverAllServicesAndCharacteristics: vi
          .fn()
          .mockResolvedValue(device),
      });
      return device;
    }

    function buildTransport(
      connectToDevice: ReturnType<typeof vi.fn> = vi
        .fn()
        .mockImplementation((id: string) =>
          Promise.resolve(connectedMockDevice(id)),
        ),
    ) {
      const scanListeners: ScanListener[] = [];
      const startDeviceScan = vi
        .fn()
        .mockImplementation(
          (_uuids: string[], _options: unknown, listener: ScanListener) => {
            scanListeners.push(listener);
            return Promise.resolve();
          },
        );
      const stopDeviceScan = vi.fn().mockResolvedValue(undefined);
      const tryToReconnectByDeviceId = new Map<string, () => Promise<void>>();

      const bleManager = createMockBleManager({
        startDeviceScan,
        stopDeviceScan,
        connectToDevice,
        connectedDevices: vi.fn().mockResolvedValue([]),
        discoverAllServicesAndCharacteristicsForDevice: vi
          .fn()
          .mockImplementation((id: string) =>
            Promise.resolve(connectedMockDevice(id)),
          ),
        onDeviceDisconnected: vi.fn().mockReturnValue({ remove: vi.fn() }),
      });

      const transport = new TestTransportBuilder()
        .withBleManager(bleManager)
        .withDeviceConnectionStateMachineFactory(
          (args) =>
            ({
              sendApdu: vi.fn(),
              setDependencies: vi.fn(),
              setupConnection: vi.fn().mockResolvedValue(undefined),
              eventDeviceConnected: vi.fn(),
              closeConnection: vi.fn(),
              ...(tryToReconnectByDeviceId.set(
                args.deviceId,
                args.tryToReconnect as () => Promise<void>,
              ) && {}),
            }) as unknown as DeviceConnectionStateMachine<RNBleApduSenderDependencies>,
        )
        .withDeviceApduSenderFactory(() => ({
          setupConnection: vi.fn().mockResolvedValue(undefined),
        }))
        .build();

      const lastScanListener = () => scanListeners[scanListeners.length - 1]!;

      return {
        transport,
        startDeviceScan,
        stopDeviceScan,
        lastScanListener,
        tryToReconnectByDeviceId,
      };
    }

    function listen(transport: RNBleTransport) {
      const state = {
        emissions: [] as TransportDiscoveredDevice[][],
        isCompleted: false,
        error: undefined as unknown,
      };
      const sub = transport.listenToAvailableDevices().subscribe({
        next: (devices) => state.emissions.push(devices),
        complete: () => {
          state.isCompleted = true;
        },
        error: (error) => {
          state.error = error;
        },
      });
      const lastIds = () => (state.emissions.at(-1) ?? []).map((d) => d.id);
      return { state, sub, lastIds };
    }

    /** A listener that found device A, and a connection to B that waits for `connection`. */
    async function listenThenConnect() {
      vi.useFakeTimers();
      const connection = deferred<Device>();
      const built = buildTransport(vi.fn().mockReturnValue(connection.promise));
      const listener = listen(built.transport);
      subscription = listener.sub;
      await vi.advanceTimersByTimeAsync(100);
      built.lastScanListener()(null, scannedDevice("A"));
      await vi.advanceTimersByTimeAsync(1100);
      const result = built.transport.connect({
        deviceId: "B",
        onDisconnect: vi.fn(),
      });
      await vi.advanceTimersByTimeAsync(0);
      return { ...built, listener, connection, result };
    }

    it("should stop the scan and keep the listener stream open and silent during a connection", async () => {
      // GIVEN
      const { listener, startDeviceScan, stopDeviceScan } =
        await listenThenConnect();
      const emissionsAtConnection = listener.state.emissions.length;

      // WHEN
      await vi.advanceTimersByTimeAsync(5000);

      // THEN
      expect(stopDeviceScan).toHaveBeenCalled();
      expect(startDeviceScan).toHaveBeenCalledTimes(1);
      expect(listener.state.isCompleted).toBe(false);
      expect(listener.state.emissions.length).toBe(emissionsAtConnection);
    });

    it("should start the scan again after a connection, with the devices found before", async () => {
      // GIVEN
      const { listener, startDeviceScan, connection, result } =
        await listenThenConnect();

      // WHEN
      connection.resolve(connectedMockDevice("B"));
      await result;
      await vi.advanceTimersByTimeAsync(100);

      // THEN
      expect((await result).isRight()).toBe(true);
      expect(startDeviceScan).toHaveBeenCalledTimes(2);
      expect(listener.lastIds()).toEqual(["A"]);
      expect(listener.state.isCompleted).toBe(false);
    });

    it("should send the new scan results to the same listener after a connection", async () => {
      // GIVEN
      const { listener, lastScanListener, connection, result } =
        await listenThenConnect();
      connection.resolve(connectedMockDevice("B"));
      await result;
      await vi.advanceTimersByTimeAsync(100);

      // WHEN
      lastScanListener()(null, scannedDevice("C"));
      await vi.advanceTimersByTimeAsync(1100);

      // THEN
      expect(listener.lastIds()).toEqual(expect.arrayContaining(["A", "C"]));
      expect(listener.state.isCompleted).toBe(false);
    });

    it("should start the scan again after a failed connection", async () => {
      // GIVEN
      vi.useFakeTimers();
      const { transport, startDeviceScan } = buildTransport(
        vi.fn().mockRejectedValue(new Error("connection failed")),
      );
      const listener = listen(transport);
      subscription = listener.sub;
      await vi.advanceTimersByTimeAsync(100);

      // WHEN
      const result = await transport.connect({
        deviceId: "B",
        onDisconnect: vi.fn(),
      });
      await vi.advanceTimersByTimeAsync(100);

      // THEN
      expect(result.isLeft()).toBe(true);
      expect(startDeviceScan).toHaveBeenCalledTimes(2);
      expect(listener.state.isCompleted).toBe(false);
    });

    it("should start the scan again only when all the overlapping connections are done", async () => {
      // GIVEN
      vi.useFakeTimers();
      const connections = {
        B: deferred<Device>(),
        C: deferred<Device>(),
      };
      const { transport, startDeviceScan } = buildTransport(
        vi
          .fn()
          .mockImplementation(
            (id: "B" | "C") => connections[id].promise as Promise<Device>,
          ),
      );
      subscription = listen(transport).sub;
      await vi.advanceTimersByTimeAsync(100);
      const resultB = transport.connect({
        deviceId: "B",
        onDisconnect: vi.fn(),
      });
      const resultC = transport.connect({
        deviceId: "C",
        onDisconnect: vi.fn(),
      });
      await vi.advanceTimersByTimeAsync(0);

      // WHEN the first connection is done
      connections.B.resolve(connectedMockDevice("B"));
      await resultB;
      await vi.advanceTimersByTimeAsync(100);

      // THEN
      expect(startDeviceScan).toHaveBeenCalledTimes(1);

      // WHEN the second connection is done
      connections.C.resolve(connectedMockDevice("C"));
      await resultC;
      await vi.advanceTimersByTimeAsync(100);

      // THEN
      expect(startDeviceScan).toHaveBeenCalledTimes(2);
    });

    it("should keep the listener stream open during a reconnection, and start the scan again only once after the failed attempts", async () => {
      // GIVEN
      vi.useFakeTimers();
      const connectToDevice = vi
        .fn()
        .mockImplementationOnce((id: string) =>
          Promise.resolve(connectedMockDevice(id)),
        )
        .mockRejectedValueOnce(new Error("attempt 1 failed"))
        .mockRejectedValueOnce(new Error("attempt 2 failed"))
        .mockImplementation((id: string) =>
          Promise.resolve(connectedMockDevice(id)),
        );
      const { transport, startDeviceScan, tryToReconnectByDeviceId } =
        buildTransport(connectToDevice);
      const listener = listen(transport);
      subscription = listener.sub;
      await vi.advanceTimersByTimeAsync(100);
      await transport.connect({ deviceId: "B", onDisconnect: vi.fn() });
      await vi.advanceTimersByTimeAsync(100);
      expect(startDeviceScan).toHaveBeenCalledTimes(2);

      // WHEN the device disconnects and the transport reconnects to it
      await tryToReconnectByDeviceId.get("B")!();
      await vi.advanceTimersByTimeAsync(1000);

      // THEN 3 attempts, 1 scan restart, and the stream stays open
      expect(connectToDevice).toHaveBeenCalledTimes(4);
      expect(startDeviceScan).toHaveBeenCalledTimes(3);
      expect(listener.state.isCompleted).toBe(false);
    });

    it("should start the scan again when all the reconnection attempts fail", async () => {
      // GIVEN
      vi.useFakeTimers();
      const connectToDevice = vi
        .fn()
        .mockImplementationOnce((id: string) =>
          Promise.resolve(connectedMockDevice(id)),
        )
        .mockRejectedValue(new Error("attempt failed"));
      const { transport, startDeviceScan, tryToReconnectByDeviceId } =
        buildTransport(connectToDevice);
      const listener = listen(transport);
      subscription = listener.sub;
      await vi.advanceTimersByTimeAsync(100);
      await transport.connect({ deviceId: "B", onDisconnect: vi.fn() });
      await vi.advanceTimersByTimeAsync(100);

      // WHEN
      await tryToReconnectByDeviceId.get("B")!();
      await vi.advanceTimersByTimeAsync(1000);

      // THEN 1 connection + 1 attempt + 5 retries, then 1 scan restart
      expect(connectToDevice).toHaveBeenCalledTimes(7);
      expect(startDeviceScan).toHaveBeenCalledTimes(3);
      expect(listener.state.isCompleted).toBe(false);
    });

    it("should stop the scan SCAN_STOP_DELAY_MS after the last listener unsubscribes", async () => {
      // GIVEN
      vi.useFakeTimers();
      const { transport, stopDeviceScan } = buildTransport();
      const listener = listen(transport);
      await vi.advanceTimersByTimeAsync(100);

      // WHEN
      listener.sub.unsubscribe();
      await vi.advanceTimersByTimeAsync(SCAN_STOP_DELAY_MS);

      // THEN
      expect(stopDeviceScan).toHaveBeenCalledTimes(1);
    });

    it("should reuse the running scan for a listener that subscribes within SCAN_STOP_DELAY_MS", async () => {
      // GIVEN
      vi.useFakeTimers();
      const { transport, startDeviceScan, stopDeviceScan } = buildTransport();
      listen(transport).sub.unsubscribe();
      await vi.advanceTimersByTimeAsync(SCAN_STOP_DELAY_MS - 1);

      // WHEN
      subscription = listen(transport).sub;
      await vi.advanceTimersByTimeAsync(SCAN_STOP_DELAY_MS * 2);

      // THEN
      expect(stopDeviceScan).not.toHaveBeenCalled();
      expect(startDeviceScan).toHaveBeenCalledTimes(1);
    });

    it("should keep the scan running for the other listeners when one listener unsubscribes", async () => {
      // GIVEN
      vi.useFakeTimers();
      const { transport, stopDeviceScan, lastScanListener } = buildTransport();
      const first = listen(transport);
      const second = listen(transport);
      subscription = second.sub;
      await vi.advanceTimersByTimeAsync(100);

      // WHEN
      first.sub.unsubscribe();
      await vi.advanceTimersByTimeAsync(2000);
      lastScanListener()(null, scannedDevice("A"));
      await vi.advanceTimersByTimeAsync(1100);

      // THEN
      expect(stopDeviceScan).not.toHaveBeenCalled();
      expect(second.lastIds()).toEqual(["A"]);
    });

    it("should keep the streams open and the scan running on stopDiscovering", async () => {
      // GIVEN
      vi.useFakeTimers();
      const { transport, stopDeviceScan, lastScanListener } = buildTransport();
      const listener = listen(transport);
      subscription = listener.sub;
      await vi.advanceTimersByTimeAsync(100);

      // WHEN
      await transport.stopDiscovering();
      lastScanListener()(null, scannedDevice("A"));
      await vi.advanceTimersByTimeAsync(1100);

      // THEN
      expect(listener.state.isCompleted).toBe(false);
      expect(stopDeviceScan).not.toHaveBeenCalled();
      expect(listener.lastIds()).toEqual(["A"]);
    });
  });
});
