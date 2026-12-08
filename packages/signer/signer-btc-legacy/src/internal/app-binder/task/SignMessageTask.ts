import {
  ByteArrayBuilder,
  type CommandErrorResult,
  type DmkResult,
  DmkResultFactory,
  type InternalApi,
  InvalidStatusWordError,
  isSuccessCommandResult,
} from "@ledgerhq/device-management-kit";
import { DerivationPathUtils } from "@ledgerhq/signer-utils";

import { type LegacyCoinProfile } from "@api/model/LegacyCoinProfile";
import { type Signature } from "@api/model/Signature";
import { LegacySignMessagePrepareCommand } from "@internal/app-binder/command/SignMessagePrepareCommand";
import { LegacySignMessageSignCommand } from "@internal/app-binder/command/SignMessageSignCommand";

const MAX_CHUNK_SIZE = 50;
// The app reads the message length on two bytes.
const MAX_MESSAGE_LENGTH = 0xffff;

const encodeMessage = (message: string | Uint8Array): Uint8Array =>
  typeof message === "string" ? new TextEncoder().encode(message) : message;

// The app binder checks the arguments before opening the app too.
export const validateSignMessageArgs = (
  derivationPath: string,
  message: string | Uint8Array,
): InvalidStatusWordError | undefined => {
  try {
    DerivationPathUtils.splitPath(derivationPath);
  } catch {
    return new InvalidStatusWordError("Invalid derivation path");
  }

  const { length } = encodeMessage(message);
  if (length === 0) {
    return new InvalidStatusWordError("The message is empty");
  }
  return length > MAX_MESSAGE_LENGTH
    ? new InvalidStatusWordError(
        `The message is longer than ${MAX_MESSAGE_LENGTH} bytes`,
      )
    : undefined;
};

export type SignMessageTaskArgs<ErrorCodes extends string> = {
  readonly derivationPath: string;
  readonly message: string | Uint8Array;
  readonly profile: LegacyCoinProfile<ErrorCodes>;
};

export type SignMessageTaskResult<ErrorCodes extends string> = DmkResult<
  Signature,
  CommandErrorResult<ErrorCodes>["error"]
>;

export class SignMessageTask<ErrorCodes extends string> {
  constructor(
    private readonly api: InternalApi,
    private readonly args: SignMessageTaskArgs<ErrorCodes>,
  ) {}

  async run(): Promise<SignMessageTaskResult<ErrorCodes>> {
    const { derivationPath, message, profile } = this.args;
    const argsError = validateSignMessageArgs(derivationPath, message);
    if (argsError !== undefined) {
      return DmkResultFactory({ error: argsError });
    }
    const path = DerivationPathUtils.splitPath(derivationPath);
    const bytes = encodeMessage(message);

    // Chunked as hw-app-btc does, which keeps 4 bytes for the message length
    // in the first chunk although the length takes 2.
    const firstChunkSize = MAX_CHUNK_SIZE - 1 - path.length * 4 - 4;
    for (
      let offset = 0;
      offset < bytes.length;
      offset += offset === 0 ? firstChunkSize : MAX_CHUNK_SIZE
    ) {
      const isFirstChunk = offset === 0;
      const builder = new ByteArrayBuilder();
      if (isFirstChunk) {
        builder.add8BitUIntToData(path.length);
        path.forEach((element) => builder.add32BitUIntToData(element));
        builder.add16BitUIntToData(bytes.length);
      }
      builder.addBufferToData(
        bytes.subarray(
          offset,
          offset + (isFirstChunk ? firstChunkSize : MAX_CHUNK_SIZE),
        ),
      );

      const result = await this.api.sendCommand(
        new LegacySignMessagePrepareCommand(
          { chunk: builder.build(), isFirstChunk },
          profile.errors,
        ),
      );
      if (!isSuccessCommandResult(result)) {
        return DmkResultFactory({ error: result.error });
      }
    }

    const result = await this.api.sendCommand(
      new LegacySignMessageSignCommand(profile.errors),
    );
    if (!isSuccessCommandResult(result)) {
      return DmkResultFactory({ error: result.error });
    }
    return DmkResultFactory({ data: result.data });
  }
}
