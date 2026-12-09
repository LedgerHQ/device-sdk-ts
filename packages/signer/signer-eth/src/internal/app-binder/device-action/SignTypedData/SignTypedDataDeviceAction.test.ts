/* eslint @typescript-eslint/consistent-type-imports: 0 */
import {
  ClearSignContextType,
  type ContextModule,
} from "@ledgerhq/context-module";
import {
  CommandResultFactory,
  DeviceActionStatus,
  DeviceModelId,
  DeviceSessionStateType,
  DeviceStatus,
  type TransportDeviceModel,
  UnknownDAError,
  UserInteractionRequired,
} from "@ledgerhq/device-management-kit";
import { Just, Nothing } from "purify-ts";

import { type SignTypedDataDAState } from "@api/app-binder/SignTypedDataDeviceActionTypes";
import { SignTypedDataDAStateStep } from "@api/app-binder/SignTypedDataDeviceActionTypes";
import { ClearSigningType } from "@api/model/ClearSigningType";
import { EthAppCommandErrorFactory } from "@internal/app-binder/command/utils/ethAppErrors";
import { makeDeviceActionInternalApiMock } from "@internal/app-binder/device-action/__test-utils__/makeInternalApi";
import { setupOpenAppDAMock } from "@internal/app-binder/device-action/__test-utils__/setupOpenAppDAMock";
import { testDeviceActionStates } from "@internal/app-binder/device-action/__test-utils__/testDeviceActionStates";
import { type ProvideEIP712ContextTaskArgs } from "@internal/app-binder/task/ProvideEIP712ContextTask";
import { type TransactionMapperService } from "@internal/transaction/service/mapper/TransactionMapperService";
import { type TransactionParserService } from "@internal/transaction/service/parser/TransactionParserService";
import {
  PrimitiveType,
  StructType,
  TypedDataValueField,
} from "@internal/typed-data/model/Types";
import { type TypedDataParserService } from "@internal/typed-data/service/TypedDataParserService";

import { SignTypedDataDeviceAction } from "./SignTypedDataDeviceAction";

const mockLogger = {
  debug: vi.fn(),
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
  subscribers: [],
};
const mockLoggerFactory = (_tag: string) => mockLogger;

vi.mock("@ledgerhq/device-management-kit", async (importOriginal) => {
  const original =
    await importOriginal<typeof import("@ledgerhq/device-management-kit")>();
  return {
    ...original,
    OpenAppDeviceAction: vi.fn(() => ({
      makeStateMachine: vi.fn(),
    })),
  };
});

describe("SignTypedDataDeviceAction", () => {
  const TEST_MESSAGE = {
    domain: {},
    message: {},
    primaryType: "TestMessage",
    types: {},
  };
  const TEST_BUILT_CONTEXT: ProvideEIP712ContextTaskArgs = {
    deviceModelId: DeviceModelId.STAX,
    useDescriptorJoinId: false,
    derivationPath: "44'/60'/0'/0/0",
    types: {
      PermitSingle: {
        details: new StructType("PermitDetails"),
        spender: new PrimitiveType("address", "address", Nothing),
        sigDeadline: new PrimitiveType("uint256", "uint", Just(32)),
      },
    },
    domain: [
      {
        path: "chainId",
        type: "uint256",
        value: new TypedDataValueField(Uint8Array.from([137])),
      },
    ],
    message: [
      {
        path: "details.expiration",
        type: "uint48",
        value: new TypedDataValueField(Uint8Array.from([0x13])),
      },
    ],
    clearSignContext: Just({
      type: "success",
      messageInfo: {
        displayName: "Permit2",
        filtersCount: 1,
        signature:
          "3045022100e3c597d13d28a87a88b0239404c668373cf5063362f2a81d09eed4582941dfe802207669aabb504fd5b95b2734057f6b8bbf51f14a69a5f9bdf658a5952cefbf44d3",
      },
      trustedNamesAddresses: {},
      tokens: {},
      calldatas: {},
      proxy: undefined,
      filters: {
        "details.amount": {
          displayName: "Amount allowance",
          path: "details.amount",
          signature:
            "304402201a46e6b4ef89eaf9fcf4945d053bfc5616a826400fd758312fbbe976bafc07ec022025a9b408722baf983ee053f90179c75b0c55bb0668f437d55493e36069bbd5a3",
          tokenIndex: 255,
          type: "amount",
        },
      },
    }),
    calldatasPreContexts: {},
    calldatasPostContexts: {},
    additionalContexts: [],
    loggerFactory: mockLoggerFactory,
  };
  const FROM = "0x8ceb23fd6bc0add59e62ac25578270cff1b9f619";

  const mockParser: TypedDataParserService = {
    parse: vi.fn(),
  };
  const mockTransactionParser: TransactionParserService = {
    extractValue: vi.fn(),
  } as unknown as TransactionParserService;
  const mockTransactionMapper: TransactionMapperService = {
    mapTransactionToSubset: vi.fn(),
  };
  const mockContextModule = {
    getFieldContext: vi.fn(),
    getContexts: vi.fn(),
    getTypedDataFilters: vi.fn(),
    report: vi.fn(),
  };
  const apiMock = makeDeviceActionInternalApiMock();
  const getAppConfigMock = vi.fn();
  const web3CheckOptInMock = vi.fn();
  const buildContextMock = vi.fn();
  const provideContextMock = vi.fn();
  const signTypedDataMock = vi.fn();
  const signTypedDataLegacyMock = vi.fn();
  const buildTypedDataV2ContextMock = vi.fn();
  const signTypedDataV2Mock = vi.fn();
  const getAddressMock = vi.fn();
  const detectBlindSigningMock = vi.fn();
  function extractDependenciesMock() {
    detectBlindSigningMock.mockResolvedValue({ isBlindSign: false });
    buildTypedDataV2ContextMock.mockResolvedValue([]);
    return {
      getAddress: getAddressMock,
      getAppConfig: getAppConfigMock,
      web3CheckOptIn: web3CheckOptInMock,
      buildContext: buildContextMock,
      provideContext: provideContextMock,
      signTypedData: signTypedDataMock,
      signTypedDataLegacy: signTypedDataLegacyMock,
      buildTypedDataV2Context: buildTypedDataV2ContextMock,
      signTypedDataV2: signTypedDataV2Mock,
      detectBlindSigning: detectBlindSigningMock,
    };
  }

  function createAppConfig(
    version: string,
    web3ChecksEnabled: boolean,
    web3ChecksOptIn: boolean,
  ) {
    return {
      blindSigningEnabled: false,
      web3ChecksEnabled,
      web3ChecksOptIn,
      version,
    };
  }

  function setupAppConfig(
    version: string,
    web3ChecksEnabled: boolean,
    web3ChecksOptIn: boolean,
  ) {
    apiMock.getDeviceSessionState.mockReturnValue({
      sessionStateType: DeviceSessionStateType.ReadyWithoutSecureChannel,
      deviceStatus: DeviceStatus.CONNECTED,
      installedApps: [],
      currentApp: { name: "Ethereum", version },
      deviceModelId: DeviceModelId.FLEX,
      isSecureConnectionAllowed: false,
    });
    apiMock.getDeviceModel.mockReturnValue({
      id: DeviceModelId.FLEX,
    } as unknown as TransportDeviceModel);
    getAppConfigMock.mockResolvedValue(
      CommandResultFactory({
        data: createAppConfig(version, web3ChecksEnabled, web3ChecksOptIn),
      }),
    );
  }

  beforeEach(() => {
    vi.resetAllMocks();
    apiMock.getDeviceSessionState.mockReturnValue({
      sessionStateType: DeviceSessionStateType.ReadyWithoutSecureChannel,
      deviceStatus: DeviceStatus.CONNECTED,
      installedApps: [],
      currentApp: { name: "Ethereum", version: "1.15.0" },
      deviceModelId: DeviceModelId.FLEX,
      isSecureConnectionAllowed: false,
    });
    apiMock.getDeviceModel.mockReturnValue({
      id: DeviceModelId.FLEX,
    } as unknown as TransportDeviceModel);
  });

  describe("Success case", () => {
    it("should call external dependencies with the correct parameters", () =>
      new Promise<void>((resolve, reject) => {
        setupOpenAppDAMock();
        setupAppConfig("1.15.0", false, false);
        getAddressMock.mockResolvedValueOnce(
          CommandResultFactory({
            data: { address: FROM },
          }),
        );

        const deviceAction = new SignTypedDataDeviceAction({
          input: {
            derivationPath: "44'/60'/0'/0/0",
            data: TEST_MESSAGE,
            contextModule: mockContextModule as unknown as ContextModule,
            parser: mockParser,
            transactionParser: mockTransactionParser,
            transactionMapper: mockTransactionMapper,
            skipOpenApp: false,
          },
        });

        // Mock the dependencies to return some sample data
        vi.spyOn(deviceAction, "extractDependencies").mockReturnValue(
          extractDependenciesMock(),
        );
        buildContextMock.mockResolvedValueOnce(TEST_BUILT_CONTEXT);
        provideContextMock.mockResolvedValueOnce(
          CommandResultFactory({ data: undefined }),
        );
        signTypedDataMock.mockResolvedValueOnce(
          CommandResultFactory({
            data: {
              v: 0x1c,
              r: "0x8a540510e13b0f2b11a451275716d29e08caad07e89a1c84964782fb5e1ad788",
              s: "0x64a0de235b270fbe81e8e40688f4a9f9ad9d283d690552c9331d7773ceafa513",
            },
          }),
        );

        // Expected intermediate values for the following state sequence:
        //   Initial -> OpenApp -> BuildContext -> ProvideContext -> SignTypedData
        const expectedStates: Array<SignTypedDataDAState> = [
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.OPEN_APP,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.ConfirmOpenApp,
              step: SignTypedDataDAStateStep.OPEN_APP,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.GET_APP_CONFIG,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.GET_ADDRESS,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.BUILD_CONTEXT,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.SignTypedData,
              step: SignTypedDataDAStateStep.PROVIDE_CONTEXT,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.SignTypedData,
              step: SignTypedDataDAStateStep.SIGN_TYPED_DATA,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.DETECT_BLIND_SIGNING,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            output: {
              v: 0x1c,
              r: "0x8a540510e13b0f2b11a451275716d29e08caad07e89a1c84964782fb5e1ad788",
              s: "0x64a0de235b270fbe81e8e40688f4a9f9ad9d283d690552c9331d7773ceafa513",
            },
            status: DeviceActionStatus.Completed,
          },
        ];

        testDeviceActionStates(deviceAction, expectedStates, apiMock, {
          onError: reject,
          onDone: () => {
            // Verify mocks calls parameters
            expect(buildContextMock).toHaveBeenCalledWith(
              expect.objectContaining({
                input: {
                  contextModule: mockContextModule,
                  parser: mockParser,
                  transactionParser: mockTransactionParser,
                  transactionMapper: mockTransactionMapper,
                  data: TEST_MESSAGE,
                  appConfig: createAppConfig("1.15.0", false, false),
                  derivationPath: "44'/60'/0'/0/0",
                  from: FROM,
                },
              }),
            );

            expect(provideContextMock).toHaveBeenCalledWith(
              expect.objectContaining({
                input: {
                  contextModule: mockContextModule,
                  taskArgs: TEST_BUILT_CONTEXT,
                },
              }),
            );

            expect(signTypedDataMock).toHaveBeenCalledWith(
              expect.objectContaining({
                input: {
                  derivationPath: "44'/60'/0'/0/0",
                },
              }),
            );

            resolve();
          },
        });
      }));

    it("should be successful whlie skipping OpenApp", () =>
      new Promise<void>((resolve, reject) => {
        setupOpenAppDAMock();
        setupAppConfig("1.15.0", false, false);
        getAddressMock.mockResolvedValueOnce(
          CommandResultFactory({
            data: { address: FROM },
          }),
        );

        const deviceAction = new SignTypedDataDeviceAction({
          input: {
            derivationPath: "44'/60'/0'/0/0",
            data: TEST_MESSAGE,
            contextModule: mockContextModule as unknown as ContextModule,
            parser: mockParser,
            transactionParser: mockTransactionParser,
            transactionMapper: mockTransactionMapper,
            skipOpenApp: true,
          },
        });

        // Mock the dependencies to return some sample data
        vi.spyOn(deviceAction, "extractDependencies").mockReturnValue(
          extractDependenciesMock(),
        );
        buildContextMock.mockResolvedValueOnce(TEST_BUILT_CONTEXT);
        provideContextMock.mockResolvedValueOnce(
          CommandResultFactory({ data: undefined }),
        );
        signTypedDataMock.mockResolvedValueOnce(
          CommandResultFactory({
            data: {
              v: 0x1c,
              r: "0x8a540510e13b0f2b11a451275716d29e08caad07e89a1c84964782fb5e1ad788",
              s: "0x64a0de235b270fbe81e8e40688f4a9f9ad9d283d690552c9331d7773ceafa513",
            },
          }),
        );

        // Expected intermediate values for the following state sequence:
        //   Initial -> BuildContext -> ProvideContext -> SignTypedData
        const expectedStates: Array<SignTypedDataDAState> = [
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.GET_APP_CONFIG,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.GET_ADDRESS,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.BUILD_CONTEXT,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.SignTypedData,
              step: SignTypedDataDAStateStep.PROVIDE_CONTEXT,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.SignTypedData,
              step: SignTypedDataDAStateStep.SIGN_TYPED_DATA,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.DETECT_BLIND_SIGNING,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            output: {
              v: 0x1c,
              r: "0x8a540510e13b0f2b11a451275716d29e08caad07e89a1c84964782fb5e1ad788",
              s: "0x64a0de235b270fbe81e8e40688f4a9f9ad9d283d690552c9331d7773ceafa513",
            },
            status: DeviceActionStatus.Completed,
          },
        ];

        testDeviceActionStates(deviceAction, expectedStates, apiMock, {
          onError: reject,
          onDone: resolve,
        });
      }));

    it("should fallback to legacy signing if the new one fails", () =>
      new Promise<void>((resolve, reject) => {
        setupOpenAppDAMock();
        setupAppConfig("1.15.0", false, false);
        getAddressMock.mockResolvedValueOnce(
          CommandResultFactory({
            data: { address: FROM },
          }),
        );

        const deviceAction = new SignTypedDataDeviceAction({
          input: {
            derivationPath: "44'/60'/0'/0/0",
            data: TEST_MESSAGE,
            contextModule: mockContextModule as unknown as ContextModule,
            parser: mockParser,
            transactionParser: mockTransactionParser,
            transactionMapper: mockTransactionMapper,
            skipOpenApp: false,
          },
        });

        // Mock the providing error
        vi.spyOn(deviceAction, "extractDependencies").mockReturnValue(
          extractDependenciesMock(),
        );
        buildContextMock.mockResolvedValueOnce(TEST_BUILT_CONTEXT);
        provideContextMock.mockResolvedValueOnce(
          CommandResultFactory({
            error: EthAppCommandErrorFactory({
              errorCode: "6a80",
              message: "",
            }),
          }),
        );
        signTypedDataLegacyMock.mockResolvedValueOnce(
          CommandResultFactory({
            data: {
              v: 0x1c,
              r: "0x8a540510e13b0f2b11a451275716d29e08caad07e89a1c84964782fb5e1ad788",
              s: "0x64a0de235b270fbe81e8e40688f4a9f9ad9d283d690552c9331d7773ceafa513",
            },
          }),
        );

        const expectedStates: Array<SignTypedDataDAState> = [
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.OPEN_APP,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.ConfirmOpenApp,
              step: SignTypedDataDAStateStep.OPEN_APP,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.GET_APP_CONFIG,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.GET_ADDRESS,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.BUILD_CONTEXT,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.SignTypedData,
              step: SignTypedDataDAStateStep.PROVIDE_CONTEXT,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.SignTypedData,
              step: SignTypedDataDAStateStep.SIGN_TYPED_DATA_LEGACY,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.DETECT_BLIND_SIGNING,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            output: {
              v: 0x1c,
              r: "0x8a540510e13b0f2b11a451275716d29e08caad07e89a1c84964782fb5e1ad788",
              s: "0x64a0de235b270fbe81e8e40688f4a9f9ad9d283d690552c9331d7773ceafa513",
            },
            status: DeviceActionStatus.Completed,
          },
        ];

        testDeviceActionStates(deviceAction, expectedStates, apiMock, {
          onError: reject,
          onDone: resolve,
        });
      }));

    it("should fallback to legacy signing BuildContext fails", () =>
      new Promise<void>((resolve, reject) => {
        setupOpenAppDAMock();
        setupAppConfig("1.15.0", false, false);
        getAddressMock.mockResolvedValueOnce(
          CommandResultFactory({
            data: { address: FROM },
          }),
        );

        const deviceAction = new SignTypedDataDeviceAction({
          input: {
            derivationPath: "44'/60'/0'/0/0",
            data: TEST_MESSAGE,
            contextModule: mockContextModule as unknown as ContextModule,
            parser: mockParser,
            transactionParser: mockTransactionParser,
            transactionMapper: mockTransactionMapper,
            skipOpenApp: false,
          },
        });

        // Mock the providing error
        vi.spyOn(deviceAction, "extractDependencies").mockReturnValue(
          extractDependenciesMock(),
        );
        buildContextMock.mockRejectedValueOnce(new UnknownDAError("Error"));
        signTypedDataLegacyMock.mockResolvedValueOnce(
          CommandResultFactory({
            data: {
              v: 0x1c,
              r: "0x8a540510e13b0f2b11a451275716d29e08caad07e89a1c84964782fb5e1ad788",
              s: "0x64a0de235b270fbe81e8e40688f4a9f9ad9d283d690552c9331d7773ceafa513",
            },
          }),
        );

        const expectedStates: Array<SignTypedDataDAState> = [
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.OPEN_APP,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.ConfirmOpenApp,
              step: SignTypedDataDAStateStep.OPEN_APP,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.GET_APP_CONFIG,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.GET_ADDRESS,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.BUILD_CONTEXT,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.SignTypedData,
              step: SignTypedDataDAStateStep.SIGN_TYPED_DATA_LEGACY,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.DETECT_BLIND_SIGNING,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            output: {
              v: 0x1c,
              r: "0x8a540510e13b0f2b11a451275716d29e08caad07e89a1c84964782fb5e1ad788",
              s: "0x64a0de235b270fbe81e8e40688f4a9f9ad9d283d690552c9331d7773ceafa513",
            },
            status: DeviceActionStatus.Completed,
          },
        ];

        testDeviceActionStates(deviceAction, expectedStates, apiMock, {
          onError: reject,
          onDone: resolve,
        });
      }));

    it("should not fallback to legacy signing if rejected by the user during streaming", () =>
      new Promise<void>((resolve, reject) => {
        setupOpenAppDAMock();
        setupAppConfig("1.15.0", false, false);
        getAddressMock.mockResolvedValueOnce(
          CommandResultFactory({
            data: { address: FROM },
          }),
        );

        const deviceAction = new SignTypedDataDeviceAction({
          input: {
            derivationPath: "44'/60'/0'/0/0",
            data: TEST_MESSAGE,
            contextModule: mockContextModule as unknown as ContextModule,
            parser: mockParser,
            transactionParser: mockTransactionParser,
            transactionMapper: mockTransactionMapper,
            skipOpenApp: false,
          },
        });

        // Mock the providing error
        vi.spyOn(deviceAction, "extractDependencies").mockReturnValue(
          extractDependenciesMock(),
        );
        buildContextMock.mockResolvedValueOnce(TEST_BUILT_CONTEXT);
        provideContextMock.mockResolvedValueOnce(
          CommandResultFactory({
            error: EthAppCommandErrorFactory({
              errorCode: "6985",
              message: "",
            }),
          }),
        );
        signTypedDataLegacyMock.mockResolvedValueOnce(
          CommandResultFactory({
            data: {
              v: 0x1c,
              r: "0x8a540510e13b0f2b11a451275716d29e08caad07e89a1c84964782fb5e1ad788",
              s: "0x64a0de235b270fbe81e8e40688f4a9f9ad9d283d690552c9331d7773ceafa513",
            },
          }),
        );

        const expectedStates: Array<SignTypedDataDAState> = [
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.OPEN_APP,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.ConfirmOpenApp,
              step: SignTypedDataDAStateStep.OPEN_APP,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.GET_APP_CONFIG,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.GET_ADDRESS,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.BUILD_CONTEXT,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.SignTypedData,
              step: SignTypedDataDAStateStep.PROVIDE_CONTEXT,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            error: EthAppCommandErrorFactory({
              errorCode: "6985",
              message: "",
            }),
            status: DeviceActionStatus.Error,
          },
        ];

        testDeviceActionStates(deviceAction, expectedStates, apiMock, {
          onError: reject,
          onDone: resolve,
        });
      }));

    it("should not fallback to legacy signing if rejected by the user during signing", () =>
      new Promise<void>((resolve, reject) => {
        setupOpenAppDAMock();
        setupAppConfig("1.15.0", false, false);
        getAddressMock.mockResolvedValueOnce(
          CommandResultFactory({
            data: { address: FROM },
          }),
        );

        const deviceAction = new SignTypedDataDeviceAction({
          input: {
            derivationPath: "44'/60'/0'/0/0",
            data: TEST_MESSAGE,
            contextModule: mockContextModule as unknown as ContextModule,
            parser: mockParser,
            transactionParser: mockTransactionParser,
            transactionMapper: mockTransactionMapper,
            skipOpenApp: false,
          },
        });

        // Mock user rejection during SignTypedData step
        vi.spyOn(deviceAction, "extractDependencies").mockReturnValue(
          extractDependenciesMock(),
        );
        buildContextMock.mockResolvedValueOnce(TEST_BUILT_CONTEXT);
        provideContextMock.mockResolvedValueOnce(
          CommandResultFactory({ data: undefined }),
        );
        signTypedDataMock.mockResolvedValueOnce(
          CommandResultFactory({
            error: EthAppCommandErrorFactory({
              errorCode: "6985",
              message: "User refused",
            }),
          }),
        );

        const expectedStates: Array<SignTypedDataDAState> = [
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.OPEN_APP,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.ConfirmOpenApp,
              step: SignTypedDataDAStateStep.OPEN_APP,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.GET_APP_CONFIG,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.GET_ADDRESS,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.BUILD_CONTEXT,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.SignTypedData,
              step: SignTypedDataDAStateStep.PROVIDE_CONTEXT,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.SignTypedData,
              step: SignTypedDataDAStateStep.SIGN_TYPED_DATA,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.DETECT_BLIND_SIGNING,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            error: EthAppCommandErrorFactory({
              errorCode: "6985",
              message: "User refused",
            }),
            status: DeviceActionStatus.Error,
          },
        ];

        testDeviceActionStates(deviceAction, expectedStates, apiMock, {
          onError: reject,
          onDone: resolve,
        });
      }));
  });

  describe("error cases", () => {
    it("Error if the open app fails", () =>
      new Promise<void>((resolve, reject) => {
        setupOpenAppDAMock(new UnknownDAError("Mocked error"));

        const expectedStates: Array<SignTypedDataDAState> = [
          {
            status: DeviceActionStatus.Pending,
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.OPEN_APP,
            },
          },
          {
            status: DeviceActionStatus.Pending,
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.ConfirmOpenApp,
              step: SignTypedDataDAStateStep.OPEN_APP,
            },
          },
          {
            status: DeviceActionStatus.Error,
            error: new UnknownDAError("Mocked error"),
          },
        ];

        const deviceAction = new SignTypedDataDeviceAction({
          input: {
            derivationPath: "44'/60'/0'/0/0",
            data: TEST_MESSAGE,
            contextModule: mockContextModule as unknown as ContextModule,
            parser: mockParser,
            transactionParser: mockTransactionParser,
            transactionMapper: mockTransactionMapper,
            skipOpenApp: false,
          },
        });

        testDeviceActionStates(deviceAction, expectedStates, apiMock, {
          onError: reject,
          onDone: resolve,
        });
      }));

    it("Error thrown while providing context should fallback to legacy signing", () =>
      new Promise<void>((resolve, reject) => {
        setupOpenAppDAMock();
        setupAppConfig("1.15.0", false, false);
        getAddressMock.mockResolvedValueOnce(
          CommandResultFactory({
            data: { address: FROM },
          }),
        );

        const deviceAction = new SignTypedDataDeviceAction({
          input: {
            derivationPath: "44'/60'/0'/0/0",
            data: TEST_MESSAGE,
            contextModule: mockContextModule as unknown as ContextModule,
            parser: mockParser,
            transactionParser: mockTransactionParser,
            transactionMapper: mockTransactionMapper,
            skipOpenApp: false,
          },
        });

        // Mock the providing error
        vi.spyOn(deviceAction, "extractDependencies").mockReturnValue(
          extractDependenciesMock(),
        );
        buildContextMock.mockResolvedValueOnce(TEST_BUILT_CONTEXT);
        provideContextMock.mockRejectedValueOnce(new UnknownDAError("Error"));
        signTypedDataLegacyMock.mockResolvedValueOnce(
          CommandResultFactory({
            data: {
              v: 0x1c,
              r: "0x8a540510e13b0f2b11a451275716d29e08caad07e89a1c84964782fb5e1ad788",
              s: "0x64a0de235b270fbe81e8e40688f4a9f9ad9d283d690552c9331d7773ceafa513",
            },
          }),
        );

        const expectedStates: Array<SignTypedDataDAState> = [
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.OPEN_APP,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.ConfirmOpenApp,
              step: SignTypedDataDAStateStep.OPEN_APP,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.GET_APP_CONFIG,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.GET_ADDRESS,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.BUILD_CONTEXT,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.SignTypedData,
              step: SignTypedDataDAStateStep.PROVIDE_CONTEXT,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.SignTypedData,
              step: SignTypedDataDAStateStep.SIGN_TYPED_DATA_LEGACY,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.DETECT_BLIND_SIGNING,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            output: {
              v: 0x1c,
              r: "0x8a540510e13b0f2b11a451275716d29e08caad07e89a1c84964782fb5e1ad788",
              s: "0x64a0de235b270fbe81e8e40688f4a9f9ad9d283d690552c9331d7773ceafa513",
            },
            status: DeviceActionStatus.Completed,
          },
        ];

        testDeviceActionStates(deviceAction, expectedStates, apiMock, {
          onError: reject,
          onDone: resolve,
        });
      }));

    it("Error thrown while providing context with a user refusal should not fallback", () =>
      new Promise<void>((resolve, reject) => {
        setupOpenAppDAMock();
        setupAppConfig("1.15.0", false, false);
        getAddressMock.mockResolvedValueOnce(
          CommandResultFactory({
            data: { address: FROM },
          }),
        );

        const deviceAction = new SignTypedDataDeviceAction({
          input: {
            derivationPath: "44'/60'/0'/0/0",
            data: TEST_MESSAGE,
            contextModule: mockContextModule as unknown as ContextModule,
            parser: mockParser,
            transactionParser: mockTransactionParser,
            transactionMapper: mockTransactionMapper,
            skipOpenApp: false,
          },
        });

        // Mock a refusal raised while providing the context
        const refusalError = EthAppCommandErrorFactory({
          errorCode: "6985",
          message: "Condition of use not satisfied",
        });
        vi.spyOn(deviceAction, "extractDependencies").mockReturnValue(
          extractDependenciesMock(),
        );
        buildContextMock.mockResolvedValueOnce(TEST_BUILT_CONTEXT);
        provideContextMock.mockRejectedValueOnce(refusalError);

        const expectedStates: Array<SignTypedDataDAState> = [
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.OPEN_APP,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.ConfirmOpenApp,
              step: SignTypedDataDAStateStep.OPEN_APP,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.GET_APP_CONFIG,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.GET_ADDRESS,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.BUILD_CONTEXT,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.SignTypedData,
              step: SignTypedDataDAStateStep.PROVIDE_CONTEXT,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            error: refusalError,
            status: DeviceActionStatus.Error,
          },
        ];

        testDeviceActionStates(deviceAction, expectedStates, apiMock, {
          onError: reject,
          onDone: resolve,
        });
      }));

    it("Error while signing should fallback to legacy signing", () =>
      new Promise<void>((resolve, reject) => {
        setupOpenAppDAMock();
        setupAppConfig("1.15.0", false, false);
        getAddressMock.mockResolvedValueOnce(
          CommandResultFactory({
            data: { address: FROM },
          }),
        );

        const deviceAction = new SignTypedDataDeviceAction({
          input: {
            derivationPath: "44'/60'/0'/0/0",
            data: TEST_MESSAGE,
            contextModule: mockContextModule as unknown as ContextModule,
            parser: mockParser,
            transactionParser: mockTransactionParser,
            transactionMapper: mockTransactionMapper,
            skipOpenApp: false,
          },
        });

        // Mock signing error that should fallback to legacy
        vi.spyOn(deviceAction, "extractDependencies").mockReturnValue(
          extractDependenciesMock(),
        );
        buildContextMock.mockResolvedValueOnce(TEST_BUILT_CONTEXT);
        provideContextMock.mockResolvedValueOnce(
          CommandResultFactory({ data: undefined }),
        );
        signTypedDataMock.mockResolvedValueOnce(
          CommandResultFactory({
            error: EthAppCommandErrorFactory({
              errorCode: "6a80",
              message: "Error while signing the typed data",
            }),
          }),
        );
        signTypedDataLegacyMock.mockResolvedValueOnce(
          CommandResultFactory({
            data: {
              v: 0x1c,
              r: "0x8a540510e13b0f2b11a451275716d29e08caad07e89a1c84964782fb5e1ad788",
              s: "0x64a0de235b270fbe81e8e40688f4a9f9ad9d283d690552c9331d7773ceafa513",
            },
          }),
        );

        const expectedStates: Array<SignTypedDataDAState> = [
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.OPEN_APP,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.ConfirmOpenApp,
              step: SignTypedDataDAStateStep.OPEN_APP,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.GET_APP_CONFIG,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.GET_ADDRESS,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.BUILD_CONTEXT,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.SignTypedData,
              step: SignTypedDataDAStateStep.PROVIDE_CONTEXT,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.SignTypedData,
              step: SignTypedDataDAStateStep.SIGN_TYPED_DATA,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.SignTypedData,
              step: SignTypedDataDAStateStep.SIGN_TYPED_DATA_LEGACY,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.DETECT_BLIND_SIGNING,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            output: {
              v: 0x1c,
              r: "0x8a540510e13b0f2b11a451275716d29e08caad07e89a1c84964782fb5e1ad788",
              s: "0x64a0de235b270fbe81e8e40688f4a9f9ad9d283d690552c9331d7773ceafa513",
            },
            status: DeviceActionStatus.Completed,
          },
        ];

        testDeviceActionStates(deviceAction, expectedStates, apiMock, {
          onError: reject,
          onDone: resolve,
        });
      }));

    it("Error thrown while signing should fallback to legacy signing", () =>
      new Promise<void>((resolve, reject) => {
        setupOpenAppDAMock();
        setupAppConfig("1.15.0", false, false);
        getAddressMock.mockResolvedValueOnce(
          CommandResultFactory({
            data: { address: FROM },
          }),
        );

        const deviceAction = new SignTypedDataDeviceAction({
          input: {
            derivationPath: "44'/60'/0'/0/0",
            data: TEST_MESSAGE,
            contextModule: mockContextModule as unknown as ContextModule,
            parser: mockParser,
            transactionParser: mockTransactionParser,
            transactionMapper: mockTransactionMapper,
            skipOpenApp: false,
          },
        });

        // Mock a signing error thrown instead of returned
        vi.spyOn(deviceAction, "extractDependencies").mockReturnValue(
          extractDependenciesMock(),
        );
        buildContextMock.mockResolvedValueOnce(TEST_BUILT_CONTEXT);
        provideContextMock.mockResolvedValueOnce(
          CommandResultFactory({ data: undefined }),
        );
        signTypedDataMock.mockRejectedValueOnce(new UnknownDAError("Error"));
        signTypedDataLegacyMock.mockResolvedValueOnce(
          CommandResultFactory({
            data: {
              v: 0x1c,
              r: "0x8a540510e13b0f2b11a451275716d29e08caad07e89a1c84964782fb5e1ad788",
              s: "0x64a0de235b270fbe81e8e40688f4a9f9ad9d283d690552c9331d7773ceafa513",
            },
          }),
        );

        const expectedStates: Array<SignTypedDataDAState> = [
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.OPEN_APP,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.ConfirmOpenApp,
              step: SignTypedDataDAStateStep.OPEN_APP,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.GET_APP_CONFIG,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.GET_ADDRESS,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.BUILD_CONTEXT,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.SignTypedData,
              step: SignTypedDataDAStateStep.PROVIDE_CONTEXT,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.SignTypedData,
              step: SignTypedDataDAStateStep.SIGN_TYPED_DATA,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.SignTypedData,
              step: SignTypedDataDAStateStep.SIGN_TYPED_DATA_LEGACY,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.DETECT_BLIND_SIGNING,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            output: {
              v: 0x1c,
              r: "0x8a540510e13b0f2b11a451275716d29e08caad07e89a1c84964782fb5e1ad788",
              s: "0x64a0de235b270fbe81e8e40688f4a9f9ad9d283d690552c9331d7773ceafa513",
            },
            status: DeviceActionStatus.Completed,
          },
        ];

        testDeviceActionStates(deviceAction, expectedStates, apiMock, {
          onError: reject,
          onDone: resolve,
        });
      }));

    it("Error if both signing and legacy signing fail", () =>
      new Promise<void>((resolve, reject) => {
        setupOpenAppDAMock();
        setupAppConfig("1.15.0", false, false);
        getAddressMock.mockResolvedValueOnce(
          CommandResultFactory({
            data: { address: FROM },
          }),
        );

        const deviceAction = new SignTypedDataDeviceAction({
          input: {
            derivationPath: "44'/60'/0'/0/0",
            data: TEST_MESSAGE,
            contextModule: mockContextModule as unknown as ContextModule,
            parser: mockParser,
            transactionParser: mockTransactionParser,
            transactionMapper: mockTransactionMapper,
            skipOpenApp: false,
          },
        });

        // Mock both signing methods to fail
        vi.spyOn(deviceAction, "extractDependencies").mockReturnValue(
          extractDependenciesMock(),
        );
        buildContextMock.mockResolvedValueOnce(TEST_BUILT_CONTEXT);
        provideContextMock.mockResolvedValueOnce(
          CommandResultFactory({ data: undefined }),
        );
        signTypedDataMock.mockResolvedValueOnce(
          CommandResultFactory({
            error: EthAppCommandErrorFactory({
              errorCode: "6a80",
              message: "Error while signing the typed data",
            }),
          }),
        );
        signTypedDataLegacyMock.mockResolvedValueOnce(
          CommandResultFactory({
            error: EthAppCommandErrorFactory({
              errorCode: "6a80",
              message: "Error while signing the typed data with legacy",
            }),
          }),
        );

        const expectedStates: Array<SignTypedDataDAState> = [
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.OPEN_APP,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.ConfirmOpenApp,
              step: SignTypedDataDAStateStep.OPEN_APP,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.GET_APP_CONFIG,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.GET_ADDRESS,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.BUILD_CONTEXT,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.SignTypedData,
              step: SignTypedDataDAStateStep.PROVIDE_CONTEXT,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.SignTypedData,
              step: SignTypedDataDAStateStep.SIGN_TYPED_DATA,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.SignTypedData,
              step: SignTypedDataDAStateStep.SIGN_TYPED_DATA_LEGACY,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.DETECT_BLIND_SIGNING,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            error: EthAppCommandErrorFactory({
              errorCode: "6a80",
              message: "Error while signing the typed data with legacy",
            }),
            status: DeviceActionStatus.Error,
          },
        ];

        testDeviceActionStates(deviceAction, expectedStates, apiMock, {
          onError: reject,
          onDone: resolve,
        });
      }));
  });

  describe("Blind signing detection input", () => {
    function runDeviceAction(domain: Record<string, unknown>) {
      return new Promise<void>((resolve, reject) => {
        setupOpenAppDAMock();
        setupAppConfig("1.15.0", false, false);
        getAddressMock.mockResolvedValueOnce(
          CommandResultFactory({
            data: { address: FROM },
          }),
        );

        const deviceAction = new SignTypedDataDeviceAction({
          input: {
            derivationPath: "44'/60'/0'/0/0",
            data: { ...TEST_MESSAGE, domain } as typeof TEST_MESSAGE,
            contextModule: mockContextModule as unknown as ContextModule,
            parser: mockParser,
            transactionParser: mockTransactionParser,
            transactionMapper: mockTransactionMapper,
            skipOpenApp: false,
          },
        });

        vi.spyOn(deviceAction, "extractDependencies").mockReturnValue(
          extractDependenciesMock(),
        );
        buildContextMock.mockResolvedValueOnce(TEST_BUILT_CONTEXT);
        provideContextMock.mockResolvedValueOnce(
          CommandResultFactory({ data: undefined }),
        );
        signTypedDataMock.mockResolvedValueOnce(
          CommandResultFactory({
            data: {
              v: 0x1c,
              r: "0x8a540510e13b0f2b11a451275716d29e08caad07e89a1c84964782fb5e1ad788",
              s: "0x64a0de235b270fbe81e8e40688f4a9f9ad9d283d690552c9331d7773ceafa513",
            },
          }),
        );

        const { observable } = deviceAction._execute(apiMock);
        observable.subscribe({
          error: reject,
          complete: () => resolve(),
        });
      });
    }

    it("should normalize a hex-string domain.chainId to a number before reporting", async () => {
      await runDeviceAction({
        chainId: "0x1",
        verifyingContract: "0xabc",
      });

      expect(detectBlindSigningMock).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            input: expect.objectContaining({
              type: "typedData",
              chainId: 1,
              targetAddress: "0xabc",
            }),
          }),
        }),
      );
    });

    it("should pass null when domain.chainId is missing", async () => {
      await runDeviceAction({ verifyingContract: "0xabc" });

      expect(detectBlindSigningMock).toHaveBeenCalledWith(
        expect.objectContaining({
          input: expect.objectContaining({
            input: expect.objectContaining({
              chainId: null,
            }),
          }),
        }),
      );
    });
  });

  describe("EIP-712 V2", () => {
    const readyWithApp = (version: string) => ({
      sessionStateType: DeviceSessionStateType.ReadyWithoutSecureChannel,
      deviceStatus: DeviceStatus.CONNECTED,
      installedApps: [],
      currentApp: { name: "Ethereum", version },
      deviceModelId: DeviceModelId.FLEX,
      isSecureConnectionAllowed: false,
    });

    const v2DeviceAction = () => {
      const deviceAction = new SignTypedDataDeviceAction({
        input: {
          derivationPath: "44'/60'/0'/0/0",
          data: TEST_MESSAGE,
          contextModule: mockContextModule as unknown as ContextModule,
          parser: mockParser,
          transactionParser: mockTransactionParser,
          transactionMapper: mockTransactionMapper,
          skipOpenApp: true,
        },
      });
      vi.spyOn(deviceAction, "extractDependencies").mockReturnValue(
        extractDependenciesMock(),
      );
      return deviceAction;
    };

    // V2 builds its own description of the message, which does not need the
    // signer address the V1 context is built from.
    it.each(["1.24.0", "1.24.0-rc1"])(
      "should sign through V2 without building the V1 context on app %s",
      (version) =>
        new Promise<void>((resolve, reject) => {
          apiMock.getDeviceSessionState.mockReturnValue(
            readyWithApp(version) as never,
          );
          setupAppConfig(version, true, true);
          signTypedDataV2Mock.mockResolvedValueOnce(
            CommandResultFactory({
              data: {
                signature: {
                  v: 0x1c,
                  r: "0x8a540510e13b0f2b11a451275716d29e08caad07e89a1c84964782fb5e1ad788",
                  s: "0x64a0de235b270fbe81e8e40688f4a9f9ad9d283d690552c9331d7773ceafa513",
                },
                contextErrorCount: 0,
              },
            }),
          );

          const expectedStates: Array<SignTypedDataDAState> = [
            {
              intermediateValue: {
                requiredUserInteraction: UserInteractionRequired.None,
                step: SignTypedDataDAStateStep.GET_APP_CONFIG,
              },
              status: DeviceActionStatus.Pending,
            },
            {
              intermediateValue: {
                requiredUserInteraction: UserInteractionRequired.None,
                step: SignTypedDataDAStateStep.BUILD_CONTEXT,
              },
              status: DeviceActionStatus.Pending,
            },
            {
              intermediateValue: {
                requiredUserInteraction: UserInteractionRequired.SignTypedData,
                step: SignTypedDataDAStateStep.SIGN_TYPED_DATA_V2,
              },
              status: DeviceActionStatus.Pending,
            },
            {
              intermediateValue: {
                requiredUserInteraction: UserInteractionRequired.None,
                step: SignTypedDataDAStateStep.DETECT_BLIND_SIGNING,
              },
              status: DeviceActionStatus.Pending,
            },
            {
              output: {
                v: 0x1c,
                r: "0x8a540510e13b0f2b11a451275716d29e08caad07e89a1c84964782fb5e1ad788",
                s: "0x64a0de235b270fbe81e8e40688f4a9f9ad9d283d690552c9331d7773ceafa513",
              },
              status: DeviceActionStatus.Completed,
            },
          ];

          testDeviceActionStates(v2DeviceAction(), expectedStates, apiMock, {
            onError: reject,
            onDone: () => {
              expect(signTypedDataV2Mock).toHaveBeenCalledWith(
                expect.objectContaining({
                  input: expect.objectContaining({
                    derivationPath: "44'/60'/0'/0/0",
                    data: TEST_MESSAGE,
                    parser: mockParser,
                    contexts: [],
                  }),
                }),
              );
              expect(buildTypedDataV2ContextMock).toHaveBeenCalledWith(
                expect.objectContaining({
                  input: expect.objectContaining({
                    data: TEST_MESSAGE,
                    parser: mockParser,
                  }),
                }),
              );
              expect(detectBlindSigningMock).toHaveBeenCalledWith(
                expect.objectContaining({
                  input: expect.objectContaining({
                    input: expect.objectContaining({
                      hasContext: false,
                      clearSigningType: null,
                    }),
                  }),
                }),
              );
              expect(getAddressMock).not.toHaveBeenCalled();
              expect(buildContextMock).not.toHaveBeenCalled();
              expect(provideContextMock).not.toHaveBeenCalled();
              resolve();
            },
          });
        }),
    );

    it("should clear sign through V2 with the description of the message", () =>
      new Promise<void>((resolve, reject) => {
        apiMock.getDeviceSessionState.mockReturnValue(
          readyWithApp("1.24.0") as never,
        );
        setupAppConfig("1.24.0", true, true);
        const contexts = [
          {
            context: {
              type: ClearSignContextType.ETHEREUM_EIP712_MESSAGE_INFO,
              payload: "0x01",
            },
            subcontextCallbacks: [],
          },
        ];
        buildTypedDataV2ContextMock.mockResolvedValueOnce(contexts);
        signTypedDataV2Mock.mockResolvedValueOnce(
          CommandResultFactory({
            data: {
              signature: {
                v: 0x1c,
                r: "0x8a540510e13b0f2b11a451275716d29e08caad07e89a1c84964782fb5e1ad788",
                s: "0x64a0de235b270fbe81e8e40688f4a9f9ad9d283d690552c9331d7773ceafa513",
              },
              // a token the description needed could not be loaded
              contextErrorCount: 1,
            },
          }),
        );

        testDeviceActionStates(
          v2DeviceAction(),
          [
            {
              intermediateValue: {
                requiredUserInteraction: UserInteractionRequired.None,
                step: SignTypedDataDAStateStep.GET_APP_CONFIG,
              },
              status: DeviceActionStatus.Pending,
            },
            {
              intermediateValue: {
                requiredUserInteraction: UserInteractionRequired.None,
                step: SignTypedDataDAStateStep.BUILD_CONTEXT,
              },
              status: DeviceActionStatus.Pending,
            },
            {
              intermediateValue: {
                requiredUserInteraction: UserInteractionRequired.SignTypedData,
                step: SignTypedDataDAStateStep.SIGN_TYPED_DATA_V2,
              },
              status: DeviceActionStatus.Pending,
            },
            {
              intermediateValue: {
                requiredUserInteraction: UserInteractionRequired.None,
                step: SignTypedDataDAStateStep.DETECT_BLIND_SIGNING,
              },
              status: DeviceActionStatus.Pending,
            },
            {
              output: {
                v: 0x1c,
                r: "0x8a540510e13b0f2b11a451275716d29e08caad07e89a1c84964782fb5e1ad788",
                s: "0x64a0de235b270fbe81e8e40688f4a9f9ad9d283d690552c9331d7773ceafa513",
              },
              status: DeviceActionStatus.Completed,
            },
          ],
          apiMock,
          {
            onError: reject,
            onDone: () => {
              expect(signTypedDataV2Mock).toHaveBeenCalledWith(
                expect.objectContaining({
                  input: expect.objectContaining({ contexts }),
                }),
              );
              expect(detectBlindSigningMock).toHaveBeenCalledWith(
                expect.objectContaining({
                  input: expect.objectContaining({
                    input: expect.objectContaining({
                      hasContext: true,
                      clearSigningType: ClearSigningType.EIP7730,
                      partialContextErrors: 1,
                    }),
                  }),
                }),
              );
              resolve();
            },
          },
        );
      }));

    it("should sign through V1 on an app older than 1.24.0", () =>
      new Promise<void>((resolve, reject) => {
        apiMock.getDeviceSessionState.mockReturnValue(
          readyWithApp("1.23.0") as never,
        );
        setupAppConfig("1.23.0", true, true);
        getAddressMock.mockResolvedValueOnce(
          CommandResultFactory({ data: { address: FROM } }),
        );
        buildContextMock.mockResolvedValueOnce(TEST_BUILT_CONTEXT);
        provideContextMock.mockResolvedValueOnce(
          CommandResultFactory({ data: undefined }),
        );
        signTypedDataMock.mockResolvedValueOnce(
          CommandResultFactory({
            data: {
              v: 0x1c,
              r: "0x8a540510e13b0f2b11a451275716d29e08caad07e89a1c84964782fb5e1ad788",
              s: "0x64a0de235b270fbe81e8e40688f4a9f9ad9d283d690552c9331d7773ceafa513",
            },
          }),
        );

        const expectedStates: Array<SignTypedDataDAState> = [
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.GET_APP_CONFIG,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.GET_ADDRESS,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.BUILD_CONTEXT,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.SignTypedData,
              step: SignTypedDataDAStateStep.PROVIDE_CONTEXT,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.SignTypedData,
              step: SignTypedDataDAStateStep.SIGN_TYPED_DATA,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.DETECT_BLIND_SIGNING,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            output: {
              v: 0x1c,
              r: "0x8a540510e13b0f2b11a451275716d29e08caad07e89a1c84964782fb5e1ad788",
              s: "0x64a0de235b270fbe81e8e40688f4a9f9ad9d283d690552c9331d7773ceafa513",
            },
            status: DeviceActionStatus.Completed,
          },
        ];

        testDeviceActionStates(v2DeviceAction(), expectedStates, apiMock, {
          onError: reject,
          onDone: () => {
            expect(signTypedDataV2Mock).not.toHaveBeenCalled();
            resolve();
          },
        });
      }));

    it("should surface a V2 failure without retrying through V1", () =>
      new Promise<void>((resolve, reject) => {
        apiMock.getDeviceSessionState.mockReturnValue(
          readyWithApp("1.24.0") as never,
        );
        setupAppConfig("1.24.0", true, true);
        signTypedDataV2Mock.mockResolvedValueOnce(
          CommandResultFactory({
            error: EthAppCommandErrorFactory({
              errorCode: "6a80",
              message: "Invalid data",
            }),
          }),
        );

        const expectedStates: Array<SignTypedDataDAState> = [
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.GET_APP_CONFIG,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.BUILD_CONTEXT,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.SignTypedData,
              step: SignTypedDataDAStateStep.SIGN_TYPED_DATA_V2,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            intermediateValue: {
              requiredUserInteraction: UserInteractionRequired.None,
              step: SignTypedDataDAStateStep.DETECT_BLIND_SIGNING,
            },
            status: DeviceActionStatus.Pending,
          },
          {
            error: EthAppCommandErrorFactory({
              errorCode: "6a80",
              message: "Invalid data",
            }),
            status: DeviceActionStatus.Error,
          },
        ];

        testDeviceActionStates(v2DeviceAction(), expectedStates, apiMock, {
          onError: reject,
          onDone: () => {
            expect(signTypedDataLegacyMock).not.toHaveBeenCalled();
            resolve();
          },
        });
      }));
  });
});
