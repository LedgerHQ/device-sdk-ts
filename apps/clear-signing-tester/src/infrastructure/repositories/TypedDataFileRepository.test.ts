import { describe, expect, it } from "vitest";

import { type FileReader } from "@root/src/domain/adapters/FileReader";
import { type JsonParser } from "@root/src/domain/adapters/JsonParser";

import { TypedDataFileRepository } from "./TypedDataFileRepository";

const repositoryReading = (content: unknown) =>
  new TypedDataFileRepository(
    {
      readFileSync: () => JSON.stringify(content),
    } as unknown as FileReader,
    {
      parse: (raw: string) => JSON.parse(raw) as unknown,
    } as unknown as JsonParser,
  );

describe("TypedDataFileRepository", () => {
  // The same message reads differently through EIP-712 V1 and V2, so a case
  // pins its protocol by forbidding what only the other one shows.
  it("carries unexpectedTexts, so a case can assert a protocol is not used", () => {
    const repository = repositoryReading({
      cases: [
        {
          data: { primaryType: "Permit" },
          expectedTexts: ["Contract Authorize spending of tokens"],
          unexpectedTexts: ["Review typed message to"],
        },
      ],
    });

    const [input] = repository.readFromFile("permit.json");

    expect(input!.expectedTexts).toEqual([
      "Contract Authorize spending of tokens",
    ]);
    expect(input!.unexpectedTexts).toEqual(["Review typed message to"]);
  });
});
