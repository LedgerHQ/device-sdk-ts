import { type TransportDeviceModel } from "@api/device-model/model/DeviceModel";

import { bytesToBlocks, getMemoryConstants } from "./MemoryBlocks";

describe("MemoryBlocks", () => {
  describe("bytesToBlocks", () => {
    it("should round up to the next block", () => {
      expect(bytesToBlocks(1, 4096)).toBe(1);
      expect(bytesToBlocks(4096, 4096)).toBe(1);
      expect(bytesToBlocks(4097, 4096)).toBe(2);
    });

    it("should return 0 blocks for 0 bytes", () => {
      expect(bytesToBlocks(0, 4096)).toBe(0);
    });
  });

  describe("getMemoryConstants", () => {
    it("should floor the total number of blocks and use the OS version", () => {
      const getBlockSize = vi.fn().mockReturnValue(512);
      const deviceModel = {
        memorySize: 1000,
        getBlockSize,
      } as unknown as TransportDeviceModel;

      expect(getMemoryConstants(deviceModel, "1.2.3")).toEqual({
        blockSize: 512,
        totalMemoryBlocks: 1,
      });
      expect(getBlockSize).toHaveBeenCalledWith({ firmwareVersion: "1.2.3" });
    });
  });
});
