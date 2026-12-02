import { type MemberKeyPair } from "@api/crypto/MemberKeyPair";

// Placeholder until the spec defines which key pairs are needed.
export type KeyPairs = MemberKeyPair[];

export interface EncryptionKey {
  readonly rootId: string;
  readonly path: string;
  export(): Uint8Array;
  encrypt(data: Uint8Array): Uint8Array;
  decrypt(data: Uint8Array): Uint8Array;
}
