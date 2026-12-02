import { injectable } from "inversify";
import { Left } from "purify-ts";

import { LKRPV2NotImplementedError } from "@api/model/Errors";
import { type UseCase } from "@internal/use-cases/di/useCasesTypes";

@injectable()
export class DeleteTrustchainWithKeyPairUseCase
  implements UseCase<"deleteTrustchain">
{
  execute() {
    return Promise.resolve(Left(new LKRPV2NotImplementedError()));
  }
}
