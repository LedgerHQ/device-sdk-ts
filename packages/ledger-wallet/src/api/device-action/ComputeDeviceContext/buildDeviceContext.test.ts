import { type TransportDeviceModel } from "@ledgerhq/device-management-kit";

import { computeStorage } from "./buildDeviceContext";

const deviceModel = {
  memorySize: 10_000,
  getBlockSize: () => 1000,
} as unknown as TransportDeviceModel;

describe("computeStorage", () => {
  it("counts every element in whole blocks", () => {
    const storage = computeStorage({
      deviceModel,
      osVersion: "1.0.0",
      osBytes: 2500,
      installedApps: [{ bytes: 1 }, { bytes: 1001 }, { bytes: null }] as never,
      installedLanguages: [{ size: 1000 }],
      customLockScreenBytes: 1,
    });

    expect(storage).toStrictEqual({
      blockSize: 1000,
      totalBlocks: 10,
      appsBlocks: 3,
      osBlocks: 3,
      languagesBlocks: 1,
      customLockScreenBlocks: 1,
      freeBlocks: 2,
    });
  });

  it("never reports negative free blocks", () => {
    const storage = computeStorage({
      deviceModel,
      osVersion: "1.0.0",
      osBytes: 50_000,
      installedApps: [],
      installedLanguages: [],
      customLockScreenBytes: 0,
    });

    expect(storage.freeBlocks).toBe(0);
  });
});
