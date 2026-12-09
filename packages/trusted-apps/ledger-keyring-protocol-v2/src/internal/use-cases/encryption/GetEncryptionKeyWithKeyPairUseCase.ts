import { type DmkResult } from "@ledgerhq/device-management-kit";
import { inject, injectable } from "inversify";

import { type EncryptionKey } from "@api/model/EncryptionKey";
import { type LKRPV2Error } from "@api/model/Errors";
import { LKRPV2TreeNotFoundError } from "@api/model/Errors";
import { treeTypes } from "@internal/tree/di/treeTypes";
import { type RootIdStore } from "@internal/tree/model/RootIdStore";
import { type UseCase } from "@internal/use-cases/di/useCasesTypes";
import {
  errorResult,
  notImplementedResult,
} from "@internal/use-cases/utils/stubs";

@injectable()
export class GetEncryptionKeyWithKeyPairUseCase
  implements UseCase<"getEncryptionKey">
{
  constructor(
    @inject(treeTypes.RootIdStore)
    private readonly rootIdStore: RootIdStore,
  ) {}

  execute(): Promise<DmkResult<EncryptionKey, LKRPV2Error>> {
    if (!this.rootIdStore.get()) {
      return errorResult(new LKRPV2TreeNotFoundError());
    }
    return notImplementedResult();
  }
}
