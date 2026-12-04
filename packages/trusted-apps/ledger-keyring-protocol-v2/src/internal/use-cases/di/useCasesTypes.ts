import { type LedgerKeyringProtocolV2 } from "@api/LedgerKeyringProtocolV2";

export type UseCase<K extends keyof LedgerKeyringProtocolV2> = {
  execute: LedgerKeyringProtocolV2[K];
};

export const useCasesTypes = {
  AuthenticateUseCase: Symbol.for("AuthenticateUseCase"),
  CreateTrustchainUseCase: Symbol.for("CreateTrustchainUseCase"),
  AddMembersUseCase: Symbol.for("AddMembersUseCase"),
  RemoveMembersUseCase: Symbol.for("RemoveMembersUseCase"),
  CloseStreamUseCase: Symbol.for("CloseStreamUseCase"),
  GetMembersUseCase: Symbol.for("GetMembersUseCase"),
  DeleteTrustchainUseCase: Symbol.for("DeleteTrustchainUseCase"),
  GetEncryptionKeyUseCase: Symbol.for("GetEncryptionKeyUseCase"),
};
