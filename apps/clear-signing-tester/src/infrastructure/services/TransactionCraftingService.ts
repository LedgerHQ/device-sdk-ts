import { DeviceActionStatus } from "@ledgerhq/device-management-kit";
import { type SolanaTools } from "@ledgerhq/solana-tools";
import { injectable } from "inversify";
import { filter, firstValueFrom, map } from "rxjs";

import { NEEDS_MAINTENANCE } from "@root/src/domain/utils/maintenance";

// Thrown by solana-tools when a message's lookup table is gone from the chain.
const CLOSED_LOOKUP_TABLE = /Address lookup table not found or closed: (\w+)/;

// The device action keeps the real message on `originalError`, which
// JSON.stringify drops because an Error has no enumerable properties.
function describeError(error: unknown): string {
  const original = (error as { originalError?: unknown } | null)?.originalError;
  return original instanceof Error ? original.message : JSON.stringify(error);
}

/**
 * Wraps {@link SolanaTools.craftTransaction} to replace the payer public key
 * in a Solana transaction with the Speculos device's key before signing.
 *
 * Only bound in the Solana DI container.
 */
@injectable()
export class TransactionCraftingService {
  private solanaTools: SolanaTools | null = null;

  setSolanaTools(solanaTools: SolanaTools): void {
    this.solanaTools = solanaTools;
  }

  async craftForDevice(
    derivationPath: string,
    serialisedTransaction: string,
  ): Promise<string> {
    if (!this.solanaTools) {
      throw new Error(
        "SolanaTools not initialized. Call setSolanaTools() first.",
      );
    }

    const { observable } = this.solanaTools.craftTransaction({
      derivationPath,
      serialisedTransaction,
      skipOpenApp: true,
    });

    const result = await firstValueFrom(
      observable.pipe(
        filter(
          (state) =>
            state.status === DeviceActionStatus.Completed ||
            state.status === DeviceActionStatus.Error,
        ),
        map((state) => {
          if (state.status === DeviceActionStatus.Completed) {
            return state.output;
          }
          if (state.status === DeviceActionStatus.Error) {
            const reason = describeError(state.error);
            const table = CLOSED_LOOKUP_TABLE.exec(reason)?.[1];
            if (table) {
              throw new Error(
                `${NEEDS_MAINTENANCE}: lookup table ${table} was not found or has been closed, so this transaction can no longer be crafted. Replace it with a fresh mainnet transaction.`,
              );
            }
            throw new Error(`Transaction crafting failed: ${reason}`);
          }
          throw new Error("Unexpected state during transaction crafting");
        }),
      ),
    );

    return result;
  }
}
