export type Fingerprint = Uint8Array;

export type NewMember = {
  name: string;
  authPublicKey: Uint8Array;
  agrePublicKey: Uint8Array;
  permissions: number;
};

export type Member = {
  name: string;
  authFingerprint: Fingerprint;
  permissions: number;
};
