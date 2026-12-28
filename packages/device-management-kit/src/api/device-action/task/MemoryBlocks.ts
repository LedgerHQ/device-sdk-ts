import { type TransportDeviceModel } from "@api/device-model/model/DeviceModel";

/**
 * Convert a size in bytes to a number of device memory blocks, rounding up.
 */
export const bytesToBlocks = (bytes: number, blockSize: number): number =>
  Math.ceil(bytes / blockSize);

/**
 * Block size and total number of memory blocks of a device, for a given OS
 * version (the block size depends on the firmware version).
 */
export const getMemoryConstants = (
  deviceModel: TransportDeviceModel,
  osVersion: string,
): { blockSize: number; totalMemoryBlocks: number } => {
  const blockSize = deviceModel.getBlockSize({ firmwareVersion: osVersion });
  const totalMemoryBlocks = Math.floor(deviceModel.memorySize / blockSize);
  return { blockSize, totalMemoryBlocks };
};
