import {
  type ClearSignContext,
  ClearSignContextType,
  type PkiCertificate,
} from "@ledgerhq/context-module";
import {
  CommandResultFactory,
  DeviceModelId,
  DeviceSessionStateType,
  DeviceStatus,
  hexaStringToBuffer,
} from "@ledgerhq/device-management-kit";
import { Transaction } from "ethers";

import type { GetConfigCommandResponse } from "@api/app-binder/GetConfigCommandTypes";
import { ClearSigningType } from "@api/model/ClearSigningType";
import { makeDeviceActionInternalApiMock } from "@internal/app-binder/device-action/__test-utils__/makeInternalApi";

import {
  BASE_CONTEXT_TYPES_FILTER,
  BuildBaseContexts,
  type BuildBaseContextsArgs,
} from "./BuildBaseContexts";

describe("BuildBaseContexts", () => {
  const contextModuleMock = {
    getFieldContext: vi.fn(),
    getContexts: vi.fn(),
    getTypedDataFilters: vi.fn(),
    report: vi.fn(),
  };
  const defaultOptions = {};
  const defaultTransaction: Uint8Array = hexaStringToBuffer(
    Transaction.from({
      chainId: 1n,
      nonce: 0,
      data: "0x",
    }).unsignedSerialized,
  )!;
  const defaultCertificate: PkiCertificate = {
    keyUsageNumber: 1,
    payload: new Uint8Array([0x01, 0x02, 0x03]),
  };

  let defaultArgs: BuildBaseContextsArgs;
  const apiMock = makeDeviceActionInternalApiMock();

  function createAppConfig(
    web3ChecksEnabled: boolean,
  ): GetConfigCommandResponse {
    return {
      blindSigningEnabled: false,
      web3ChecksEnabled,
      web3ChecksOptIn: false,
      version: "1.13.0",
    };
  }

  beforeEach(() => {
    vi.resetAllMocks();
    apiMock.sendCommand.mockResolvedValue(
      CommandResultFactory({ data: { challenge: "challenge" } }),
    );

    defaultArgs = {
      contextModule: contextModuleMock,
      subset: { chainId: 1, to: undefined, data: "0x", selector: "0x" },
      transaction: defaultTransaction,
      options: defaultOptions,
      appConfig: createAppConfig(false),
    };
  });

  it("should build the transaction context without clear sign contexts", async () => {
    // GIVEN
    const clearSignContexts: ClearSignContext[] = [];
    const clearSignContextsOptional: ClearSignContext[] = [];
    contextModuleMock.getContexts.mockResolvedValueOnce(clearSignContexts);
    apiMock.getDeviceSessionState.mockReturnValueOnce({
      sessionStateType: DeviceSessionStateType.ReadyWithoutSecureChannel,
      deviceStatus: DeviceStatus.CONNECTED,
      installedApps: [],
      currentApp: { name: "Ethereum", version: "1.12.0" },
      deviceModelId: DeviceModelId.FLEX,
      isSecureConnectionAllowed: false,
    });

    // WHEN
    const result = await new BuildBaseContexts(apiMock, {
      ...defaultArgs,
      appConfig: createAppConfig(true),
    }).run();

    // THEN
    expect(result).toEqual({
      clearSignContexts,
      clearSignContextsOptional,
      clearSigningType: ClearSigningType.BASIC,
      contextErrorCount: 0,
    });
  });

  it("should build the transaction context with transaction check and generic-parser clear sign contexts", async () => {
    // GIVEN
    const clearSignContexts: ClearSignContext[] = [
      {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_INFO,
        payload: "payload-1",
        certificate: defaultCertificate,
      },
      {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "payload-2",
      },
      {
        type: ClearSignContextType.ETHEREUM_ENUM,
        payload: "payload-3",
        id: 1,
        value: 2,
        certificate: defaultCertificate,
      },
      {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "payload-4",
      },
    ];
    const expectedTxCheck = {
      type: ClearSignContextType.ETHEREUM_TRANSACTION_CHECK,
      payload: "transactionCheck",
    };
    contextModuleMock.getContexts.mockResolvedValueOnce([
      ...clearSignContexts,
      expectedTxCheck,
    ]);
    apiMock.getDeviceSessionState.mockReturnValueOnce({
      sessionStateType: DeviceSessionStateType.ReadyWithoutSecureChannel,
      deviceStatus: DeviceStatus.CONNECTED,
      installedApps: [],
      currentApp: { name: "Ethereum", version: "1.15.0" },
      deviceModelId: DeviceModelId.FLEX,
      isSecureConnectionAllowed: false,
    });

    // WHEN
    const result = await new BuildBaseContexts(apiMock, {
      ...defaultArgs,
      appConfig: createAppConfig(true),
    }).run();

    // THEN
    expect(result).toEqual({
      clearSignContexts: [
        expectedTxCheck,
        clearSignContexts[0],
        clearSignContexts[1],
        clearSignContexts[3],
      ],
      clearSignContextsOptional: [clearSignContexts[2]],
      clearSigningType: ClearSigningType.EIP7730,
      contextErrorCount: 0,
    });
  });

  it("should build the transaction context with transaction check and generic-parser clear sign contexts in the correct order", async () => {
    // GIVEN
    const clearSignContexts: ClearSignContext[] = [
      {
        type: ClearSignContextType.ETHEREUM_ENUM,
        payload: "payload-3",
        id: 1,
        value: 2,
        certificate: defaultCertificate,
      },
      {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "payload-4",
      },
      {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "payload-2",
      },
      {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_INFO,
        payload: "payload-1",
        certificate: defaultCertificate,
      },
    ];
    const expectedTxCheck = {
      type: ClearSignContextType.ETHEREUM_TRANSACTION_CHECK,
      payload: "transactionCheck",
    };
    contextModuleMock.getContexts.mockResolvedValueOnce([
      ...clearSignContexts,
      expectedTxCheck,
    ]);
    apiMock.getDeviceSessionState.mockReturnValueOnce({
      sessionStateType: DeviceSessionStateType.ReadyWithoutSecureChannel,
      deviceStatus: DeviceStatus.CONNECTED,
      installedApps: [],
      currentApp: { name: "Ethereum", version: "1.15.0" },
      deviceModelId: DeviceModelId.FLEX,
      isSecureConnectionAllowed: false,
    });

    // WHEN
    const result = await new BuildBaseContexts(apiMock, {
      ...defaultArgs,
      appConfig: createAppConfig(true),
    }).run();

    // THEN
    expect(result).toEqual({
      clearSignContexts: [
        expectedTxCheck, // transaction check
        clearSignContexts[3], // transaction info
        clearSignContexts[1], // transaction field description
        clearSignContexts[2], // transaction field description
      ],
      clearSignContextsOptional: [clearSignContexts[0]], // enum
      clearSigningType: ClearSigningType.EIP7730,
      contextErrorCount: 0,
    });
  });

  it("should build the transaction context with clear sign contexts", async () => {
    // GIVEN
    const clearSignContexts: ClearSignContext[] = [
      {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_CHECK,
        payload: "transactionCheck",
      },
      {
        type: ClearSignContextType.ETHEREUM_TOKEN,
        payload: "payload-1",
      },
      {
        type: ClearSignContextType.ETHEREUM_NFT,
        payload: "payload-2",
      },
    ];
    contextModuleMock.getContexts.mockResolvedValueOnce(clearSignContexts);
    apiMock.getDeviceSessionState.mockReturnValueOnce({
      sessionStateType: DeviceSessionStateType.ReadyWithoutSecureChannel,
      deviceStatus: DeviceStatus.CONNECTED,
      installedApps: [],
      currentApp: { name: "Ethereum", version: "1.12.0" },
      deviceModelId: DeviceModelId.FLEX,
      isSecureConnectionAllowed: false,
    });

    // WHEN
    const result = await new BuildBaseContexts(apiMock, defaultArgs).run();

    // THEN
    expect(result).toEqual({
      clearSignContexts,
      clearSignContextsOptional: [],
      clearSigningType: ClearSigningType.BASIC,
      contextErrorCount: 0,
    });
  });

  it("should build the transaction context with generic-parser context", async () => {
    // GIVEN
    const clearSignContexts: ClearSignContext[] = [
      {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_INFO,
        payload: "payload-1",
        certificate: defaultCertificate,
      },
      {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "payload-2",
      },
      {
        type: ClearSignContextType.ETHEREUM_ENUM,
        payload: "payload-3",
        id: 1,
        value: 2,
        certificate: defaultCertificate,
      },
      {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "payload-4",
      },
    ];
    contextModuleMock.getContexts.mockResolvedValueOnce(clearSignContexts);
    apiMock.getDeviceSessionState.mockReturnValueOnce({
      sessionStateType: DeviceSessionStateType.ReadyWithoutSecureChannel,
      deviceStatus: DeviceStatus.CONNECTED,
      installedApps: [],
      currentApp: { name: "Ethereum", version: "1.15.0" },
      deviceModelId: DeviceModelId.FLEX,
      isSecureConnectionAllowed: false,
    });

    // WHEN
    const result = await new BuildBaseContexts(apiMock, defaultArgs).run();

    // THEN
    expect(result).toEqual({
      clearSignContexts: [
        clearSignContexts[0],
        clearSignContexts[1],
        clearSignContexts[3],
      ],
      clearSignContextsOptional: [clearSignContexts[2]],
      clearSigningType: ClearSigningType.EIP7730,
      contextErrorCount: 0,
    });
  });

  it("should build the transaction context with proxy delegate call context", async () => {
    // GIVEN
    const clearSignContexts: ClearSignContext[] = [
      {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_INFO,
        payload: "payload-1",
        certificate: defaultCertificate,
      },
      {
        type: ClearSignContextType.ETHEREUM_PROXY_INFO,
        payload: "payload-2",
      },
    ];
    const clearSignContextsOptional: ClearSignContext[] = [];
    contextModuleMock.getContexts.mockResolvedValueOnce(clearSignContexts);
    apiMock.getDeviceSessionState.mockReturnValueOnce({
      sessionStateType: DeviceSessionStateType.ReadyWithoutSecureChannel,
      deviceStatus: DeviceStatus.CONNECTED,
      installedApps: [],
      currentApp: { name: "Ethereum", version: "1.22.0" },
      deviceModelId: DeviceModelId.FLEX,
      isSecureConnectionAllowed: false,
    });

    // WHEN
    const result = await new BuildBaseContexts(apiMock, defaultArgs).run();

    // THEN
    expect(result).toEqual({
      clearSignContexts: [clearSignContexts[1], clearSignContexts[0]],
      clearSignContextsOptional,
      clearSigningType: ClearSigningType.EIP7730,
      contextErrorCount: 0,
    });
  });

  it("should call the context module with the correct parameters if transaction check is enabled", async () => {
    // GIVEN
    const clearSignContexts: ClearSignContext[] = [];
    contextModuleMock.getContexts.mockResolvedValueOnce(clearSignContexts);
    apiMock.getDeviceSessionState.mockReturnValueOnce({
      sessionStateType: DeviceSessionStateType.ReadyWithoutSecureChannel,
      deviceStatus: DeviceStatus.CONNECTED,
      installedApps: [],
      currentApp: { name: "Ethereum", version: "1.12.0" },
      deviceModelId: DeviceModelId.FLEX,
      isSecureConnectionAllowed: false,
    });

    // WHEN
    await new BuildBaseContexts(apiMock, {
      ...defaultArgs,
      appConfig: createAppConfig(true),
    }).run();

    // THEN
    expect(contextModuleMock.getContexts).toHaveBeenCalledWith(
      {
        deviceModelId: DeviceModelId.FLEX,
        challenge: "challenge",
        transaction: defaultTransaction,
        ...defaultArgs.subset,
      },
      BASE_CONTEXT_TYPES_FILTER,
    );
  });

  it("should call the context module with the correct parameters if transaction check is disabled", async () => {
    // GIVEN
    const clearSignContexts: ClearSignContext[] = [];
    contextModuleMock.getContexts.mockResolvedValueOnce(clearSignContexts);
    apiMock.getDeviceSessionState.mockReturnValueOnce({
      sessionStateType: DeviceSessionStateType.ReadyWithoutSecureChannel,
      deviceStatus: DeviceStatus.CONNECTED,
      installedApps: [],
      currentApp: { name: "Ethereum", version: "1.12.0" },
      deviceModelId: DeviceModelId.FLEX,
      isSecureConnectionAllowed: false,
    });

    // WHEN
    await new BuildBaseContexts(apiMock, {
      ...defaultArgs,
      appConfig: createAppConfig(false),
    }).run();

    // THEN
    expect(contextModuleMock.getContexts).toHaveBeenCalledWith(
      {
        deviceModelId: DeviceModelId.FLEX,
        challenge: "challenge",
        ...defaultArgs.subset,
      },
      BASE_CONTEXT_TYPES_FILTER,
    );
  });

  it("should call the context module without challenge for Nano S", async () => {
    // GIVEN
    const clearSignContexts: ClearSignContext[] = [];
    contextModuleMock.getContexts.mockResolvedValueOnce(clearSignContexts);
    apiMock.getDeviceSessionState.mockReturnValueOnce({
      sessionStateType: DeviceSessionStateType.ReadyWithoutSecureChannel,
      deviceStatus: DeviceStatus.CONNECTED,
      installedApps: [],
      currentApp: { name: "Ethereum", version: "1.12.0" },
      deviceModelId: DeviceModelId.NANO_S,
      isSecureConnectionAllowed: false,
    });

    // WHEN
    await new BuildBaseContexts(apiMock, defaultArgs).run();

    // THEN
    expect(contextModuleMock.getContexts).toHaveBeenCalledWith(
      {
        deviceModelId: DeviceModelId.NANO_S,
        challenge: undefined,
        ...defaultArgs.subset,
      },
      BASE_CONTEXT_TYPES_FILTER,
    );
  });

  it("should exclude error contexts from the result", async () => {
    // GIVEN
    const clearSignContexts: ClearSignContext[] = [
      {
        type: ClearSignContextType.ERROR,
        error: new Error("error"),
      },
      {
        type: ClearSignContextType.ETHEREUM_TOKEN,
        payload: "payload-1",
      },
      {
        type: ClearSignContextType.ERROR,
        error: new Error("error"),
      },
      {
        type: ClearSignContextType.ETHEREUM_NFT,
        payload: "payload-2",
      },
    ];
    contextModuleMock.getContexts.mockResolvedValueOnce(clearSignContexts);
    apiMock.getDeviceSessionState.mockReturnValueOnce({
      sessionStateType: DeviceSessionStateType.ReadyWithoutSecureChannel,
      deviceStatus: DeviceStatus.CONNECTED,
      installedApps: [],
      currentApp: { name: "Ethereum", version: "1.12.0" },
      deviceModelId: DeviceModelId.FLEX,
      isSecureConnectionAllowed: false,
    });

    // WHEN
    const result = await new BuildBaseContexts(apiMock, defaultArgs).run();

    // THEN
    expect(result).toEqual({
      clearSignContexts: [clearSignContexts[1], clearSignContexts[3]],
      clearSignContextsOptional: [],
      clearSigningType: ClearSigningType.BASIC,
      contextErrorCount: 2,
    });
  });

  it("should exclude generic-parser contexts from the result on old apps", async () => {
    // GIVEN
    const clearSignContexts: ClearSignContext[] = [
      {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_INFO,
        payload: "transaction_info",
        certificate: defaultCertificate,
      },
      {
        type: ClearSignContextType.ETHEREUM_TOKEN,
        payload: "payload-1",
      },
      {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "transaction_field",
      },
      {
        type: ClearSignContextType.ETHEREUM_NFT,
        payload: "payload-2",
      },
      {
        type: ClearSignContextType.ETHEREUM_ENUM,
        payload: "enum",
        id: 1,
        value: 2,
        certificate: defaultCertificate,
      },
    ];
    contextModuleMock.getContexts.mockResolvedValueOnce(clearSignContexts);
    apiMock.getDeviceSessionState.mockReturnValueOnce({
      sessionStateType: DeviceSessionStateType.ReadyWithoutSecureChannel,
      deviceStatus: DeviceStatus.CONNECTED,
      installedApps: [],
      currentApp: { name: "Ethereum", version: "1.12.0" },
      deviceModelId: DeviceModelId.FLEX,
      isSecureConnectionAllowed: false,
    });

    // WHEN
    const result = await new BuildBaseContexts(apiMock, defaultArgs).run();

    // THEN
    expect(result).toEqual({
      clearSignContexts: [clearSignContexts[1], clearSignContexts[3]],
      clearSignContextsOptional: [],
      clearSigningType: ClearSigningType.BASIC,
      contextErrorCount: 0,
    });
  });

  it("should exclude generic-parser contexts from the result if no transaction_info was found", async () => {
    // GIVEN
    const clearSignContexts: ClearSignContext[] = [
      {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "transaction_field",
      },
      {
        type: ClearSignContextType.ETHEREUM_TOKEN,
        payload: "payload-1",
      },
      {
        type: ClearSignContextType.ETHEREUM_ENUM,
        payload: "enum",
        id: 1,
        value: 2,
      },
      {
        type: ClearSignContextType.ETHEREUM_NFT,
        payload: "payload-2",
      },
    ];
    contextModuleMock.getContexts.mockResolvedValueOnce(clearSignContexts);
    apiMock.getDeviceSessionState.mockReturnValueOnce({
      sessionStateType: DeviceSessionStateType.ReadyWithoutSecureChannel,
      deviceStatus: DeviceStatus.CONNECTED,
      installedApps: [],
      currentApp: { name: "Ethereum", version: "1.14.0" },
      deviceModelId: DeviceModelId.FLEX,
      isSecureConnectionAllowed: false,
    });

    // WHEN
    const result = await new BuildBaseContexts(apiMock, defaultArgs).run();

    // THEN
    expect(result).toEqual({
      clearSignContexts: [clearSignContexts[1], clearSignContexts[3]],
      clearSignContextsOptional: [],
      clearSigningType: ClearSigningType.BASIC,
      contextErrorCount: 0,
    });
  });

  it("should exclude legacy contexts from the result for generic-parser transactions", async () => {
    // GIVEN
    const clearSignContexts: ClearSignContext[] = [
      {
        type: ClearSignContextType.ETHEREUM_TOKEN,
        payload: "payload-1",
      },
      {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_INFO,
        payload: "payload-2",
        certificate: defaultCertificate,
      },
      {
        type: ClearSignContextType.ETHEREUM_EXTERNAL_PLUGIN,
        payload: "payload-3",
      },
      {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "payload-4",
      },
      {
        type: ClearSignContextType.ETHEREUM_ENUM,
        payload: "payload-5",
        id: 1,
        value: 2,
        certificate: defaultCertificate,
      },
    ];
    contextModuleMock.getContexts.mockResolvedValueOnce(clearSignContexts);
    apiMock.getDeviceSessionState.mockReturnValueOnce({
      sessionStateType: DeviceSessionStateType.ReadyWithoutSecureChannel,
      deviceStatus: DeviceStatus.CONNECTED,
      installedApps: [],
      currentApp: { name: "Ethereum", version: "1.15.0" },
      deviceModelId: DeviceModelId.FLEX,
      isSecureConnectionAllowed: false,
    });

    // WHEN
    const result = await new BuildBaseContexts(apiMock, defaultArgs).run();

    // THEN
    expect(result).toEqual({
      clearSignContexts: [clearSignContexts[1], clearSignContexts[3]],
      clearSignContextsOptional: [clearSignContexts[4]],
      clearSigningType: ClearSigningType.EIP7730,
      contextErrorCount: 0,
    });
  });

  it("should exclude generic-parser contexts with a nano s device", async () => {
    // GIVEN
    const clearSignContexts: ClearSignContext[] = [
      {
        type: ClearSignContextType.ETHEREUM_TOKEN,
        payload: "payload-1",
      },
      {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_INFO,
        payload: "payload-2",
        certificate: defaultCertificate,
      },
      {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "payload-3",
      },
      {
        type: ClearSignContextType.ETHEREUM_ENUM,
        payload: "payload-4",
        id: 1,
        value: 2,
        certificate: defaultCertificate,
      },
    ];
    contextModuleMock.getContexts.mockResolvedValueOnce(clearSignContexts);
    apiMock.getDeviceSessionState.mockReturnValueOnce({
      sessionStateType: DeviceSessionStateType.ReadyWithoutSecureChannel,
      deviceStatus: DeviceStatus.CONNECTED,
      installedApps: [],
      currentApp: { name: "Ethereum", version: "1.14.0" },
      deviceModelId: DeviceModelId.NANO_S,
      isSecureConnectionAllowed: false,
    });

    // WHEN
    const result = await new BuildBaseContexts(apiMock, defaultArgs).run();

    // THEN
    expect(result).toEqual({
      clearSignContexts: [clearSignContexts[0]],
      clearSignContextsOptional: [],
      clearSigningType: ClearSigningType.BASIC,
      contextErrorCount: 0,
    });
  });

  it("should exclude generic-parser contexts with an old app version", async () => {
    // GIVEN
    const clearSignContexts: ClearSignContext[] = [
      {
        type: ClearSignContextType.ETHEREUM_TOKEN,
        payload: "payload-1",
      },
      {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_INFO,
        payload: "payload-2",
        certificate: defaultCertificate,
      },
      {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "payload-3",
      },
      {
        type: ClearSignContextType.ETHEREUM_ENUM,
        payload: "payload-4",
        id: 1,
        value: 2,
        certificate: defaultCertificate,
      },
    ];
    contextModuleMock.getContexts.mockResolvedValueOnce(clearSignContexts);
    apiMock.getDeviceSessionState.mockReturnValueOnce({
      sessionStateType: DeviceSessionStateType.ReadyWithoutSecureChannel,
      deviceStatus: DeviceStatus.CONNECTED,
      installedApps: [],
      currentApp: { name: "Ethereum", version: "1.12.0" },
      deviceModelId: DeviceModelId.FLEX,
      isSecureConnectionAllowed: false,
    });

    // WHEN
    const result = await new BuildBaseContexts(apiMock, defaultArgs).run();

    // THEN
    expect(result).toEqual({
      clearSignContexts: [clearSignContexts[0]],
      clearSignContextsOptional: [],
      clearSigningType: ClearSigningType.BASIC,
      contextErrorCount: 0,
    });
  });

  it("should exclude generic-parser contexts with a non ready device", async () => {
    // GIVEN
    const clearSignContexts: ClearSignContext[] = [
      {
        type: ClearSignContextType.ETHEREUM_TOKEN,
        payload: "payload-1",
      },
      {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_INFO,
        payload: "payload-2",
        certificate: defaultCertificate,
      },
      {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "payload-3",
      },
      {
        type: ClearSignContextType.ETHEREUM_ENUM,
        payload: "payload-4",
        id: 1,
        value: 2,
        certificate: defaultCertificate,
      },
    ];
    contextModuleMock.getContexts.mockResolvedValueOnce(clearSignContexts);
    apiMock.getDeviceSessionState.mockReturnValueOnce({
      sessionStateType: DeviceSessionStateType.Connected,
      deviceStatus: DeviceStatus.NOT_CONNECTED,
      deviceModelId: DeviceModelId.FLEX,
    });

    // WHEN
    const result = await new BuildBaseContexts(apiMock, defaultArgs).run();

    // THEN
    expect(result).toEqual({
      clearSignContexts: [clearSignContexts[0]],
      clearSignContextsOptional: [],
      clearSigningType: ClearSigningType.BASIC,
      contextErrorCount: 0,
    });
  });

  it("should return no clear sign context if the transaction info certificate is missing", async () => {
    // GIVEN
    const clearSignContexts: ClearSignContext[] = [
      {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_INFO,
        payload: "payload-1",
      },
      {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "payload-2",
      },
      {
        type: ClearSignContextType.ETHEREUM_ENUM,
        payload: "payload-3",
        id: 1,
        value: 2,
      },
    ];
    contextModuleMock.getContexts.mockResolvedValueOnce(clearSignContexts);
    apiMock.getDeviceSessionState.mockReturnValueOnce({
      sessionStateType: DeviceSessionStateType.ReadyWithoutSecureChannel,
      deviceStatus: DeviceStatus.CONNECTED,
      installedApps: [],
      currentApp: { name: "Ethereum", version: "1.17.0" },
      deviceModelId: DeviceModelId.FLEX,
      isSecureConnectionAllowed: false,
    });

    // WHEN
    const result = await new BuildBaseContexts(apiMock, defaultArgs).run();

    // THEN
    expect(result).toEqual({
      clearSignContexts: [],
      clearSignContextsOptional: [],
      clearSigningType: ClearSigningType.BASIC,
      contextErrorCount: 0,
    });
  });

  it("should exclude GATED_SIGNING when app version is below 1.22.0", async () => {
    // GIVEN - use mockReturnValue so every getDeviceSessionState() call returns 1.20.0
    // (coverage runs can invoke it more than once)
    const proxyInfoContext = {
      type: ClearSignContextType.ETHEREUM_PROXY_INFO,
      payload: "proxy-info",
    } as ClearSignContext;
    const gatedSigningContext = {
      type: ClearSignContextType.ETHEREUM_GATED_SIGNING,
      payload: "gated-signing",
    } as ClearSignContext;
    const tokenContext = {
      type: ClearSignContextType.ETHEREUM_TOKEN,
      payload: "token",
    } as ClearSignContext;
    const clearSignContexts: ClearSignContext[] = [
      proxyInfoContext,
      gatedSigningContext,
      tokenContext,
    ];
    contextModuleMock.getContexts.mockResolvedValueOnce(clearSignContexts);
    apiMock.getDeviceSessionState.mockReturnValue({
      sessionStateType: DeviceSessionStateType.ReadyWithoutSecureChannel,
      deviceStatus: DeviceStatus.CONNECTED,
      installedApps: [],
      currentApp: { name: "Ethereum", version: "1.20.0" },
      deviceModelId: DeviceModelId.FLEX,
      isSecureConnectionAllowed: false,
    });

    // WHEN
    const result = await new BuildBaseContexts(apiMock, defaultArgs).run();

    // THEN
    expect(result.clearSignContexts).not.toContainEqual(gatedSigningContext);
    expect(result.clearSignContexts).toEqual([proxyInfoContext, tokenContext]);
    expect(result.clearSigningType).toBe(ClearSigningType.BASIC);
  });

  it("should exclude GATED_SIGNING on Nano S even when app version supports it", async () => {
    // GIVEN
    const proxyInfoContext = {
      type: ClearSignContextType.ETHEREUM_PROXY_INFO,
      payload: "proxy-info",
    } as ClearSignContext;
    const gatedSigningContext = {
      type: ClearSignContextType.ETHEREUM_GATED_SIGNING,
      payload: "gated-signing",
    } as ClearSignContext;
    const tokenContext = {
      type: ClearSignContextType.ETHEREUM_TOKEN,
      payload: "token",
    } as ClearSignContext;
    const clearSignContexts: ClearSignContext[] = [
      proxyInfoContext,
      gatedSigningContext,
      tokenContext,
    ];
    contextModuleMock.getContexts.mockResolvedValueOnce(clearSignContexts);
    apiMock.getDeviceSessionState.mockReturnValue({
      sessionStateType: DeviceSessionStateType.ReadyWithoutSecureChannel,
      deviceStatus: DeviceStatus.CONNECTED,
      installedApps: [],
      currentApp: { name: "Ethereum", version: "1.22.0" },
      deviceModelId: DeviceModelId.NANO_S,
      isSecureConnectionAllowed: false,
    });

    // WHEN
    const result = await new BuildBaseContexts(apiMock, defaultArgs).run();

    // THEN
    expect(result.clearSignContexts).not.toContainEqual(gatedSigningContext);
    expect(result.clearSignContexts).toEqual([proxyInfoContext, tokenContext]);
    expect(result.clearSigningType).toBe(ClearSigningType.BASIC);
  });

  it("should include PROXY_INFO and GATED_SIGNING when app version is 1.22.0 or newer", async () => {
    // GIVEN
    const proxyInfoContext = {
      type: ClearSignContextType.ETHEREUM_PROXY_INFO,
      payload: "proxy-info",
    } as ClearSignContext;
    const gatedSigningContext = {
      type: ClearSignContextType.ETHEREUM_GATED_SIGNING,
      payload: "gated-signing",
    } as ClearSignContext;
    const tokenContext = {
      type: ClearSignContextType.ETHEREUM_TOKEN,
      payload: "token",
    } as ClearSignContext;
    const clearSignContexts: ClearSignContext[] = [
      proxyInfoContext,
      gatedSigningContext,
      tokenContext,
    ];
    contextModuleMock.getContexts.mockResolvedValueOnce(clearSignContexts);
    apiMock.getDeviceSessionState.mockReturnValueOnce({
      sessionStateType: DeviceSessionStateType.ReadyWithoutSecureChannel,
      deviceStatus: DeviceStatus.CONNECTED,
      installedApps: [],
      currentApp: { name: "Ethereum", version: "1.22.0" },
      deviceModelId: DeviceModelId.FLEX,
      isSecureConnectionAllowed: false,
    });

    // WHEN
    const result = await new BuildBaseContexts(apiMock, defaultArgs).run();

    // THEN
    expect(result.clearSignContexts).toContainEqual(proxyInfoContext);
    expect(result.clearSignContexts).toContainEqual(gatedSigningContext);
    expect(result.clearSignContexts).toContainEqual(tokenContext);
    expect(result.clearSigningType).toBe(ClearSigningType.BASIC);
  });
  describe("maps", () => {
    const transactionInfoContext = {
      type: ClearSignContextType.ETHEREUM_TRANSACTION_INFO,
      payload: "transaction-info",
      certificate: defaultCertificate,
    } as ClearSignContext;
    const mapEntryContext = {
      type: ClearSignContextType.ETHEREUM_MAP_ENTRY,
      id: 0,
      key: "0x02",
      value: "0x833589fcd6edb6e08f4c7c32d4f71b54bda02913",
      payload: "map-entry",
      certificate: defaultCertificate,
    } as ClearSignContext;
    const fieldWithMapContext = {
      type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
      payload: "field",
      mapReferences: [{ id: 0, keyPath: "TO", source: "CAL" }],
    } as ClearSignContext;

    function mockAppVersion(version: string) {
      apiMock.getDeviceSessionState.mockReturnValueOnce({
        sessionStateType: DeviceSessionStateType.ReadyWithoutSecureChannel,
        deviceStatus: DeviceStatus.CONNECTED,
        installedApps: [],
        currentApp: { name: "Ethereum", version },
        deviceModelId: DeviceModelId.FLEX,
        isSecureConnectionAllowed: false,
      });
    }

    it("should request map entries", () => {
      // THEN
      expect(BASE_CONTEXT_TYPES_FILTER).toContain(
        ClearSignContextType.ETHEREUM_MAP_ENTRY,
      );
    });

    it.each(["1.25.0", "1.25.0-dev", "1.26.0"])(
      "should return map entries as optional contexts when the app supports maps (%s)",
      async (version) => {
        // GIVEN
        contextModuleMock.getContexts.mockResolvedValueOnce([
          transactionInfoContext,
          mapEntryContext,
          fieldWithMapContext,
        ]);
        mockAppVersion(version);

        // WHEN
        const result = await new BuildBaseContexts(apiMock, defaultArgs).run();

        // THEN
        expect(result.clearSigningType).toBe(ClearSigningType.EIP7730);
        expect(result.clearSignContexts).toEqual([
          transactionInfoContext,
          fieldWithMapContext,
        ]);
        expect(result.clearSignContextsOptional).toEqual([mapEntryContext]);
      },
    );

    // 1.23.0 and 1.24.0 look up maps, but refuse the SOURCE tag of MAP_ENTRY and MAP_REF
    it.each(["1.22.5", "1.23.0", "1.24.0"])(
      "should not use generic-parser contexts looking up maps when the app does not support maps (%s)",
      async (version) => {
        // GIVEN
        contextModuleMock.getContexts.mockResolvedValueOnce([
          transactionInfoContext,
          mapEntryContext,
          fieldWithMapContext,
        ]);
        mockAppVersion(version);

        // WHEN
        const result = await new BuildBaseContexts(apiMock, defaultArgs).run();

        // THEN
        expect(result.clearSigningType).toBe(ClearSigningType.BASIC);
        expect(result.clearSignContexts).toEqual([]);
        expect(result.clearSignContextsOptional).toEqual([]);
      },
    );

    it("should keep generic-parser contexts without map lookups when the app does not support maps", async () => {
      // GIVEN
      const fieldContext = {
        type: ClearSignContextType.ETHEREUM_TRANSACTION_FIELD_DESCRIPTION,
        payload: "field",
      } as ClearSignContext;
      contextModuleMock.getContexts.mockResolvedValueOnce([
        transactionInfoContext,
        mapEntryContext,
        fieldContext,
      ]);
      mockAppVersion("1.22.5");

      // WHEN
      const result = await new BuildBaseContexts(apiMock, defaultArgs).run();

      // THEN
      expect(result.clearSigningType).toBe(ClearSigningType.EIP7730);
      expect(result.clearSignContexts).toEqual([
        transactionInfoContext,
        fieldContext,
      ]);
    });
  });
});
