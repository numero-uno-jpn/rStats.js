import { describe, expect, it } from "vitest";
import {
  BinaryFormatRangeError,
  BinaryFormatSyntaxError,
  isBinaryFormatError
} from "../../src/io/errors.js";

describe("structured binary format errors", () => {
  it("preserves native SyntaxError compatibility and structured location fields", () => {
    const error = new BinaryFormatSyntaxError("unexpected record", {
      format: "SAS XPORT V5",
      code: "UNEXPECTED_RECORD",
      offset: 240,
      section: "record-header",
      record: 4,
      variable: "score"
    });

    expect(error).toBeInstanceOf(SyntaxError);
    expect(error.name).toBe("BinaryFormatSyntaxError");
    expect(error).toMatchObject({
      format: "SAS XPORT V5",
      code: "UNEXPECTED_RECORD",
      offset: 240,
      section: "record-header",
      record: 4,
      variable: "score"
    });
    expect(isBinaryFormatError(error)).toBe(true);
  });

  it("preserves native RangeError compatibility", () => {
    const error = new BinaryFormatRangeError("truncated record", {
      format: "SAS XPORT V8",
      code: "TRUNCATED_RECORD",
      offset: 80,
      section: "member-header",
      record: 2
    });

    expect(error).toBeInstanceOf(RangeError);
    expect(error.name).toBe("BinaryFormatRangeError");
    expect(isBinaryFormatError(error)).toBe(true);
  });

  it("does not classify ordinary errors as binary-format errors", () => {
    expect(isBinaryFormatError(new SyntaxError("ordinary"))).toBe(false);
    expect(isBinaryFormatError(null)).toBe(false);
  });

  it("rejects invalid structured locations", () => {
    expect(() => new BinaryFormatSyntaxError("bad", {
      format: "X",
      code: "BAD_OFFSET",
      offset: -1
    })).toThrow(TypeError);
    expect(() => new BinaryFormatRangeError("bad", {
      format: "X",
      code: "BAD_RECORD",
      record: 0
    })).toThrow(TypeError);
  });
});
