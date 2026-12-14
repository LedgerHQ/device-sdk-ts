import { bufferToHexaString } from "@ledgerhq/device-management-kit";
import { Just, Nothing } from "purify-ts";

import { type TypedData } from "@api/model/TypedData";
import { PrimitiveType } from "@internal/typed-data/model/Types";
import { DefaultTypedDataParserService } from "@internal/typed-data/service/DefaultTypedDataParserService";

import vectorFile from "./__fixtures__/eip712-v2-vectors.json";
import {
  buildEip712V2Schema,
  orderEip712V2Types,
} from "./Eip712V2SchemaBuilder";
import {
  buildEip712V2Values,
  encodeEip712V2Leaf,
} from "./Eip712V2ValuesBuilder";

/**
 * Golden vectors produced by the Ethereum app's own ragger test client over its
 * tests/functional/eip712_input_files corpus. The app's functional suite checks that
 * client against the reference EIP-712 digest, so matching it byte-for-byte is what
 * makes these payloads correct rather than merely well-formed.
 *
 */
type Vector = {
  name: string;
  data: TypedData;
  schema: string;
  values: string;
};

const { derivationPath, vectors } = vectorFile as unknown as {
  derivationPath: string;
  vectors: Vector[];
};

describe("EIP-712 V2 builders", () => {
  it("covers the app's whole typed-data corpus", () => {
    expect(vectors.length).toBeGreaterThanOrEqual(24);
  });

  describe.each(vectors)("$name", ({ data, schema, values }) => {
    // The parser resolves the declared types and appends EIP712Domain when the message
    // omits it, which is the struct map both payloads are built from.
    const parsed = new DefaultTypedDataParserService().parse(data);

    it("parses", () => {
      expect(parsed.isRight()).toBe(true);
    });

    it("encodes EIP712_SCHEMA exactly as the app's client does", () => {
      const types = orderEip712V2Types(parsed.unsafeCoerce().types, data.types);
      const built = buildEip712V2Schema(types);
      expect(built.isRight()).toBe(true);
      expect(bufferToHexaString(built.unsafeCoerce(), false)).toBe(schema);
    });

    it("encodes EIP712_VALUES exactly as the app's client does", () => {
      const types = orderEip712V2Types(parsed.unsafeCoerce().types, data.types);
      const built = buildEip712V2Values({
        types,
        primaryType: data.primaryType,
        derivationPath,
        domain: data.domain as Record<string, unknown>,
        message: data.message,
      });
      expect(built.isRight()).toBe(true);
      expect(bufferToHexaString(built.unsafeCoerce(), false)).toBe(values);
    });
  });
});

describe("encodeEip712V2Leaf", () => {
  it.each([
    [
      "a short bytes4 on the right",
      new PrimitiveType("bytes4", "bytes", Just(4)),
      "0x1234",
      "0x12340000",
    ],
    [
      "a short bytes32 on the right",
      new PrimitiveType("bytes32", "bytes", Just(32)),
      "0x01",
      `0x01${"00".repeat(31)}`,
    ],
    [
      "a short address on the left",
      new PrimitiveType("address", "address", Nothing),
      "0x01",
      `0x${"00".repeat(19)}01`,
    ],
  ])("should pad %s", (_, type, value, expected) => {
    expect(bufferToHexaString(encodeEip712V2Leaf(type, value))).toBe(expected);
  });

  it.each([
    [
      "a full-width bytes4",
      new PrimitiveType("bytes4", "bytes", Just(4)),
      "0x12345678",
    ],
    ["dynamic bytes", new PrimitiveType("bytes", "bytes", Nothing), "0x1234"],
  ])("should keep %s as it is", (_, type, value) => {
    expect(bufferToHexaString(encodeEip712V2Leaf(type, value))).toBe(value);
  });

  it("should refuse a bytesN wider than its type", () => {
    expect(() =>
      encodeEip712V2Leaf(
        new PrimitiveType("bytes4", "bytes", Just(4)),
        "0x0102030405",
      ),
    ).toThrow(/not encodable as bytes4/);
  });
});
