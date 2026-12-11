export interface EncryptionKey {
  readonly rootId: string;
  readonly path: string;
  export(): Uint8Array;
  encrypt(data: Uint8Array): Uint8Array;
  decrypt(data: Uint8Array): Uint8Array;
}
