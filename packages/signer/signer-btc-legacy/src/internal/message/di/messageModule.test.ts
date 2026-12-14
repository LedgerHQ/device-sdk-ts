import { Container } from "inversify";

import { appBinderTypes } from "@internal/app-binder/di/appBinderTypes";
import { messageTypes } from "@internal/message/di/messageTypes";
import { SignMessageUseCase } from "@internal/message/use-case/SignMessageUseCase";

import { messageModuleFactory } from "./messageModule";

describe("messageModuleFactory", () => {
  let container: Container;

  beforeEach(() => {
    container = new Container();
    container.bind(appBinderTypes.AppBinding).toConstantValue({});
    container.loadSync(messageModuleFactory());
  });

  it("should bind the SignMessageUseCase", () => {
    expect(container.get(messageTypes.SignMessageUseCase)).toBeInstanceOf(
      SignMessageUseCase,
    );
  });
});
