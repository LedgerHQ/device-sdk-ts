import { type Container } from "inversify";

import { type LedgerKeyringProtocolV2 } from "@api/LedgerKeyringProtocolV2";
import { type Fingerprint, type NewMember } from "@api/model/Member";
import { makeContainer, type MakeContainerProps } from "@internal/di";

import { type UseCase, useCasesTypes } from "./use-cases/di/useCasesTypes";

export class DefaultLedgerKeyringProtocolV2 implements LedgerKeyringProtocolV2 {
  private _container: Container;

  constructor(args: MakeContainerProps) {
    this._container = makeContainer(args);
  }

  authenticate() {
    return this._container
      .get<UseCase<"authenticate">>(useCasesTypes.AuthenticateUseCase)
      .execute();
  }

  addMembers(input: { members: NewMember[] }) {
    return this._container
      .get<UseCase<"addMembers">>(useCasesTypes.AddMembersUseCase)
      .execute(input);
  }

  removeMembers(input: { memberIds: Fingerprint[] }) {
    return this._container
      .get<UseCase<"removeMembers">>(useCasesTypes.RemoveMembersUseCase)
      .execute(input);
  }

  closeStream() {
    return this._container
      .get<UseCase<"closeStream">>(useCasesTypes.CloseStreamUseCase)
      .execute();
  }

  getMembers() {
    return this._container
      .get<UseCase<"getMembers">>(useCasesTypes.GetMembersUseCase)
      .execute();
  }

  deleteTrustchain() {
    return this._container
      .get<UseCase<"deleteTrustchain">>(useCasesTypes.DeleteTrustchainUseCase)
      .execute();
  }

  encryptData(data: Uint8Array) {
    return this._container
      .get<UseCase<"encryptData">>(useCasesTypes.EncryptDataUseCase)
      .execute(data);
  }

  decryptData(data: Uint8Array) {
    return this._container
      .get<UseCase<"decryptData">>(useCasesTypes.DecryptDataUseCase)
      .execute(data);
  }
}
