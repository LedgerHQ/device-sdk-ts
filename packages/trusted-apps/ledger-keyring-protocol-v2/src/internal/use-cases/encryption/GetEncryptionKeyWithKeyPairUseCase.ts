import { type DmkResult } from "@ledgerhq/device-management-kit";
import { injectable } from "inversify";

import { type EncryptionKey } from "@api/model/EncryptionKey";
import { type LKRPV2Error } from "@api/model/Errors";
import { type UseCase } from "@internal/use-cases/di/useCasesTypes";
import { notImplementedResult } from "@internal/use-cases/utils/stubs";

@injectable()
export class GetEncryptionKeyWithKeyPairUseCase
  implements UseCase<"getEncryptionKey">
{
  execute(): Promise<DmkResult<EncryptionKey, LKRPV2Error>> {
    return notImplementedResult();
  }
}
