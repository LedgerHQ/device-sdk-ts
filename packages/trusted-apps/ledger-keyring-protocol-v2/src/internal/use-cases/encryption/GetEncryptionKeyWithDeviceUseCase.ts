import { type DmkResult } from "@ledgerhq/device-management-kit";
import { injectable } from "inversify";

import { type EncryptionKey } from "@api/model/EncryptionKey";
import {
  type LKRPV2Error,
  LKRPV2UnsupportedModeError,
} from "@api/model/Errors";
import { type UseCase } from "@internal/use-cases/di/useCasesTypes";
import { errorResult } from "@internal/use-cases/utils/stubs";

// The app gets the key through a keypair mode kit built with its own key pair.
@injectable()
export class GetEncryptionKeyWithDeviceUseCase
  implements UseCase<"getEncryptionKey">
{
  execute(): Promise<DmkResult<EncryptionKey, LKRPV2Error>> {
    return errorResult(new LKRPV2UnsupportedModeError());
  }
}
