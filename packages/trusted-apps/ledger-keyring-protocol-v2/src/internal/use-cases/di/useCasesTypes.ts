import { type LedgerKeyringProtocolV2 } from "@api/LedgerKeyringProtocolV2";

export type UseCase<K extends keyof LedgerKeyringProtocolV2> = {
  execute: LedgerKeyringProtocolV2[K];
};

export const useCasesTypes = {
  AuthenticateUseCase: Symbol.for("AuthenticateUseCase"),
  CreateTreeUseCase: Symbol.for("CreateTreeUseCase"),
  AddMembersUseCase: Symbol.for("AddMembersUseCase"),
  RemoveMembersUseCase: Symbol.for("RemoveMembersUseCase"),
  CloseStreamUseCase: Symbol.for("CloseStreamUseCase"),
  GetMembersUseCase: Symbol.for("GetMembersUseCase"),
  DeleteTreeUseCase: Symbol.for("DeleteTreeUseCase"),
  RequestMembershipUseCase: Symbol.for("RequestMembershipUseCase"),
  AcceptMembershipRequestUseCase: Symbol.for("AcceptMembershipRequestUseCase"),
  GetEncryptionKeyUseCase: Symbol.for("GetEncryptionKeyUseCase"),
};
