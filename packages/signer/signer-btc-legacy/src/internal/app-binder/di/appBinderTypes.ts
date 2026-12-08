export const appBinderTypes = {
  AppBinding: Symbol.for("AppBinding"),
  GetTrustedInputTask: Symbol.for("GetTrustedInputTask"),
  SignTransactionTask: Symbol.for("SignTransactionTask"),
  TrustedInputSerializer: Symbol.for("TrustedInputSerializer"),
  TransactionSerializer: Symbol.for("TransactionSerializer"),
} as const;
