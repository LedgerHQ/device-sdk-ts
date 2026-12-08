import {
  type ClearSignContextReference,
  ClearSignContextReferenceType,
  ClearSignContextType,
  type ContextModule,
  type EthereumClearSignContextSuccess,
  type GenericPath,
} from "@ledgerhq/context-module";
import {
  CommandResultFactory,
  DeviceModelId,
  UnknownDeviceExchangeError,
} from "@ledgerhq/device-management-kit";
import { Left, Right } from "purify-ts";

import { GetChallengeCommand } from "@internal/app-binder/command/GetChallengeCommand";
import { makeDeviceActionInternalApiMock } from "@internal/app-binder/device-action/__test-utils__/makeInternalApi";
import { TransactionParserService } from "@internal/transaction/service/parser/TransactionParserService";

import {
  BuildSubcontextsTask,
  type BuildSubcontextsTaskArgs,
} from "./BuildSubcontextsTask";

describe("BuildSubcontextsTask", () => {
  const contextModuleMock = {
    getFieldContext: vi.fn(),
    report: vi.fn(),
  };
  const transactionParserMock = {
    extractValue: vi.fn(),
  };
  const apiMock = makeDeviceActionInternalApiMock();

  let defaultArgs: BuildSubcontextsTaskArgs;

  beforeEach(() => {
    vi.resetAllMocks();
    defaultArgs = {
      context: {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_INFO,
        payload: "test payload",
      },
      contextOptional: [],
      transactionParser:
        transactionParserMock as unknown as TransactionParserService,
      subset: {
        chainId: 1,
        data: "0x",
        selector: "0x",
        to: "0x",
        value: BigInt(0),
      },
      contextModule: contextModuleMock as unknown as ContextModule,
      deviceModelId: DeviceModelId.STAX,
    };
  });

  describe("when context type is a simple type", () => {
    const simpleTypes: EthereumClearSignContextSuccess["type"][] = [
      ClearSignContextType.ETHEREUM_TRANSACTION_INFO,
      ClearSignContextType.ETHEREUM_TRANSACTION_CHECK,
      ClearSignContextType.ETHEREUM_PLUGIN,
      ClearSignContextType.ETHEREUM_EXTERNAL_PLUGIN,
      ClearSignContextType.ETHEREUM_DYNAMIC_NETWORK,
      ClearSignContextType.ETHEREUM_DYNAMIC_NETWORK_ICON,
      ClearSignContextType.ETHEREUM_ENUM,
      ClearSignContextType.ETHEREUM_MAP_ENTRY,
      ClearSignContextType.ETHEREUM_TOKEN,
      ClearSignContextType.ETHEREUM_NFT,
    ];

    it.each(simpleTypes)(
      "should return context with empty subcontextCallbacks for %s",
      (type) => {
        // GIVEN
        const context: EthereumClearSignContextSuccess = {
          type,
          payload: "test payload",
        } as EthereumClearSignContextSuccess;
        const args = { ...defaultArgs, context };

        // WHEN
        const result = new BuildSubcontextsTask(apiMock, args).run();

        // THEN
        expect(result.subcontextCallbacks).toHaveLength(0);
      },
    );
  });

  describe("when context has a direct value reference", () => {
    it("should create a callback to get context with the direct value", async () => {
      // GIVEN
      const context: EthereumClearSignContextSuccess = {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "test payload",
        reference: {
          type: ClearSignContextReferenceType.TOKEN,
          value: "0x1234567890123456789012345678901234567890",
        },
      };
      const args = { ...defaultArgs, context };
      const expectedContext = {
        chainId: 1,
        address: "0x1234567890123456789012345678901234567890",
        deviceModelId: DeviceModelId.STAX,
      };

      // WHEN
      const result = new BuildSubcontextsTask(apiMock, args).run();

      // THEN
      expect(result.subcontextCallbacks).toHaveLength(1);

      // Verify the callback calls getContext with correct parameters
      const callback = result.subcontextCallbacks[0]!;
      await callback();
      expect(contextModuleMock.getFieldContext).toHaveBeenCalledWith(
        expectedContext,
        ClearSignContextType.ETHEREUM_TOKEN,
      );
    });

    it("should handle undefined value in reference", () => {
      // GIVEN
      const context: EthereumClearSignContextSuccess = {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "test payload",
        reference: undefined as unknown as ClearSignContextReference,
      };
      const args = { ...defaultArgs, context };

      // WHEN
      const result = new BuildSubcontextsTask(apiMock, args).run();

      // THEN
      expect(result.subcontextCallbacks).toHaveLength(0);
    });
  });

  describe("when context has a valuePath reference", () => {
    beforeEach(() => {
      apiMock.sendCommand.mockResolvedValue(
        CommandResultFactory({ data: { challenge: "test-challenge" } }),
      );
    });

    describe("when extractValue returns Left (error)", () => {
      it("should return context with empty subcontextCallbacks", () => {
        // GIVEN
        const context: EthereumClearSignContextSuccess = {
          type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
          payload: "test payload",
          reference: {
            type: ClearSignContextReferenceType.TOKEN,
            valuePath: [{ type: "SLICE", start: 0, end: 20 }],
          },
        };
        const args = { ...defaultArgs, context };
        transactionParserMock.extractValue.mockReturnValue(
          Left(new Error("Extraction failed")),
        );

        // WHEN
        const result = new BuildSubcontextsTask(apiMock, args).run();

        // THEN
        expect(result.subcontextCallbacks).toHaveLength(0);
      });
    });

    describe("when extractValue returns Right with values", () => {
      describe("for ENUM type", () => {
        it("should create callbacks for matching enum contexts", async () => {
          // GIVEN
          const context: EthereumClearSignContextSuccess = {
            type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
            payload: "test payload",
            reference: {
              type: ClearSignContextReferenceType.ENUM,
              id: 1,
              valuePath: [{ type: "TUPLE", offset: 0 }],
            },
          };
          // enum with the same id but different value
          const enumContext1: EthereumClearSignContextSuccess = {
            type: ClearSignContextType.ETHEREUM_ENUM,
            id: 1,
            value: 1,
            payload: "enum context 1",
          };
          // enum to select, id and value match
          const enumContext2: EthereumClearSignContextSuccess = {
            type: ClearSignContextType.ETHEREUM_ENUM,
            id: 1,
            value: 2,
            payload: "enum context 2",
          };
          // other enum context with different id
          const enumContext3: EthereumClearSignContextSuccess = {
            type: ClearSignContextType.ETHEREUM_ENUM,
            id: 2,
            value: 2,
            payload: "enum context 3",
          };
          const args = {
            ...defaultArgs,
            context,
            contextOptional: [enumContext1, enumContext2, enumContext3],
          };
          const extractedValues = [new Uint8Array([0x01, 0x02])]; // Last byte is 2
          transactionParserMock.extractValue.mockReturnValue(
            Right(extractedValues),
          );

          // WHEN
          const result = new BuildSubcontextsTask(apiMock, args).run();

          // THEN
          expect(result.subcontextCallbacks).toHaveLength(1);
          const callback = result.subcontextCallbacks[0]!;
          const callbackResult = await callback();
          expect(callbackResult).toEqual(enumContext2);
        });

        it("should create callbacks for matching enum contexts with two values", async () => {
          // GIVEN
          const context: EthereumClearSignContextSuccess = {
            type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
            payload: "test payload",
            reference: {
              type: ClearSignContextReferenceType.ENUM,
              id: 1,
              valuePath: [{ type: "TUPLE", offset: 0 }],
            },
          };
          // enum to select, id and value match
          const enumContext1: EthereumClearSignContextSuccess = {
            type: ClearSignContextType.ETHEREUM_ENUM,
            id: 1,
            value: 1,
            payload: "enum context 1",
          };
          // enum to select, id and value match
          const enumContext2: EthereumClearSignContextSuccess = {
            type: ClearSignContextType.ETHEREUM_ENUM,
            id: 1,
            value: 2,
            payload: "enum context 2",
          };
          // other enum context with different id
          const enumContext3: EthereumClearSignContextSuccess = {
            type: ClearSignContextType.ETHEREUM_ENUM,
            id: 2,
            value: 2,
            payload: "enum context 3",
          };
          const args = {
            ...defaultArgs,
            context,
            contextOptional: [enumContext1, enumContext2, enumContext3],
          };
          const extractedValues = [
            new Uint8Array([0x01, 0x02]),
            new Uint8Array([0x03, 0x02, 0x01]),
          ]; // Last byte is 2
          transactionParserMock.extractValue.mockReturnValue(
            Right(extractedValues),
          );

          // WHEN
          const result = new BuildSubcontextsTask(apiMock, args).run();

          // THEN
          expect(result.subcontextCallbacks).toHaveLength(2);
          const callback1 = result.subcontextCallbacks[0]!;
          const callback2 = result.subcontextCallbacks[1]!;
          const callbackResult1 = await callback1();
          const callbackResult2 = await callback2();
          expect(callbackResult1).toEqual(enumContext2);
          expect(callbackResult2).toEqual(enumContext1);
        });

        it("should skip when enum value is undefined", () => {
          // GIVEN
          const context: EthereumClearSignContextSuccess = {
            type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
            payload: "test payload",
            reference: {
              type: ClearSignContextReferenceType.ENUM,
              id: 1,
              valuePath: [{ type: "TUPLE", offset: 0 }],
            },
          };
          const args = { ...defaultArgs, context };
          const extractedValues = [new Uint8Array([])]; // Empty array
          transactionParserMock.extractValue.mockReturnValue(
            Right(extractedValues),
          );

          // WHEN
          const result = new BuildSubcontextsTask(apiMock, args).run();

          // THEN
          expect(result.subcontextCallbacks).toHaveLength(0);
        });

        it("should create callback with enum id 0", async () => {
          // GIVEN
          const context: EthereumClearSignContextSuccess = {
            type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
            payload: "test payload",
            reference: {
              type: ClearSignContextReferenceType.ENUM,
              id: 0,
              valuePath: [{ type: "TUPLE", offset: 0 }],
            },
          };
          const enumContext1: EthereumClearSignContextSuccess = {
            type: ClearSignContextType.ETHEREUM_ENUM,
            id: 0,
            value: 0,
            payload: "enum context 1",
          };
          const enumContext2: EthereumClearSignContextSuccess = {
            type: ClearSignContextType.ETHEREUM_ENUM,
            id: 1,
            value: 1,
            payload: "enum context 2",
          };
          const args = {
            ...defaultArgs,
            context,
            contextOptional: [enumContext1, enumContext2],
          };
          const extractedValues = [new Uint8Array([0x01, 0x00])];
          transactionParserMock.extractValue.mockReturnValue(
            Right(extractedValues),
          );

          // WHEN
          const result = new BuildSubcontextsTask(apiMock, args).run();

          // THEN
          expect(result.subcontextCallbacks).toHaveLength(1);
          const callback = result.subcontextCallbacks[0]!;
          const callbackResult = await callback();
          expect(callbackResult).toEqual(enumContext1);
        });

        it("should skip when no matching enum context found", () => {
          // GIVEN
          const context: EthereumClearSignContextSuccess = {
            type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
            payload: "test payload",
            reference: {
              type: ClearSignContextReferenceType.ENUM,
              id: 1,
              valuePath: [{ type: "TUPLE", offset: 0 }],
            },
          };
          const enumContext: EthereumClearSignContextSuccess = {
            type: ClearSignContextType.ETHEREUM_ENUM,
            id: 2, // Different ID
            value: 2,
            payload: "enum context",
          };
          const args = {
            ...defaultArgs,
            context,
            contextOptional: [enumContext],
          };
          const extractedValues = [new Uint8Array([0x01, 0x02])];
          transactionParserMock.extractValue.mockReturnValue(
            Right(extractedValues),
          );

          // WHEN
          const result = new BuildSubcontextsTask(apiMock, args).run();

          // THEN
          expect(result.subcontextCallbacks).toHaveLength(0);
        });
      });

      describe("for TOKEN type", () => {
        it("should create callbacks to get token context", async () => {
          // GIVEN
          const context: EthereumClearSignContextSuccess = {
            type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
            payload: "test payload",
            reference: {
              type: ClearSignContextReferenceType.TOKEN,
              valuePath: [{ type: "TUPLE", offset: 0 }],
            },
          };
          const args = { ...defaultArgs, context };
          const extractedValues = [
            new Uint8Array([
              0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b,
              0x0c, 0x0d, 0x0e, 0x0f, 0x10, 0x11, 0x12, 0x13, 0x14, 0x15, 0x16,
            ]),
          ];
          transactionParserMock.extractValue.mockReturnValue(
            Right(extractedValues),
          );
          contextModuleMock.getFieldContext.mockResolvedValue({
            type: ClearSignContextType.ETHEREUM_TOKEN,
            payload: "token result",
          });

          // WHEN
          const result = new BuildSubcontextsTask(apiMock, args).run();

          // THEN
          expect(result.subcontextCallbacks).toHaveLength(1);
          const callback = result.subcontextCallbacks[0]!;
          const callbackResult = await callback();
          expect(callbackResult).toEqual({
            type: ClearSignContextType.ETHEREUM_TOKEN,
            payload: "token result",
          });
          expect(contextModuleMock.getFieldContext).toHaveBeenCalledWith(
            {
              chainId: 1,
              address: "0x030405060708090a0b0c0d0e0f10111213141516",
              deviceModelId: DeviceModelId.STAX,
            },
            ClearSignContextType.ETHEREUM_TOKEN,
          );
        });

        it("should create callbacks to get token as constant", async () => {
          // GIVEN
          const context: EthereumClearSignContextSuccess = {
            type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
            payload: "test payload",
            reference: {
              type: ClearSignContextReferenceType.TOKEN,
              value: "0x030405060708090a0b0c0d0e0f10111213141516",
            },
          };
          const args = { ...defaultArgs, context };
          contextModuleMock.getFieldContext.mockResolvedValue({
            type: ClearSignContextType.ETHEREUM_TOKEN,
            payload: "token result",
          });

          // WHEN
          const result = new BuildSubcontextsTask(apiMock, args).run();

          // THEN
          expect(result.subcontextCallbacks).toHaveLength(1);
          const callback = result.subcontextCallbacks[0]!;
          const callbackResult = await callback();
          expect(callbackResult).toEqual({
            type: ClearSignContextType.ETHEREUM_TOKEN,
            payload: "token result",
          });
          expect(contextModuleMock.getFieldContext).toHaveBeenCalledWith(
            {
              chainId: 1,
              address: "0x030405060708090a0b0c0d0e0f10111213141516",
              deviceModelId: DeviceModelId.STAX,
            },
            ClearSignContextType.ETHEREUM_TOKEN,
          );
        });
      });

      describe("for NFT type", () => {
        it("should create callbacks to get NFT context", async () => {
          // GIVEN
          const context: EthereumClearSignContextSuccess = {
            type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
            payload: "test payload",
            reference: {
              type: ClearSignContextReferenceType.NFT,
              valuePath: [{ type: "TUPLE", offset: 0 }],
            },
          };
          const args = { ...defaultArgs, context };
          const extractedValues = [
            new Uint8Array([
              0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b,
              0x0c, 0x0d, 0x0e, 0x0f, 0x10, 0x11, 0x12, 0x13, 0x14, 0x15, 0x16,
            ]),
          ];
          transactionParserMock.extractValue.mockReturnValue(
            Right(extractedValues),
          );
          contextModuleMock.getFieldContext.mockResolvedValue({
            type: ClearSignContextType.ETHEREUM_NFT,
            payload: "nft result",
          });

          // WHEN
          const result = new BuildSubcontextsTask(apiMock, args).run();

          // THEN
          expect(result.subcontextCallbacks).toHaveLength(1);
          const callback = result.subcontextCallbacks[0]!;
          const callbackResult = await callback();
          expect(callbackResult).toEqual({
            type: ClearSignContextType.ETHEREUM_NFT,
            payload: "nft result",
          });
          expect(contextModuleMock.getFieldContext).toHaveBeenCalledWith(
            {
              chainId: 1,
              address: "0x030405060708090a0b0c0d0e0f10111213141516",
              deviceModelId: DeviceModelId.STAX,
            },
            ClearSignContextType.ETHEREUM_NFT,
          );
        });

        it("should create callbacks to get NFT as constant", async () => {
          // GIVEN
          const context: EthereumClearSignContextSuccess = {
            type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
            payload: "test payload",
            reference: {
              type: ClearSignContextReferenceType.NFT,
              value: "0x030405060708090a0b0c0d0e0f10111213141516",
            },
          };
          const args = { ...defaultArgs, context };
          contextModuleMock.getFieldContext.mockResolvedValue({
            type: ClearSignContextType.ETHEREUM_NFT,
            payload: "nft result",
          });

          // WHEN
          const result = new BuildSubcontextsTask(apiMock, args).run();

          // THEN
          expect(result.subcontextCallbacks).toHaveLength(1);
          const callback = result.subcontextCallbacks[0]!;
          const callbackResult = await callback();
          expect(callbackResult).toEqual({
            type: ClearSignContextType.ETHEREUM_NFT,
            payload: "nft result",
          });
          expect(contextModuleMock.getFieldContext).toHaveBeenCalledWith(
            {
              chainId: 1,
              address: "0x030405060708090a0b0c0d0e0f10111213141516",
              deviceModelId: DeviceModelId.STAX,
            },
            ClearSignContextType.ETHEREUM_NFT,
          );
        });
      });

      describe("for TRUSTED_NAME type", () => {
        it("should create callbacks to get trusted name context with challenge", async () => {
          // GIVEN
          const context: EthereumClearSignContextSuccess = {
            type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
            payload: "test payload",
            reference: {
              type: ClearSignContextReferenceType.TRUSTED_NAME,
              valuePath: [{ type: "TUPLE", offset: 0 }],
              types: ["type1", "type2"],
              sources: ["source1", "source2"],
            },
          };
          const args = { ...defaultArgs, context };
          const extractedValues = [
            new Uint8Array([
              0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b,
              0x0c, 0x0d, 0x0e, 0x0f, 0x10, 0x11, 0x12, 0x13, 0x14, 0x15, 0x16,
            ]),
          ];
          transactionParserMock.extractValue.mockReturnValue(
            Right(extractedValues),
          );
          contextModuleMock.getFieldContext.mockResolvedValue({
            type: ClearSignContextType.ETHEREUM_TRUSTED_NAME,
            payload: "trusted name result",
          });

          // WHEN
          const result = new BuildSubcontextsTask(apiMock, args).run();

          // THEN
          expect(result.subcontextCallbacks).toHaveLength(1);
          const callback = result.subcontextCallbacks[0]!;
          const callbackResult = await callback();
          expect(callbackResult).toEqual({
            type: ClearSignContextType.ETHEREUM_TRUSTED_NAME,
            payload: "trusted name result",
          });
          expect(apiMock.sendCommand).toHaveBeenCalledWith(
            expect.any(GetChallengeCommand),
          );
          expect(contextModuleMock.getFieldContext).toHaveBeenCalledWith(
            {
              chainId: 1,
              address: "0x030405060708090a0b0c0d0e0f10111213141516",
              challenge: "test-challenge",
              types: ["type1", "type2"],
              sources: ["source1", "source2"],
              deviceModelId: DeviceModelId.STAX,
            },
            ClearSignContextType.ETHEREUM_TRUSTED_NAME,
          );
        });

        it("should handle challenge command failure", async () => {
          // GIVEN
          const context: EthereumClearSignContextSuccess = {
            type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
            payload: "test payload",
            reference: {
              type: ClearSignContextReferenceType.TRUSTED_NAME,
              valuePath: [{ type: "TUPLE", offset: 0 }],
              types: ["type1"],
              sources: ["source1"],
            },
          };
          const args = { ...defaultArgs, context };
          const extractedValues = [
            new Uint8Array([
              0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b,
              0x0c, 0x0d, 0x0e, 0x0f, 0x10, 0x11, 0x12, 0x13, 0x14, 0x15, 0x16,
            ]),
          ];
          transactionParserMock.extractValue.mockReturnValue(
            Right(extractedValues),
          );
          const error = new UnknownDeviceExchangeError("Failed");
          apiMock.sendCommand.mockResolvedValueOnce(
            CommandResultFactory({
              error,
            }),
          );

          // WHEN
          const result = new BuildSubcontextsTask(apiMock, args).run();

          // THEN
          expect(result.subcontextCallbacks).toHaveLength(1);
          const callback = result.subcontextCallbacks[0]!;
          const callbackResult = await callback();
          expect(callbackResult).toEqual({
            error: new Error("Failed to get challenge"),
            type: ClearSignContextType.ERROR,
          });
        });
      });

      describe("for multiple values", () => {
        it("should create callbacks for each extracted value", async () => {
          // GIVEN
          const context: EthereumClearSignContextSuccess = {
            type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
            payload: "test payload",
            reference: {
              type: ClearSignContextReferenceType.TOKEN,
              valuePath: [{ type: "TUPLE", offset: 0 }],
            },
          };
          const args = { ...defaultArgs, context };
          const extractedValues = [
            new Uint8Array([
              0x01, 0x02, 0x03, 0x04, 0x05, 0x06, 0x07, 0x08, 0x09, 0x0a, 0x0b,
              0x0c, 0x0d, 0x0e, 0x0f, 0x10, 0x11, 0x12, 0x13, 0x14, 0x15, 0x16,
            ]),
            new Uint8Array([
              0x21, 0x22, 0x23, 0x24, 0x25, 0x26, 0x27, 0x28, 0x29, 0x2a, 0x2b,
              0x2c, 0x2d, 0x2e, 0x2f, 0x30, 0x31, 0x32, 0x33, 0x34, 0x35, 0x36,
            ]),
          ];
          transactionParserMock.extractValue.mockReturnValue(
            Right(extractedValues),
          );
          contextModuleMock.getFieldContext.mockResolvedValueOnce({
            type: ClearSignContextType.ETHEREUM_TOKEN,
            payload: "token result 1",
          });
          contextModuleMock.getFieldContext.mockResolvedValueOnce({
            type: ClearSignContextType.ETHEREUM_TOKEN,
            payload: "token result 2",
          });

          // WHEN
          const result = new BuildSubcontextsTask(apiMock, args).run();

          // THEN
          expect(result.subcontextCallbacks).toHaveLength(2);
          const callback1 = result.subcontextCallbacks[0]!;
          const callback2 = result.subcontextCallbacks[1]!;
          const callbackResult1 = await callback1();
          const callbackResult2 = await callback2();
          expect(callbackResult1).toEqual({
            type: ClearSignContextType.ETHEREUM_TOKEN,
            payload: "token result 1",
          });
          expect(callbackResult2).toEqual({
            type: ClearSignContextType.ETHEREUM_TOKEN,
            payload: "token result 2",
          });
          expect(contextModuleMock.getFieldContext).toHaveBeenCalledTimes(2);
          expect(contextModuleMock.getFieldContext).toHaveBeenNthCalledWith(
            1,
            {
              chainId: 1,
              address: "0x030405060708090a0b0c0d0e0f10111213141516",
              deviceModelId: DeviceModelId.STAX,
            },
            ClearSignContextType.ETHEREUM_TOKEN,
          );
          expect(contextModuleMock.getFieldContext).toHaveBeenNthCalledWith(
            2,
            {
              chainId: 1,
              address: "0x232425262728292a2b2c2d2e2f30313233343536",
              deviceModelId: DeviceModelId.STAX,
            },
            ClearSignContextType.ETHEREUM_TOKEN,
          );
        });
      });
    });
  });

  describe("when context has no reference", () => {
    it("should return context with empty subcontextCallbacks", () => {
      // GIVEN
      const context: EthereumClearSignContextSuccess = {
        type: ClearSignContextType.ETHEREUM_TOKEN,
        payload: "test payload",
      };
      const args = { ...defaultArgs, context };

      // WHEN
      const result = new BuildSubcontextsTask(apiMock, args).run();

      // THEN
      expect(result.subcontextCallbacks).toHaveLength(0);
    });
  });

  describe("when context has reference but no valuePath", () => {
    it("should return context with empty subcontextCallbacks", () => {
      // GIVEN
      const context: EthereumClearSignContextSuccess = {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "test payload",
        reference: {
          type: ClearSignContextReferenceType.TOKEN,
          valuePath: undefined as unknown as GenericPath,
        },
      };
      const args = { ...defaultArgs, context };

      // WHEN
      const result = new BuildSubcontextsTask(apiMock, args).run();

      // THEN
      expect(result.subcontextCallbacks).toHaveLength(0);
    });
  });

  describe("error handling", () => {
    it("should throw error for uncovered context type", () => {
      // GIVEN
      const context = {
        type: "UNKNOWN_TYPE" as EthereumClearSignContextSuccess["type"],
        payload: "test payload",
      } as EthereumClearSignContextSuccess;
      const args = { ...defaultArgs, context };

      // WHEN / THEN
      expect(() => new BuildSubcontextsTask(apiMock, args).run()).toThrow(
        "Uncovered type: UNKNOWN_TYPE",
      );
    });

    it("should throw error for uncovered reference type", () => {
      // GIVEN
      const context: EthereumClearSignContextSuccess = {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "test payload",
        reference: {
          type: "UNKNOWN_REFERENCE_TYPE" as ClearSignContextReference["type"],
        } as ClearSignContextReference,
      };
      const args = { ...defaultArgs, context };

      // WHEN / THEN
      expect(() => new BuildSubcontextsTask(apiMock, args).run()).toThrow(
        "Uncovered reference type: UNKNOWN_REFERENCE_TYPE",
      );
    });
  });

  describe("CALLDATA reference type", () => {
    it("should return empty subcontextCallbacks for CALLDATA reference", () => {
      // GIVEN
      const context: EthereumClearSignContextSuccess = {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "test payload",
        reference: {
          type: ClearSignContextReferenceType.CALLDATA,
          callee: [{ type: "TUPLE", offset: 0 }],
          valuePath: [{ type: "TUPLE", offset: 0 }],
        },
      };
      const args = { ...defaultArgs, context };

      // WHEN
      const result = new BuildSubcontextsTask(apiMock, args).run();

      // THEN
      expect(result.subcontextCallbacks).toHaveLength(0);
    });
  });

  describe("references without valuePath", () => {
    it("should return empty subcontextCallbacks for ENUM reference without valuePath", () => {
      // GIVEN
      const context: EthereumClearSignContextSuccess = {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "test payload",
        reference: {
          type: ClearSignContextReferenceType.ENUM,
          id: 1,
          valuePath: undefined as unknown as GenericPath,
        },
      };
      const args = { ...defaultArgs, context };

      // WHEN
      const result = new BuildSubcontextsTask(apiMock, args).run();

      // THEN
      expect(result.subcontextCallbacks).toHaveLength(0);
    });

    it("should return empty subcontextCallbacks for TRUSTED_NAME reference without valuePath", () => {
      // GIVEN
      const context: EthereumClearSignContextSuccess = {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "test payload",
        reference: {
          type: ClearSignContextReferenceType.TRUSTED_NAME,
          types: ["type1"],
          sources: ["source1"],
          valuePath: undefined as unknown as GenericPath,
        },
      };
      const args = { ...defaultArgs, context };

      // WHEN
      const result = new BuildSubcontextsTask(apiMock, args).run();

      // THEN
      expect(result.subcontextCallbacks).toHaveLength(0);
    });
  });

  describe("PROXY_INFO context type", () => {
    beforeEach(() => {
      apiMock.sendCommand.mockResolvedValue(
        CommandResultFactory({ data: { challenge: "test-challenge" } }),
      );
    });

    it("should create callback to get proxy delegate call context", async () => {
      // GIVEN
      const context: EthereumClearSignContextSuccess = {
        type: ClearSignContextType.ETHEREUM_PROXY_INFO,
        payload: "proxy payload",
      };
      const args = {
        ...defaultArgs,
        context,
        subset: {
          ...defaultArgs.subset,
          to: "0x1234567890123456789012345678901234567890",
          data: "0xabcdef",
        },
      };
      contextModuleMock.getFieldContext.mockResolvedValue({
        type: ClearSignContextType.ETHEREUM_PROXY_INFO,
        payload: "proxy result",
      });

      // WHEN
      const result = new BuildSubcontextsTask(apiMock, args).run();

      // THEN
      expect(result.subcontextCallbacks).toHaveLength(1);
      const callback = result.subcontextCallbacks[0]!;
      const callbackResult = await callback();

      expect(callbackResult).toEqual({
        type: ClearSignContextType.ETHEREUM_PROXY_INFO,
        payload: "proxy result",
      });
      expect(apiMock.sendCommand).toHaveBeenCalledWith(
        expect.any(GetChallengeCommand),
      );
      expect(contextModuleMock.getFieldContext).toHaveBeenCalledWith(
        {
          chainId: 1,
          proxyAddress: "0x1234567890123456789012345678901234567890",
          calldata: "0xabcdef",
          deviceModelId: DeviceModelId.STAX,
          challenge: "test-challenge",
        },
        ClearSignContextType.ETHEREUM_PROXY_INFO,
      );
    });

    it("should handle challenge command failure", async () => {
      // GIVEN
      const context: EthereumClearSignContextSuccess = {
        type: ClearSignContextType.ETHEREUM_PROXY_INFO,
        payload: "proxy payload",
      };
      const args = {
        ...defaultArgs,
        context,
        subset: {
          ...defaultArgs.subset,
          to: "0x1234567890123456789012345678901234567890",
          data: "0xabcdef",
        },
      };
      const error = new UnknownDeviceExchangeError("Failed");
      apiMock.sendCommand.mockResolvedValueOnce(
        CommandResultFactory({
          error,
        }),
      );

      // WHEN
      const result = new BuildSubcontextsTask(apiMock, args).run();

      // THEN
      expect(result.subcontextCallbacks).toHaveLength(1);
      const callback = result.subcontextCallbacks[0]!;
      const callbackResult = await callback();

      expect(callbackResult).toEqual({
        error: new Error("Failed to get challenge"),
        type: ClearSignContextType.ERROR,
      });
      expect(apiMock.sendCommand).toHaveBeenCalledWith(
        expect.any(GetChallengeCommand),
      );
      expect(contextModuleMock.getFieldContext).not.toHaveBeenCalled();
    });

    it("should handle missing proxy address", async () => {
      // GIVEN
      const context: EthereumClearSignContextSuccess = {
        type: ClearSignContextType.ETHEREUM_PROXY_INFO,
        payload: "proxy payload",
      };
      const args = {
        ...defaultArgs,
        context,
        subset: {
          ...defaultArgs.subset,
          to: undefined,
          data: "0xabcdef",
        },
      };

      // WHEN
      const result = new BuildSubcontextsTask(apiMock, args).run();

      // THEN
      expect(result.subcontextCallbacks).toHaveLength(1);
      const callback = result.subcontextCallbacks[0]!;
      const callbackResult = await callback();

      expect(callbackResult).toEqual({
        error: new Error("Failed to get proxy address"),
        type: ClearSignContextType.ERROR,
      });
      expect(apiMock.sendCommand).toHaveBeenCalledWith(
        expect.any(GetChallengeCommand),
      );
      expect(contextModuleMock.getFieldContext).not.toHaveBeenCalled();
    });

    it("should use correct device model id in context", async () => {
      // GIVEN
      const context: EthereumClearSignContextSuccess = {
        type: ClearSignContextType.ETHEREUM_PROXY_INFO,
        payload: "proxy payload",
      };
      const args = {
        ...defaultArgs,
        context,
        deviceModelId: DeviceModelId.NANO_SP,
        subset: {
          ...defaultArgs.subset,
          to: "0x1234567890123456789012345678901234567890",
          data: "0xabcdef",
        },
      };
      contextModuleMock.getFieldContext.mockResolvedValue({
        type: ClearSignContextType.ETHEREUM_PROXY_INFO,
        payload: "proxy result",
      });

      // WHEN
      const result = new BuildSubcontextsTask(apiMock, args).run();

      // THEN
      expect(result.subcontextCallbacks).toHaveLength(1);
      const callback = result.subcontextCallbacks[0]!;
      await callback();

      expect(contextModuleMock.getFieldContext).toHaveBeenCalledWith(
        {
          chainId: 1,
          proxyAddress: "0x1234567890123456789012345678901234567890",
          calldata: "0xabcdef",
          deviceModelId: DeviceModelId.NANO_SP,
          challenge: "test-challenge",
        },
        ClearSignContextType.ETHEREUM_PROXY_INFO,
      );
    });
  });

  describe("edge cases", () => {
    it("should handle value array shorter than 20 bytes for address extraction", async () => {
      // GIVEN
      const context: EthereumClearSignContextSuccess = {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "test payload",
        reference: {
          type: ClearSignContextReferenceType.TOKEN,
          valuePath: [{ type: "TUPLE", offset: 0 }],
        },
      };
      const args = { ...defaultArgs, context };
      const extractedValues = [new Uint8Array([0x01, 0x02, 0x03])]; // Only 3 bytes
      transactionParserMock.extractValue.mockReturnValue(
        Right(extractedValues),
      );
      contextModuleMock.getFieldContext.mockResolvedValue({
        type: ClearSignContextType.ERROR,
        message: "Invalid address",
      });

      // WHEN
      const result = new BuildSubcontextsTask(apiMock, args).run();

      // THEN
      expect(result.subcontextCallbacks).toHaveLength(1);
      const callback = result.subcontextCallbacks[0]!;
      const callbackResult = await callback();
      expect(callbackResult).toEqual({
        type: ClearSignContextType.ERROR,
        message: "Invalid address",
      });
      expect(contextModuleMock.getFieldContext).toHaveBeenCalledWith(
        {
          chainId: 1,
          address: "0x010203",
          deviceModelId: DeviceModelId.STAX,
        },
        ClearSignContextType.ETHEREUM_TOKEN,
      );
    });

    it("should handle empty value array", async () => {
      // GIVEN
      const context: EthereumClearSignContextSuccess = {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "test payload",
        reference: {
          type: ClearSignContextReferenceType.TOKEN,
          valuePath: [{ type: "TUPLE", offset: 0 }],
        },
      };
      const args = { ...defaultArgs, context };
      const extractedValues = [new Uint8Array([])]; // Empty array
      transactionParserMock.extractValue.mockReturnValue(
        Right(extractedValues),
      );
      contextModuleMock.getFieldContext.mockResolvedValue({
        type: ClearSignContextType.ETHEREUM_TOKEN,
        payload: "token result",
      });

      // WHEN
      const result = new BuildSubcontextsTask(apiMock, args).run();

      // THEN
      expect(result.subcontextCallbacks).toHaveLength(1);

      // Verify the callback calls getContext with empty address
      const callback = result.subcontextCallbacks[0]!;
      const callbackResult = await callback();
      expect(callbackResult).toEqual({
        type: ClearSignContextType.ETHEREUM_TOKEN,
        payload: "token result",
      });
      expect(contextModuleMock.getFieldContext).toHaveBeenCalledWith(
        {
          chainId: 1,
          address: "0x",
          deviceModelId: DeviceModelId.STAX,
        },
        ClearSignContextType.ETHEREUM_TOKEN,
      );
    });
  });
  describe("map references", () => {
    // OpenCover submitQuote: the cover and payment tokens are looked up in maps keyed by asset ids
    const word = (value: number) => value.toString(16).padStart(64, "0");
    const calldata = `0xf7a7ae09${[
      0xff, // providerId
      0x81, // productId
      2, // coverAssetId: USDC
      0x77359400, // coverAmount
      0, // paymentAssetId: native currency
      0x2a1, // premiumAmount
      0, // feeAmount
      0x1e, // coverExpiry
      0x6ac3c4b3, // validUntil
    ]
      .map(word)
      .join("")}` as const;
    const coverAssetIdPath: GenericPath = [
      { type: "TUPLE", offset: 0 },
      { type: "TUPLE", offset: 2 },
      { type: "LEAF", leafType: "STATIC_LEAF" },
    ];
    const paymentAssetIdPath: GenericPath = [
      { type: "TUPLE", offset: 0 },
      { type: "TUPLE", offset: 4 },
      { type: "LEAF", leafType: "STATIC_LEAF" },
    ];
    const mapEntry = (id: number, key: number, value: string) => ({
      type: ClearSignContextType.ETHEREUM_MAP_ENTRY as const,
      id,
      key: `0x${word(key)}`,
      value,
      payload: `map entry ${id}/${key}`,
    });
    const USDC = "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913";
    const NATIVE = "0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee";
    const mapEntries = [
      mapEntry(0, 0, NATIVE),
      mapEntry(0, 2, USDC),
      mapEntry(1, 0, NATIVE),
      mapEntry(1, 2, USDC),
    ];

    let mapArgs: BuildSubcontextsTaskArgs;

    beforeEach(() => {
      mapArgs = {
        ...defaultArgs,
        contextOptional: mapEntries,
        transactionParser: new TransactionParserService(),
        subset: { ...defaultArgs.subset, chainId: 8453, data: calldata },
      };
      contextModuleMock.getFieldContext.mockResolvedValue({
        type: ClearSignContextType.ETHEREUM_TOKEN,
        payload: "token",
      });
    });

    it("should provide the map entry matching the key, then the token it resolves to", async () => {
      // GIVEN
      const map = { id: 0, keyPath: coverAssetIdPath, source: "CAL" as const };
      const context: EthereumClearSignContextSuccess = {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "field",
        reference: { type: ClearSignContextReferenceType.TOKEN, map },
        mapReferences: [map],
      };

      // WHEN
      const result = new BuildSubcontextsTask(apiMock, {
        ...mapArgs,
        context,
      }).run();

      // THEN
      expect(result.subcontextCallbacks).toHaveLength(2);
      expect(await result.subcontextCallbacks[0]!()).toEqual(mapEntries[1]);
      expect(await result.subcontextCallbacks[1]!()).toEqual({
        type: ClearSignContextType.ETHEREUM_TOKEN,
        payload: "token",
      });
      expect(contextModuleMock.getFieldContext).toHaveBeenCalledWith(
        { chainId: 8453, address: USDC, deviceModelId: DeviceModelId.STAX },
        ClearSignContextType.ETHEREUM_TOKEN,
      );
    });

    it("should look up the map matching the map id", async () => {
      // GIVEN
      const map = {
        id: 1,
        keyPath: paymentAssetIdPath,
        source: "CAL" as const,
      };
      const context: EthereumClearSignContextSuccess = {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "field",
        reference: { type: ClearSignContextReferenceType.TOKEN, map },
        mapReferences: [map],
      };

      // WHEN
      const result = new BuildSubcontextsTask(apiMock, {
        ...mapArgs,
        context,
      }).run();

      // THEN
      expect(result.subcontextCallbacks).toHaveLength(2);
      expect(await result.subcontextCallbacks[0]!()).toEqual(mapEntries[2]);
      await result.subcontextCallbacks[1]!();
      expect(contextModuleMock.getFieldContext).toHaveBeenCalledWith(
        { chainId: 8453, address: NATIVE, deviceModelId: DeviceModelId.STAX },
        ClearSignContextType.ETHEREUM_TOKEN,
      );
    });

    it("should resolve an NFT collection from a map entry", async () => {
      // GIVEN
      const map = { id: 0, keyPath: coverAssetIdPath, source: "CAL" as const };
      const context: EthereumClearSignContextSuccess = {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "field",
        reference: { type: ClearSignContextReferenceType.NFT, map },
        mapReferences: [map],
      };

      // WHEN
      const result = new BuildSubcontextsTask(apiMock, {
        ...mapArgs,
        context,
      }).run();

      // THEN
      expect(result.subcontextCallbacks).toHaveLength(2);
      await result.subcontextCallbacks[1]!();
      expect(contextModuleMock.getFieldContext).toHaveBeenCalledWith(
        { chainId: 8453, address: USDC, deviceModelId: DeviceModelId.STAX },
        ClearSignContextType.ETHEREUM_NFT,
      );
    });

    it("should provide map entries before the other subcontexts of the field", async () => {
      // GIVEN
      const context: EthereumClearSignContextSuccess = {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "field",
        reference: {
          type: ClearSignContextReferenceType.TOKEN,
          value: USDC,
        },
        mapReferences: [
          { id: 0, keyPath: coverAssetIdPath, source: "CAL" as const },
          { id: 1, keyPath: paymentAssetIdPath, source: "CAL" as const },
        ],
      };

      // WHEN
      const result = new BuildSubcontextsTask(apiMock, {
        ...mapArgs,
        context,
      }).run();

      // THEN
      expect(result.subcontextCallbacks).toHaveLength(3);
      expect(await result.subcontextCallbacks[0]!()).toEqual(mapEntries[1]);
      expect(await result.subcontextCallbacks[1]!()).toEqual(mapEntries[2]);
      expect(await result.subcontextCallbacks[2]!()).toEqual({
        type: ClearSignContextType.ETHEREUM_TOKEN,
        payload: "token",
      });
    });

    it("should not provide anything when no map entry matches the key", () => {
      // GIVEN
      const map = { id: 0, keyPath: coverAssetIdPath, source: "CAL" as const };
      const context: EthereumClearSignContextSuccess = {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "field",
        reference: { type: ClearSignContextReferenceType.TOKEN, map },
        mapReferences: [map],
      };

      // WHEN
      const result = new BuildSubcontextsTask(apiMock, {
        ...mapArgs,
        context,
        contextOptional: [mapEntry(0, 5, USDC), mapEntry(1, 2, USDC)],
      }).run();

      // THEN
      expect(result.subcontextCallbacks).toHaveLength(0);
    });

    it("should not provide anything when the key cannot be read from the transaction", () => {
      // GIVEN
      const map = { id: 0, keyPath: coverAssetIdPath, source: "CAL" as const };
      const context: EthereumClearSignContextSuccess = {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "field",
        reference: { type: ClearSignContextReferenceType.TOKEN, map },
        mapReferences: [map],
      };

      // WHEN
      const result = new BuildSubcontextsTask(apiMock, {
        ...mapArgs,
        context,
        subset: { ...mapArgs.subset, data: "0xf7a7ae09" },
      }).run();

      // THEN
      expect(result.subcontextCallbacks).toHaveLength(0);
    });

    it("should fail for a map of the Trust Service, even with a CAL map entry of the same id", () => {
      // GIVEN
      const map = {
        id: 0,
        keyPath: coverAssetIdPath,
        source: "TRUST_SERVICE" as const,
      };
      const context: EthereumClearSignContextSuccess = {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "field",
        mapReferences: [map],
      };

      // WHEN
      const run = () =>
        new BuildSubcontextsTask(apiMock, {
          ...mapArgs,
          context,
        }).run();

      // THEN
      expect(run).toThrow(
        expect.objectContaining({
          _tag: "UnknownDAError",
          originalError: new Error(
            "ERC-7730 oracles are not supported yet: map 0 must be resolved by the Trust Service",
          ),
        }),
      );
    });

    it("should fail when a field also looks up a map of the Trust Service", () => {
      // GIVEN
      const context: EthereumClearSignContextSuccess = {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "field",
        reference: {
          type: ClearSignContextReferenceType.TOKEN,
          map: {
            id: 1,
            keyPath: paymentAssetIdPath,
            source: "TRUST_SERVICE",
          },
        },
        mapReferences: [
          { id: 0, keyPath: coverAssetIdPath, source: "CAL" },
          { id: 1, keyPath: paymentAssetIdPath, source: "TRUST_SERVICE" },
        ],
      };

      // WHEN
      const run = () =>
        new BuildSubcontextsTask(apiMock, {
          ...mapArgs,
          context,
        }).run();

      // THEN
      expect(run).toThrow(
        expect.objectContaining({
          _tag: "UnknownDAError",
          originalError: new Error(
            "ERC-7730 oracles are not supported yet: map 1 must be resolved by the Trust Service",
          ),
        }),
      );
      expect(contextModuleMock.getFieldContext).not.toHaveBeenCalled();
    });
  });
});
