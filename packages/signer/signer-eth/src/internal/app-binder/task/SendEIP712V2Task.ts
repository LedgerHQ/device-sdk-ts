import { ClearSignContextType } from "@ledgerhq/context-module";
import {
  bufferToHexaString,
  type CommandResult,
  CommandResultFactory,
  type InternalApi,
  InvalidStatusWordError,
  isSuccessCommandResult,
  type LoggerPublisherService,
} from "@ledgerhq/device-management-kit";

import { type Signature } from "@api/model/Signature";
import { type TypedData } from "@api/model/TypedData";
import { SendEIP712SchemaCommand } from "@internal/app-binder/command/SendEIP712SchemaCommand";
import { SendEIP712ValuesCommand } from "@internal/app-binder/command/SendEIP712ValuesCommand";
import { SignEIP712V2Command } from "@internal/app-binder/command/SignEIP712V2Command";
import { type EthErrorCodes } from "@internal/app-binder/command/utils/ethAppErrors";
import { type TypedDataParserService } from "@internal/typed-data/service/TypedDataParserService";
import {
  buildEip712V2Schema,
  orderEip712V2Types,
} from "@internal/typed-data/service/v2/Eip712V2SchemaBuilder";
import { buildEip712V2Values } from "@internal/typed-data/service/v2/Eip712V2ValuesBuilder";

import { type ContextWithSubContexts } from "./BuildFullContextsTask";
import {
  ProvideTransactionContextsTask,
  type ProvideTransactionContextsTaskArgs,
} from "./ProvideTransactionContextsTask";
import { SendPayloadInChunksTask } from "./SendPayloadInChunksTask";

export type SendEIP712V2TaskArgs = {
  derivationPath: string;
  data: TypedData;
  parser: TypedDataParserService;
  /**
   * The message info and field descriptors of the message, with their metadata. Empty
   * when the message has no description, in which case it is reviewed raw and the device
   * requires blind signing to be enabled in its settings.
   */
  contexts: ContextWithSubContexts[];
  loggerFactory: (tag: string) => LoggerPublisherService;
};

export type SendEIP712V2TaskResult = {
  signature: Signature;
  /** Metadata of the description that could not be loaded, so its fields went without it */
  contextErrorCount: number;
};

/**
 * Signs a typed message through the EIP-712 V2 protocol: the schema, then the values,
 * then the description of the message if it has one, then a bare sign command.
 *
 * The schema call is what opens the flow and a successful signature consumes the message,
 * so this is one complete exchange per signing session. Any refusal by the device ends
 * the flow, so a description that is rejected cannot fall back to a raw review.
 */
export class SendEIP712V2Task {
  constructor(
    private readonly api: InternalApi,
    private readonly args: SendEIP712V2TaskArgs,
    private readonly provideContextsTaskFactory = (
      internalApi: InternalApi,
      taskArgs: ProvideTransactionContextsTaskArgs,
    ) => new ProvideTransactionContextsTask(internalApi, taskArgs),
  ) {}

  async run(): Promise<CommandResult<SendEIP712V2TaskResult, EthErrorCodes>> {
    const { derivationPath, parser } = this.args;
    const data = withDomainType(this.args.data);

    // The parser is the source of the struct definitions rather than the raw types
    // dictionary: it resolves each declared type and appends the EIP712Domain struct when
    // the message omits it, which the app matches by name.
    const payloads = parser.parse(data).chain((parsed) => {
      const types = orderEip712V2Types(parsed.types, data.types);
      return buildEip712V2Schema(types).chain((schema) =>
        buildEip712V2Values({
          types,
          primaryType: data.primaryType,
          derivationPath,
          domain: data.domain as Record<string, unknown>,
          message: data.message,
        }).map((values) => ({ schema, values })),
      );
    });

    return payloads.caseOf<
      Promise<CommandResult<SendEIP712V2TaskResult, EthErrorCodes>>
    >({
      Left: (error) =>
        Promise.resolve(
          CommandResultFactory({
            error: new InvalidStatusWordError(
              `Failed to encode the EIP-712 V2 payloads: ${error.message}`,
            ),
          }),
        ),
      Right: ({ schema, values }) => this.send(schema, values),
    });
  }

  private async send(
    schema: Uint8Array,
    values: Uint8Array,
  ): Promise<CommandResult<SendEIP712V2TaskResult, EthErrorCodes>> {
    const schemaResult = await new SendPayloadInChunksTask(this.api, {
      payload: bufferToHexaString(schema),
      commandFactory: (args) =>
        new SendEIP712SchemaCommand({
          data: args.chunkedData,
          isFirstChunk: args.isFirstChunk,
        }),
    }).run();
    if (!isSuccessCommandResult(schemaResult)) {
      return schemaResult;
    }

    const valuesResult = await new SendPayloadInChunksTask(this.api, {
      payload: bufferToHexaString(values),
      commandFactory: (args) =>
        new SendEIP712ValuesCommand({
          data: args.chunkedData,
          isFirstChunk: args.isFirstChunk,
        }),
    }).run();
    if (!isSuccessCommandResult(valuesResult)) {
      return valuesResult;
    }

    const { derivationPath, loggerFactory } = this.args;
    let contextErrorCount = 0;
    const contexts = this.args.contexts.map((context) => ({
      ...context,
      subcontextCallbacks: context.subcontextCallbacks.map(
        (callback) => async () => {
          const subcontext = await callback();
          if (subcontext.type === ClearSignContextType.ERROR) {
            contextErrorCount++;
          }
          return subcontext;
        },
      ),
    }));
    if (contexts.length > 0) {
      const contextsResult = await this.provideContextsTaskFactory(this.api, {
        contexts,
        derivationPath,
        loggerFactory,
      }).run();
      if (contextsResult.isLeft()) {
        return contextsResult.extract();
      }
    }

    const signed = await this.api.sendCommand(new SignEIP712V2Command());
    return isSuccessCommandResult(signed)
      ? CommandResultFactory({
          data: { signature: signed.data, contextErrorCount },
        })
      : signed;
  }
}

/**
 * The parser only declares EIP712Domain for a domain holding one of its standard fields.
 * An empty domain is still the EIP712Domain() struct, which the app expects in the schema.
 */
function withDomainType(data: TypedData): TypedData {
  return "EIP712Domain" in data.types || Object.keys(data.domain).length > 0
    ? data
    : { ...data, types: { EIP712Domain: [], ...data.types } };
}
