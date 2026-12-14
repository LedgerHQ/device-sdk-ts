import { Container } from "inversify";

import { appBinderTypes } from "@internal/app-binder/di/appBinderTypes";
import { transactionTypes } from "@internal/transaction/di/transactionTypes";
import { SignTransactionUseCase } from "@internal/transaction/use-case/SignTransactionUseCase";

import { transactionModuleFactory } from "./transactionModule";

describe("transactionModuleFactory", () => {
  let container: Container;

  beforeEach(() => {
    container = new Container();
    container.bind(appBinderTypes.AppBinding).toConstantValue({});
    container.loadSync(transactionModuleFactory());
  });

  it("should bind the SignTransactionUseCase", () => {
    expect(
      container.get(transactionTypes.SignTransactionUseCase),
    ).toBeInstanceOf(SignTransactionUseCase);
  });
});
