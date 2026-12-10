import { ClearSignContextType } from "@ledgerhq/context-module";
import {
  bufferToHexaString,
  CommandResultFactory,
  type InternalApi,
  InvalidStatusWordError,
  isSuccessCommandResult,
} from "@ledgerhq/device-management-kit";
import { Left, Right } from "purify-ts";

import { type TypedData } from "@api/model/TypedData";
import { SendEIP712SchemaCommand } from "@internal/app-binder/command/SendEIP712SchemaCommand";
import { SendEIP712ValuesCommand } from "@internal/app-binder/command/SendEIP712ValuesCommand";
import { SignEIP712V2Command } from "@internal/app-binder/command/SignEIP712V2Command";
import { type ContextWithSubContexts } from "@internal/app-binder/task/BuildFullContextsTask";
import { DefaultTypedDataParserService } from "@internal/typed-data/service/DefaultTypedDataParserService";
import { type TypedDataParserService } from "@internal/typed-data/service/TypedDataParserService";

import { SendEIP712V2Task } from "./SendEIP712V2Task";

const DERIVATION_PATH = "44'/60'/0'/0/0";

const DATA = {
  domain: { name: "Ether Mail" },
  primaryType: "Mail",
  types: {
    EIP712Domain: [{ name: "name", type: "string" }],
    Mail: [{ name: "contents", type: "string" }],
  },
  message: { contents: "Hello, Bob!" },
} as unknown as TypedData;

const PARSED = {
  types: {
    EIP712Domain: {
      name: {
        typeName: "string",
        name: "string",
        size: { isJust: () => false },
      },
    },
  },
  domain: [],
  message: [],
};

const SIGNATURE = {
  v: 0x1c,
  r: `0x${"aa".repeat(32)}`,
  s: `0x${"bb".repeat(32)}`,
};

const loggerFactory = () => ({
  debug: vi.fn(),
  info: vi.fn(),
  warn: vi.fn(),
  error: vi.fn(),
  subscribers: [],
});

const CONTEXTS = [
  {
    context: {
      type: ClearSignContextType.ETHEREUM_EIP712_MESSAGE_INFO,
      payload: "0x01",
    },
    subcontextCallbacks: [],
  },
] as ContextWithSubContexts[];

const parserReturning = (result: unknown): TypedDataParserService =>
  ({
    parse: vi.fn().mockReturnValue(result),
  }) as unknown as TypedDataParserService;

const asciiHex = (text: string) => Buffer.from(text, "ascii").toString("hex");

/** Resolves the real struct definitions for the message above. */
const realParser = (): TypedDataParserService =>
  new DefaultTypedDataParserService();

describe("SendEIP712V2Task", () => {
  let api: InternalApi;

  beforeEach(() => {
    vi.clearAllMocks();
    api = {
      sendCommand: vi.fn(),
    } as unknown as InternalApi;
  });

  it("should send the schema, then the values, then a bare sign command", async () => {
    // GIVEN
    // the sign command is the last one, and the only one returning a signature
    vi.spyOn(api, "sendCommand").mockImplementation(async (command) =>
      command instanceof SignEIP712V2Command
        ? CommandResultFactory({ data: SIGNATURE })
        : CommandResultFactory({ data: undefined }),
    );

    // WHEN
    const result = await new SendEIP712V2Task(api, {
      derivationPath: DERIVATION_PATH,
      data: DATA,
      parser: realParser(),
      contexts: [],
      loggerFactory,
    }).run();

    // THEN
    if (!isSuccessCommandResult(result)) {
      throw new Error("Expected a success");
    }
    expect(result.data).toStrictEqual({
      signature: SIGNATURE,
      contextErrorCount: 0,
    });

    const sent = vi.mocked(api.sendCommand).mock.calls.map(([c]) => c);
    expect(sent[0]).toBeInstanceOf(SendEIP712SchemaCommand);
    expect(sent.at(-2)).toBeInstanceOf(SendEIP712ValuesCommand);
    expect(sent.at(-1)).toBeInstanceOf(SignEIP712V2Command);
  });

  it("should send the empty EIP712Domain struct for a message with an empty domain", async () => {
    // GIVEN
    vi.spyOn(api, "sendCommand").mockImplementation(async (command) =>
      command instanceof SignEIP712V2Command
        ? CommandResultFactory({ data: SIGNATURE })
        : CommandResultFactory({ data: undefined }),
    );

    // WHEN
    const result = await new SendEIP712V2Task(api, {
      derivationPath: DERIVATION_PATH,
      data: {
        domain: {},
        primaryType: "Mail",
        types: { Mail: [{ name: "contents", type: "string" }] },
        message: { contents: "Hello, Bob!" },
      } as unknown as TypedData,
      parser: realParser(),
      contexts: [],
      loggerFactory,
    }).run();

    // THEN
    expect(isSuccessCommandResult(result)).toBe(true);
    const schema = vi.mocked(api.sendCommand).mock.calls[0]![0];
    expect(schema).toBeInstanceOf(SendEIP712SchemaCommand);
    // the ASCII name of the struct, "EIP712Domain"
    expect(
      bufferToHexaString(
        (schema as SendEIP712SchemaCommand).getApdu().getRawApdu(),
      ),
    ).toContain("454950373132446f6d61696e");
  });

  it("should send fields with integer names in their declared order", async () => {
    // GIVEN
    vi.spyOn(api, "sendCommand").mockImplementation(async (command) =>
      command instanceof SignEIP712V2Command
        ? CommandResultFactory({ data: SIGNATURE })
        : CommandResultFactory({ data: undefined }),
    );

    // WHEN
    const result = await new SendEIP712V2Task(api, {
      derivationPath: DERIVATION_PATH,
      data: {
        domain: { name: "x" },
        primaryType: "Root",
        types: {
          EIP712Domain: [{ name: "name", type: "string" }],
          Root: [
            { name: "2", type: "string" },
            { name: "1", type: "string" },
          ],
        },
        message: { "1": "declared last", "2": "declared first" },
      } as unknown as TypedData,
      parser: realParser(),
      contexts: [],
      loggerFactory,
    }).run();

    // THEN
    expect(isSuccessCommandResult(result)).toBe(true);
    const [schema, values] = vi
      .mocked(api.sendCommand)
      .mock.calls.map(([c]) =>
        bufferToHexaString(
          (c as SendEIP712SchemaCommand).getApdu().getRawApdu(),
        ),
      );
    // the NAME records of fields "2" and "1"
    expect(schema!.indexOf("010132")).toBeLessThan(schema!.indexOf("010131"));
    expect(values!.indexOf(asciiHex("declared first"))).toBeLessThan(
      values!.indexOf(asciiHex("declared last")),
    );
  });

  it("should stop at the schema when the app refuses it", async () => {
    // GIVEN
    const error = CommandResultFactory({
      error: new InvalidStatusWordError("schema refused"),
    });
    vi.spyOn(api, "sendCommand").mockResolvedValue(error);

    // WHEN
    const result = await new SendEIP712V2Task(api, {
      derivationPath: DERIVATION_PATH,
      data: DATA,
      parser: realParser(),
      contexts: [],
      loggerFactory,
    }).run();

    // THEN
    expect(isSuccessCommandResult(result)).toBe(false);
    const sent = vi.mocked(api.sendCommand).mock.calls.map(([c]) => c);
    expect(sent.every((c) => c instanceof SendEIP712SchemaCommand)).toBe(true);
  });

  it("should stop at the values and never sign when the app refuses them", async () => {
    // GIVEN
    vi.spyOn(api, "sendCommand").mockImplementation(async (command) =>
      command instanceof SendEIP712ValuesCommand
        ? CommandResultFactory({
            error: new InvalidStatusWordError("values refused"),
          })
        : CommandResultFactory({ data: undefined }),
    );

    // WHEN
    const result = await new SendEIP712V2Task(api, {
      derivationPath: DERIVATION_PATH,
      data: DATA,
      parser: realParser(),
      contexts: [],
      loggerFactory,
    }).run();

    // THEN
    expect(isSuccessCommandResult(result)).toBe(false);
    const sent = vi.mocked(api.sendCommand).mock.calls.map(([c]) => c);
    expect(sent.some((c) => c instanceof SignEIP712V2Command)).toBe(false);
  });

  it("should provide the description of the message between the values and the sign command", async () => {
    // GIVEN
    const order: string[] = [];
    vi.spyOn(api, "sendCommand").mockImplementation((command) => {
      order.push(command.name);
      return Promise.resolve(
        command instanceof SignEIP712V2Command
          ? CommandResultFactory({ data: SIGNATURE })
          : CommandResultFactory({ data: undefined }),
      );
    });
    const provideContexts = vi.fn().mockImplementation(() => ({
      run: () => {
        order.push("provideContexts");
        return Promise.resolve(Right(undefined));
      },
    }));

    // WHEN
    const result = await new SendEIP712V2Task(
      api,
      {
        derivationPath: DERIVATION_PATH,
        data: DATA,
        parser: realParser(),
        contexts: CONTEXTS,
        loggerFactory,
      },
      provideContexts,
    ).run();

    // THEN
    expect(isSuccessCommandResult(result)).toBe(true);
    expect(provideContexts).toHaveBeenCalledWith(api, {
      contexts: CONTEXTS,
      derivationPath: DERIVATION_PATH,
      loggerFactory,
    });
    expect(order.slice(-3)).toStrictEqual([
      "sendEIP712Values",
      "provideContexts",
      "signEIP712V2",
    ]);
  });

  // A skipped lookup leaves its field without metadata, which the blind-signing report counts
  it("should count the metadata of the description that could not be loaded", async () => {
    // GIVEN
    vi.spyOn(api, "sendCommand").mockImplementation(async (command) =>
      command instanceof SignEIP712V2Command
        ? CommandResultFactory({ data: SIGNATURE })
        : CommandResultFactory({ data: undefined }),
    );
    const provideContexts = vi
      .fn()
      .mockImplementation(
        (
          _: InternalApi,
          { contexts }: { contexts: ContextWithSubContexts[] },
        ) => ({
          run: async () => {
            for (const { subcontextCallbacks } of contexts) {
              for (const callback of subcontextCallbacks) {
                await callback();
              }
            }
            return Right(undefined);
          },
        }),
      );
    const failed = { type: ClearSignContextType.ERROR, error: new Error() };
    const token = {
      type: ClearSignContextType.ETHEREUM_TOKEN,
      payload: "0x01",
    };

    // WHEN
    const result = await new SendEIP712V2Task(
      api,
      {
        derivationPath: DERIVATION_PATH,
        data: DATA,
        parser: realParser(),
        contexts: [
          {
            ...CONTEXTS[0]!,
            subcontextCallbacks: [
              () => Promise.resolve(failed),
              () => Promise.resolve(token),
              () => Promise.resolve(failed),
            ],
          },
        ] as ContextWithSubContexts[],
        loggerFactory,
      },
      provideContexts,
    ).run();

    // THEN
    if (!isSuccessCommandResult(result)) {
      throw new Error("Expected a success");
    }
    expect(result.data.contextErrorCount).toBe(2);
  });

  it("should not provide anything for a message without description", async () => {
    // GIVEN
    vi.spyOn(api, "sendCommand").mockResolvedValue(
      CommandResultFactory({ data: SIGNATURE }),
    );
    const provideContexts = vi.fn();

    // WHEN
    await new SendEIP712V2Task(
      api,
      {
        derivationPath: DERIVATION_PATH,
        data: DATA,
        parser: realParser(),
        contexts: [],
        loggerFactory,
      },
      provideContexts,
    ).run();

    // THEN
    expect(provideContexts).not.toHaveBeenCalled();
  });

  it("should never sign when the app refuses the description", async () => {
    // GIVEN
    vi.spyOn(api, "sendCommand").mockResolvedValue(
      CommandResultFactory({ data: undefined }),
    );
    const error = CommandResultFactory({
      error: new InvalidStatusWordError("message info refused"),
    });
    const provideContexts = vi.fn().mockReturnValue({
      run: () => Promise.resolve(Left(error)),
    });

    // WHEN
    const result = await new SendEIP712V2Task(
      api,
      {
        derivationPath: DERIVATION_PATH,
        data: DATA,
        parser: realParser(),
        contexts: CONTEXTS,
        loggerFactory,
      },
      provideContexts,
    ).run();

    // THEN
    expect(result).toBe(error);
    const sent = vi.mocked(api.sendCommand).mock.calls.map(([c]) => c);
    expect(sent.some((c) => c instanceof SignEIP712V2Command)).toBe(false);
  });

  it("should fail without sending anything when the message cannot be parsed", async () => {
    // GIVEN
    vi.spyOn(api, "sendCommand");

    // WHEN
    const result = await new SendEIP712V2Task(api, {
      derivationPath: DERIVATION_PATH,
      data: DATA,
      parser: parserReturning(Left(new Error("unparseable"))),
      contexts: [],
      loggerFactory,
    }).run();

    // THEN
    if (isSuccessCommandResult(result)) {
      throw new Error("Expected an error");
    }
    expect(result.error).toBeInstanceOf(InvalidStatusWordError);
    expect(
      (result.error as InvalidStatusWordError).originalError?.message,
    ).toContain("unparseable");
    expect(api.sendCommand).not.toHaveBeenCalled();
  });

  it("should fail without sending anything when the payloads cannot be encoded", async () => {
    // GIVEN a parsed type map that does not declare the primary type
    vi.spyOn(api, "sendCommand");

    // WHEN
    const result = await new SendEIP712V2Task(api, {
      derivationPath: DERIVATION_PATH,
      data: DATA,
      parser: parserReturning(Right({ ...PARSED, types: {} })),
      contexts: [],
      loggerFactory,
    }).run();

    // THEN
    if (isSuccessCommandResult(result)) {
      throw new Error("Expected an error");
    }
    expect(result.error).toBeInstanceOf(InvalidStatusWordError);
    expect(
      (result.error as InvalidStatusWordError).originalError?.message,
    ).toContain("EIP-712 V2");
    expect(api.sendCommand).not.toHaveBeenCalled();
  });
});
