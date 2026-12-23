import { type Fingerprint } from "@api/model/Member";

export interface MemberKeyPair {
  readonly authFingerprint: Fingerprint;
  readonly agreFingerprint: Fingerprint;
  getAuthPublicKey(): Uint8Array;
  getAgrePublicKey(): Uint8Array;
  sign(context: string, message: Uint8Array): Promise<Uint8Array>;
  decapsulate(ciphertext: Uint8Array): Promise<Uint8Array>;
}
