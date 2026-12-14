import { type TypedData } from "@ledgerhq/device-signer-kit-ethereum";
import { inject, injectable } from "inversify";

import { TYPES } from "@root/src/di/types";
import { type FileReader } from "@root/src/domain/adapters/FileReader";
import { type JsonParser } from "@root/src/domain/adapters/JsonParser";
import { SignableInputKind } from "@root/src/domain/models/SignableInputKind";
import { type TypedDataInput } from "@root/src/domain/models/TypedDataInput";
import { type DataFileRepository } from "@root/src/domain/repositories/DataFileRepository";
import { scenarioCases } from "@root/src/infrastructure/repositories/scenarioCases";

/**
 * Raw typed data structure from JSON file
 */
type RawTypedDataData = {
  data: TypedData;
  description?: string;
  expectedTexts?: string[];
  unexpectedTexts?: string[];
};

/**
 * File-based implementation of DataFileRepository for TypedDataInput
 * Reads typed data from JSON files using FileReader
 */
@injectable()
export class TypedDataFileRepository
  implements DataFileRepository<TypedDataInput>
{
  constructor(
    @inject(TYPES.FileReader)
    private readonly fileReader: FileReader,
    @inject(TYPES.JsonParser)
    private readonly jsonParser: JsonParser,
  ) {}

  /**
   * Read and parse typed data from a JSON file
   * @param filePath - Path to the JSON file containing typed data
   * @returns TypedDataInput[] - Array of parsed TypedDataInput objects
   * @throws Error if file doesn't exist, is not readable, or contains invalid data
   */
  readFromFile(filePath: string): TypedDataInput[] {
    const fileContent = this.fileReader.readFileSync(filePath);

    const rawTypedDataArray = scenarioCases<RawTypedDataData>(
      this.jsonParser.parse<unknown>(fileContent),
      filePath,
    );

    return rawTypedDataArray.map((rawTypedData, index) =>
      this.mapToInternalTypedData(rawTypedData, index),
    );
  }

  /**
   * Map raw typed data to TypedDataInput domain model
   * @param rawTypedData - Raw typed data from JSON
   * @param index - Index of the typed data in the array (for error reporting)
   * @returns TypedDataInput - Domain model typed data
   * @throws Error if required fields are missing
   */
  private mapToInternalTypedData(
    rawTypedData: RawTypedDataData,
    index: number,
  ): TypedDataInput {
    if (!rawTypedData.data) {
      throw new Error(
        `Typed data at index ${index} is missing required field 'data'`,
      );
    }

    return {
      kind: SignableInputKind.TypedData,
      data: JSON.stringify(rawTypedData.data),
      description: rawTypedData.description || `Typed data ${index + 1}`,
      expectedTexts: rawTypedData.expectedTexts,
      unexpectedTexts: rawTypedData.unexpectedTexts,
    };
  }
}
