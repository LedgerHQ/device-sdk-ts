import { describe, expect, it } from "vitest";

import {
  PCZT_MAX_PACKET_SIZE,
  PCZT_P1,
  PCZT_P2,
} from "@internal/app-binder/command/utils/apduHeaderUtils";
import {
  outputExtension,
  pcztP1,
  pcztP2,
  serializeIronwoodActions,
  serializeIronwoodActionsIndexed,
  serializeOrchardActions,
  serializeOrchardActionsIndexed,
  serializePcztHeader,
  serializeTransparentInputs,
  serializeTransparentOutputs,
  serializeTransparentOutputsIndexed,
} from "@internal/app-binder/command/utils/pcztSerializer";
import {
  bytes,
  bytesToHex,
  hexToBytes,
  ORCHARD_ENC_CIPHERTEXT_SIZE,
  SAMPLE_GLOBAL,
  SAMPLE_GLOBAL_V6,
  SAMPLE_HEADER_HEX,
  SAMPLE_HEADER_HEX_V6,
  sampleIronwoodAction,
  sampleIronwoodBundle,
  sampleOrchardAction,
  sampleOrchardBundle,
  sampleTransparentInput,
  sampleTransparentOutput,
  UA_SHIELDED_VALUE_HEX,
  UA_TRANSPARENT_VALUE_HEX,
} from "@internal/app-binder/task/__fixtures__/pcztFixtures";
import { concatUint8Arrays } from "@internal/utils/concatUint8Arrays";

describe("pcztSerializer", () => {
  describe("serializePcztHeader", () => {
    it("serializes the header + globals byte-for-byte (little-endian)", () => {
      expect(bytesToHex(serializePcztHeader(SAMPLE_GLOBAL))).toBe(
        SAMPLE_HEADER_HEX,
      );
    });

    it("encodes an absent fallback_lock_time as a single 0x00 tag", () => {
      const hex = bytesToHex(
        serializePcztHeader({ ...SAMPLE_GLOBAL, fallbackLockTime: null }),
      );
      // ...consensus_branch_id, then 0x00 (absent), then expiry_height...
      expect(hex).toContain("b4d0d6c200" + "00000000");
    });

    it("encodes PCZT version 2 for V6 transactions", () => {
      expect(bytesToHex(serializePcztHeader(SAMPLE_GLOBAL_V6))).toBe(
        SAMPLE_HEADER_HEX_V6,
      );
    });
  });

  describe("serializeTransparentInputs", () => {
    it("emits only a CompactSize 0 count packet when empty", () => {
      const packets = serializeTransparentInputs([]);
      expect(packets).toHaveLength(1);
      expect(bytesToHex(packets[0]!)).toBe("00");
    });

    it("serializes one input: count, small fields, script, sighash+bip32", () => {
      const input = sampleTransparentInput();
      const packets = serializeTransparentInputs([input]);

      expect(packets).toHaveLength(4);
      expect(bytesToHex(packets[0]!)).toBe("01");

      // prevout(36) + sequence Option<u32>(present) + value u64 LE.
      const expectedSmall = concatUint8Arrays(
        bytes(32, 0x11),
        hexToBytes("00000000"), // prevout_index 0
        hexToBytes("01ffffffff"), // sequence present, 0xffffffff
        hexToBytes("e803000000000000"), // value 1000 LE
      );
      expect(bytesToHex(packets[1]!)).toBe(bytesToHex(expectedSmall));

      // script packet: CompactSize length + scriptPubKey (25 bytes -> 0x19).
      expect(bytesToHex(packets[2]!)).toBe(
        "19" + bytesToHex(input.scriptPubKey),
      );

      // sighash(0x01) + bip32: count(1) + pubkey[33] + fingerprint[32] + path.
      const deriv = packets[3]!;
      expect(deriv[0]).toBe(0x01); // sighash_type SIGHASH_ALL
      expect(deriv[1]).toBe(0x01); // bip32 entry count
      expect(bytesToHex(deriv.subarray(2, 35))).toBe(
        bytesToHex(bytes(33, 0x02)),
      );
      // path "44'/133'/0'/0/0": len 5, then BE u32 components.
      expect(bytesToHex(deriv.subarray(67))).toBe(
        "05" + "8000002c" + "80000085" + "80000000" + "00000000" + "00000000",
      );
    });
  });

  describe("serializeTransparentOutputs", () => {
    it("emits only a CompactSize 0 count packet when empty", () => {
      const packets = serializeTransparentOutputs([]);
      expect(packets).toHaveLength(1);
      expect(bytesToHex(packets[0]!)).toBe("00");
    });

    it("serializes one output: count, value, script, empty bip32", () => {
      const output = sampleTransparentOutput();
      const packets = serializeTransparentOutputs([output]);

      expect(packets).toHaveLength(4);
      expect(bytesToHex(packets[0]!)).toBe("01");
      expect(bytesToHex(packets[1]!)).toBe("8403000000000000"); // value 900 LE
      expect(bytesToHex(packets[2]!)).toBe(
        "19" + bytesToHex(output.scriptPubKey),
      );
      expect(bytesToHex(packets[3]!)).toBe("00"); // bip32 entry count 0 (no derivation)
    });
  });

  describe("serializeOrchardActions", () => {
    it("emits only a CompactSize 0 count packet when empty", () => {
      const packets = serializeOrchardActions({
        actions: [],
        flags: 0,
        valueBalance: 0n,
        anchor: bytes(32, 0x00),
      });
      expect(packets).toHaveLength(1);
      expect(bytesToHex(packets[0]!)).toBe("00");
    });

    it("serializes one action with the full packet sequence + trailer", () => {
      const packets = serializeOrchardActions(sampleOrchardBundle());

      // count + [spend, zip32, outputSmall, enc x3, out, metadata] + trailer.
      expect(packets).toHaveLength(10);
      expect(bytesToHex(packets[0]!)).toBe("01");

      // spend small fields: cv|nullifier|rk|recipient|value8|rho|rseed|alpha.
      const spend = packets[1]!;
      expect(spend).toHaveLength(32 * 3 + 43 + 8 + 32 * 3);
      expect(spend[32 * 3 + 43]).toBe(0x05); // spend_value first LE byte

      // zip32: fingerprint[32] + path("44'/133'/0'": len 3 + 3 BE u32).
      expect(bytesToHex(packets[2]!)).toBe(
        bytesToHex(bytes(32, 0x00)) +
          "03" +
          "8000002c" +
          "80000085" +
          "80000000",
      );

      // every emitted packet stays within the APDU payload cap.
      packets.forEach((packet) => {
        expect(packet.length).toBeLessThanOrEqual(PCZT_MAX_PACKET_SIZE);
      });
    });

    it("splits a large enc_ciphertext across multiple <=255B packets", () => {
      const packets = serializeOrchardActions(sampleOrchardBundle());
      // enc field occupies packets[4..6] (CompactSize 580 + 580 bytes = 583).
      const encField = concatUint8Arrays(packets[4]!, packets[5]!, packets[6]!);
      // strip the 3-byte CompactSize prefix (0xfd + u16 LE).
      expect(bytesToHex(encField.subarray(0, 3))).toBe("fd4402");
      expect(encField.length - 3).toBe(ORCHARD_ENC_CIPHERTEXT_SIZE);
      expect(bytesToHex(encField.subarray(3))).toBe(
        bytesToHex(bytes(ORCHARD_ENC_CIPHERTEXT_SIZE, 0xaa)),
      );
    });

    it("encodes a negative value_balance with the sign flag set", () => {
      const packets = serializeOrchardActions({
        ...sampleOrchardBundle(),
        valueBalance: -7n,
      });
      const trailer = packets[packets.length - 1]!;
      // flags(1) + |value_sum| u64 LE + sign(1) + anchor[32].
      expect(trailer[0]).toBe(0x02); // flags
      expect(trailer[1]).toBe(0x07); // |−7| first LE byte
      expect(trailer[9]).toBe(0x01); // negative sign flag
    });
  });

  describe("serializeIronwoodActions", () => {
    it("emits only a CompactSize 0 count packet when called with zero actions", () => {
      const packets = serializeIronwoodActions({
        actions: [],
        flags: 0,
        valueBalance: 0n,
        anchor: bytes(32, 0x00),
      });
      expect(packets).toHaveLength(1);
      expect(bytesToHex(packets[0]!)).toBe("00");
    });

    it("serializes one action: verifies count, spend, zip32, cmx+ephemeral, enc, out, metadata, and trailer", () => {
      const packets = serializeIronwoodActions(sampleIronwoodBundle());

      // count + [spend, zip32, cmx+ephemeral, enc x3, out, metadata] + trailer.
      expect(packets).toHaveLength(10);
      expect(bytesToHex(packets[0]!)).toBe("01");

      // spend small fields: cv|nullifier|rk|recipient|value8|rho|rseed|alpha.
      const spend = packets[1]!;
      expect(spend).toHaveLength(32 * 3 + 43 + 8 + 32 * 3);
      // cvNet fills with 0x11 — first byte of spend packet.
      expect(spend[0]).toBe(0x11);
      // spendValue = 5n: first LE byte at offset 32*3+43.
      expect(spend[32 * 3 + 43]).toBe(0x05);

      // zip32: fingerprint[32] + path("44'/133'/0'": len 3 + 3 BE u32).
      expect(bytesToHex(packets[2]!)).toBe(
        bytesToHex(bytes(32, 0x00)) +
          "03" +
          "8000002c" +
          "80000085" +
          "80000000",
      );

      // cmx[32] + ephemeralKey[32] packet.
      expect(packets[3]!).toHaveLength(64);
      expect(packets[3]![0]).toBe(0x18); // cmx fill byte

      // enc ciphertext split across 3 packets — verify CompactSize prefix.
      const encField = concatUint8Arrays(packets[4]!, packets[5]!, packets[6]!);
      expect(bytesToHex(encField.subarray(0, 3))).toBe("fd4402"); // CompactSize 580
      expect(encField.length - 3).toBe(ORCHARD_ENC_CIPHERTEXT_SIZE);

      // out ciphertext in one packet (80 bytes + 1-byte CompactSize = 81).
      expect(packets[7]![0]).toBe(0x50); // CompactSize 80
      expect(packets[7]!).toHaveLength(81);

      // metadata packet: recipient[43] + value u64 LE + rseed[32] + rcv[32] + notePlaintextVersion u8.
      const meta = packets[8]!;
      expect(meta[0]).toBe(0x1a); // recipient fill byte
      expect(meta).toHaveLength(43 + 8 + 32 + 32 + 1); // +1 for notePlaintextVersion
      expect(meta[43 + 8 + 32 + 32]).toBe(0x03); // notePlaintextVersion

      // trailer: flags(1) + |valueBalance| u64 LE + sign(1) + anchor[32].
      const trailer = packets[9]!;
      expect(trailer[0]).toBe(0x02); // flags
      expect(trailer[1]).toBe(0x00); // valueBalance 0 first LE byte
      expect(trailer[9]).toBe(0x00); // sign: non-negative
      expect(trailer[10]).toBe(0x1d); // anchor fill byte

      // every emitted packet stays within the APDU payload cap.
      packets.forEach((packet) => {
        expect(packet.length).toBeLessThanOrEqual(PCZT_MAX_PACKET_SIZE);
      });
    });

    it("all packets are at most PCZT_MAX_PACKET_SIZE bytes", () => {
      const packets = serializeIronwoodActions(sampleIronwoodBundle());
      packets.forEach((packet) => {
        expect(packet.length).toBeLessThanOrEqual(PCZT_MAX_PACKET_SIZE);
      });
    });
  });

  describe("user address receivers extension", () => {
    const shielded = hexToBytes(UA_SHIELDED_VALUE_HEX);
    const transparent = hexToBytes(UA_TRANSPARENT_VALUE_HEX);

    it("outputExtension writes tag, length, value", () => {
      expect(bytesToHex(outputExtension(0x02, Uint8Array.of(0xaa, 0xbb)))).toBe(
        "0202aabb",
      );
      expect(bytesToHex(outputExtension(0x02, new Uint8Array()))).toBe("0200");
    });

    it("appends 02 41 <P2PKH + Sapling> to an Orchard metadata packet, after rcv", () => {
      const base = serializeOrchardActionsIndexed(sampleOrchardBundle());
      const tagged = serializeOrchardActionsIndexed(sampleOrchardBundle(), {
        userAddresses: [shielded],
      });
      const meta = base.lastPacketIndices[0]!;
      expect(base.packets[meta]!.length).toBe(115);
      expect(bytesToHex(tagged.packets[meta]!)).toBe(
        bytesToHex(base.packets[meta]!) + "0241" + UA_SHIELDED_VALUE_HEX,
      );
      expect(shielded.length).toBe(0x41);
    });

    it("appends 02 00 for an Orchard-only address (empty list)", () => {
      const base = serializeOrchardActionsIndexed(sampleOrchardBundle());
      const tagged = serializeOrchardActionsIndexed(sampleOrchardBundle(), {
        userAddresses: [new Uint8Array()],
      });
      const meta = base.lastPacketIndices[0]!;
      expect(bytesToHex(tagged.packets[meta]!)).toBe(
        bytesToHex(base.packets[meta]!) + "0200",
      );
    });

    it("leaves every other Orchard packet unchanged", () => {
      const base = serializeOrchardActions(sampleOrchardBundle());
      const tagged = serializeOrchardActions(sampleOrchardBundle(), {
        userAddresses: [shielded],
      });
      expect(tagged).toHaveLength(base.length);
      const meta = serializeOrchardActionsIndexed(sampleOrchardBundle())
        .lastPacketIndices[0]!;
      tagged.forEach((packet, i) => {
        if (i !== meta) {
          expect(bytesToHex(packet)).toBe(bytesToHex(base[i]!));
        }
      });
    });

    it("puts the Ironwood extension strictly after notePlaintextVersion", () => {
      const base = serializeIronwoodActionsIndexed(sampleIronwoodBundle());
      const tagged = serializeIronwoodActionsIndexed(sampleIronwoodBundle(), {
        userAddresses: [shielded],
      });
      const meta = base.lastPacketIndices[0]!;
      expect(base.packets[meta]!.length).toBe(116);
      expect(base.packets[meta]![115]).toBe(0x03);
      expect(bytesToHex(tagged.packets[meta]!)).toBe(
        bytesToHex(base.packets[meta]!) + "0241" + UA_SHIELDED_VALUE_HEX,
      );
      expect(
        bytesToHex(
          serializeIronwoodActions(sampleIronwoodBundle(), {
            userAddresses: [shielded],
          })[meta]!,
        ),
      ).toBe(bytesToHex(tagged.packets[meta]!));
    });

    it("appends 00 02 58 <Sapling + Orchard> to a transparent output's derivation packet", () => {
      const outputs = [sampleTransparentOutput()];
      const base = serializeTransparentOutputsIndexed(outputs);
      const tagged = serializeTransparentOutputsIndexed(outputs, [transparent]);
      const last = tagged.lastPacketIndices[0]!;
      expect(last).toBe(base.packets.length - 1);
      expect(tagged.packets[last]!.length).toBe(91);
      expect(bytesToHex(tagged.packets[last]!)).toBe(
        "00" + "0258" + UA_TRANSPARENT_VALUE_HEX,
      );
      expect(
        bytesToHex(serializeTransparentOutputs(outputs, [transparent])[last]!),
      ).toBe(bytesToHex(tagged.packets[last]!));
    });

    it("only changes the outputs that carry a list in a mixed bundle", () => {
      const outputs = [
        sampleTransparentOutput(),
        sampleTransparentOutput(),
        sampleTransparentOutput(),
      ];
      const base = serializeTransparentOutputsIndexed(outputs);
      const tagged = serializeTransparentOutputsIndexed(outputs, [
        undefined,
        transparent,
        undefined,
      ]);
      expect(tagged.lastPacketIndices).toEqual(base.lastPacketIndices);
      tagged.packets.forEach((packet, i) => {
        if (i === tagged.lastPacketIndices[1]) {
          expect(packet.length).toBe(91);
        } else {
          expect(bytesToHex(packet)).toBe(bytesToHex(base.packets[i]!));
        }
      });
    });

    it("indexes the last packet of each action with a split enc_ciphertext", () => {
      const bundle = {
        ...sampleOrchardBundle(),
        actions: [sampleOrchardAction(), sampleOrchardAction()],
      };
      const { packets, lastPacketIndices } =
        serializeOrchardActionsIndexed(bundle);
      // count + 2 actions of (spend, zip32, cmx/epk, 3 enc, 1 out, metadata = 8 packets) + trailer
      expect(packets).toHaveLength(1 + 2 * 8 + 1);
      expect(lastPacketIndices).toEqual([8, 16]);
      lastPacketIndices.forEach((i) => expect(packets[i]!.length).toBe(115));
    });

    it("returns no index for an empty bundle", () => {
      expect(
        serializeOrchardActionsIndexed({
          ...sampleOrchardBundle(),
          actions: [],
        }).lastPacketIndices,
      ).toEqual([]);
    });
  });

  describe("output account declaration", () => {
    const orchardMeta =
      "0a".repeat(43) + // recipient
      "0500000000000000" + // value 5 LE
      "0b".repeat(32) + // rseed
      "0c".repeat(32); // rcv
    const ironwoodMeta =
      "1a".repeat(43) +
      "0500000000000000" +
      "1b".repeat(32) +
      "1c".repeat(32) +
      "03"; // notePlaintextVersion
    const METADATA = 8;

    const orchardBundleOf = (n: number) => ({
      ...sampleOrchardBundle(),
      actions: Array.from({ length: n }, () => sampleOrchardAction()),
    });

    it("appends tag 01, length 04 and the LE account after rcv on Orchard", () => {
      const declared = serializeOrchardActions(sampleOrchardBundle(), {
        accounts: [1],
      });
      const undeclared = serializeOrchardActions(sampleOrchardBundle());

      expect(declared[METADATA]).toHaveLength(121);
      expect(bytesToHex(declared[METADATA]!)).toBe(
        orchardMeta + "0104" + "01000000",
      );
      declared.forEach((packet, index) => {
        if (index !== METADATA) {
          expect(bytesToHex(packet)).toBe(bytesToHex(undeclared[index]!));
        }
      });
    });

    it("appends the entry strictly after notePlaintextVersion on Ironwood", () => {
      const declared = serializeIronwoodActions(sampleIronwoodBundle(), {
        accounts: [2],
      });

      expect(declared[METADATA]).toHaveLength(122);
      expect(bytesToHex(declared[METADATA]!)).toBe(
        ironwoodMeta + "0104" + "02000000",
      );
    });

    it("encodes account 100 as 64000000", () => {
      const declared = serializeOrchardActions(sampleOrchardBundle(), {
        accounts: [100],
      });
      expect(bytesToHex(declared[METADATA]!)).toBe(
        orchardMeta + "0104" + "64000000",
      );
    });

    it("extends only the declared actions of a mixed bundle", () => {
      const packets = serializeOrchardActions(orchardBundleOf(2), {
        accounts: [undefined, 3],
      });
      const indices = serializeOrchardActionsIndexed(
        orchardBundleOf(2),
      ).lastPacketIndices;

      expect(packets[indices[0]!]).toHaveLength(115);
      expect(bytesToHex(packets[indices[1]!]!)).toBe(
        orchardMeta + "0104" + "03000000",
      );
    });

    it("leaves the bytes unchanged when no account is declared", () => {
      expect(
        serializeOrchardActions(sampleOrchardBundle(), {
          accounts: [undefined],
        }).map(bytesToHex),
      ).toEqual(serializeOrchardActions(sampleOrchardBundle()).map(bytesToHex));
      expect(
        serializeIronwoodActions(sampleIronwoodBundle(), {
          accounts: [undefined],
        })[METADATA],
      ).toHaveLength(116);
      expect(sampleIronwoodAction().notePlaintextVersion).toBe(3);
    });

    it("ignores the public outputZip32Derivation field unless the account is passed", () => {
      const bundle = {
        ...sampleOrchardBundle(),
        actions: [
          {
            ...sampleOrchardAction(),
            outputZip32Derivation: { path: "32'/133'/1'" },
          },
        ],
      };
      expect(serializeOrchardActions(bundle)[METADATA]).toHaveLength(115);
    });

    it("returns the metadata packet index of each action with a split enc_ciphertext", () => {
      expect(
        serializeOrchardActionsIndexed(orchardBundleOf(0)).lastPacketIndices,
      ).toEqual([]);
      // count, then 8 packets per action (spend, zip32, cmx, enc x3, out, metadata).
      expect(
        serializeOrchardActionsIndexed(orchardBundleOf(1)).lastPacketIndices,
      ).toEqual([8]);
      expect(
        serializeOrchardActionsIndexed(orchardBundleOf(2)).lastPacketIndices,
      ).toEqual([8, 16]);
    });
  });

  describe("output extensions on one action", () => {
    it("writes tag 01 then tag 02 when an action has both an account and a receiver list", () => {
      const meta = serializeOrchardActionsIndexed(sampleOrchardBundle())
        .lastPacketIndices[0]!;
      const both = serializeOrchardActions(sampleOrchardBundle(), {
        accounts: [1],
        userAddresses: [hexToBytes(UA_SHIELDED_VALUE_HEX)],
      });
      const accountOnly = serializeOrchardActions(sampleOrchardBundle(), {
        accounts: [1],
      });
      expect(bytesToHex(both[meta]!)).toBe(
        bytesToHex(accountOnly[meta]!) + "0241" + UA_SHIELDED_VALUE_HEX,
      );
      expect(both.filter((_, index) => index !== meta).map(bytesToHex)).toEqual(
        accountOnly.filter((_, index) => index !== meta).map(bytesToHex),
      );
    });

    it("writes both tags on an Ironwood action, after the note plaintext version", () => {
      const meta = serializeIronwoodActionsIndexed(sampleIronwoodBundle())
        .lastPacketIndices[0]!;
      const plain = serializeIronwoodActions(sampleIronwoodBundle());
      const both = serializeIronwoodActions(sampleIronwoodBundle(), {
        accounts: [2],
        userAddresses: [new Uint8Array()],
      });
      expect(bytesToHex(both[meta]!)).toBe(
        bytesToHex(plain[meta]!) + "010402000000" + "0200",
      );
    });

    it("puts each extension on its own action in a mixed bundle", () => {
      const bundle = {
        ...sampleOrchardBundle(),
        actions: [sampleOrchardAction(), sampleOrchardAction()],
      };
      const { packets, lastPacketIndices } = serializeOrchardActionsIndexed(
        bundle,
        {
          accounts: [2, undefined],
          userAddresses: [undefined, hexToBytes(UA_SHIELDED_VALUE_HEX)],
        },
      );
      expect(
        bytesToHex(packets[lastPacketIndices[0]!]!).endsWith("010402000000"),
      ).toBe(true);
      expect(
        bytesToHex(packets[lastPacketIndices[1]!]!).endsWith(
          "0241" + UA_SHIELDED_VALUE_HEX,
        ),
      ).toBe(true);
    });
  });

  describe("framing", () => {
    it("pcztP1 marks first / continuation / last packets", () => {
      expect(pcztP1(0, 1)).toBe(PCZT_P1.FIRST);
      expect(pcztP1(0, 3)).toBe(PCZT_P1.FIRST);
      expect(pcztP1(1, 3)).toBe(PCZT_P1.NEXT);
      expect(pcztP1(2, 3)).toBe(PCZT_P1.LAST);
    });

    it("pcztP2 sets FINISHED only on the final packet when requested", () => {
      expect(pcztP2(2, 3, true)).toBe(PCZT_P2.FINISHED);
      expect(pcztP2(1, 3, true)).toBe(PCZT_P2.CONTINUE);
      expect(pcztP2(2, 3, false)).toBe(PCZT_P2.CONTINUE);
    });
  });
});
