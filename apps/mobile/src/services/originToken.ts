let originToken: string | undefined;

/**
 * The context module's origin token. It comes from the app's launch options:
 * the e2e tests pass it at launch, so it's never built into the app. Nothing
 * sets it otherwise.
 */
export const setOriginToken = (token: string | undefined): void => {
  originToken = token || undefined;
};

export const getOriginToken = (): string | undefined => originToken;
