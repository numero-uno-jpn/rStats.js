import { describe, expect, it } from "vitest";
import {
  BinaryReader,
  BinaryFormatRangeError,
  BinaryFormatSyntaxError,
  isBinaryFormatError,
  SpssSavCompressedStream,
  decodeIbmHexFloat,
  decompressSasRdc,
  decompressSasRle,
  decompressSpssZsavBlock,
  decompressSpssZsavData,
  readSas7bdat,
  readSpssPor,
  readSpssSav,
  readXlsx,
  readXptV5,
  readXptV8
} from "../../src/io/index.js";
import type { BinaryFormatErrorContext, BinaryFormatErrorDetails, IbmHexFloatErrorContext } from "../../src/io/index.js";

const publicFormatErrorContext: BinaryFormatErrorContext = {
  format: "SAS7BDAT",
  code: "INVALID_SIGNATURE",
  offset: 0,
  section: "file-header"
};
const publicFormatErrorDetails: BinaryFormatErrorDetails = {
  ...publicFormatErrorContext,
  name: "BinaryFormatSyntaxError"
};

const publicIbmErrorContext: IbmHexFloatErrorContext = {
  format: "SAS XPORT V5",
  offset: 80,
  section: "observation-data",
  record: 2,
  variable: "score"
};

describe("binary-only public entry point", () => {
  it("exports public numeric decoder context types", () => {
    expect(publicIbmErrorContext.format).toBe("SAS XPORT V5");
    expect(publicIbmErrorContext.offset).toBe(80);
  });

  it("exports structured error classes and context types", () => {
    const syntax = new BinaryFormatSyntaxError("invalid signature", publicFormatErrorContext);
    const range = new BinaryFormatRangeError("truncated input", {
      format: "SAS7BDAT",
      code: "TRUNCATED_INPUT",
      offset: 0
    });
    expect(syntax).toBeInstanceOf(SyntaxError);
    expect(range).toBeInstanceOf(RangeError);
    expect(isBinaryFormatError(syntax)).toBe(true);
    expect(isBinaryFormatError(range)).toBe(true);
    expect(publicFormatErrorDetails.name).toBe("BinaryFormatSyntaxError");
  });

  it("exports the supported binary readers and shared primitives", () => {
    for (const value of [
      BinaryReader,
      SpssSavCompressedStream,
      decodeIbmHexFloat,
      decompressSasRdc,
      decompressSasRle,
      decompressSpssZsavBlock,
      decompressSpssZsavData,
      readSas7bdat,
      readSpssPor,
      readSpssSav,
      readXlsx,
      readXptV5,
      readXptV8
    ]) {
      expect(typeof value).toBe("function");
    }
  });
});
