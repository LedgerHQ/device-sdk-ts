import { type MemberKeyPair } from "@api/crypto/MemberKeyPair";

export type StreamKey = Uint8Array;

export interface SecureKeyStore {
  getKeyPair(): Promise<MemberKeyPair | undefined>;
  setKeyPair(keyPair: MemberKeyPair): Promise<void>;
  getStreamKey(): Promise<StreamKey | undefined>;
  setStreamKey(streamKey: StreamKey): Promise<void>;
}
