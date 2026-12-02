import { type DmkResult } from "@ledgerhq/device-management-kit";
import { injectable } from "inversify";

import { type LKRPV2Error } from "@api/model/Errors";
import { type Member } from "@api/model/Member";
import { type UseCase } from "@internal/use-cases/di/useCasesTypes";
import { notImplementedResult } from "@internal/use-cases/utils/notImplemented";

@injectable()
export class GetMembersUseCase implements UseCase<"getMembers"> {
  execute(): Promise<DmkResult<Member[], LKRPV2Error>> {
    return notImplementedResult();
  }
}
