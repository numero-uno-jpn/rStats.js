import { describe, expect, it } from "vitest";
import { readXptV8 } from "../../src/io/sas-xpt-v8.js";
import { BinaryFormatRangeError, BinaryFormatSyntaxError } from "../../src/io/errors.js";

function record(text: string): Uint8Array {
  const bytes = new Uint8Array(80).fill(0x20);
  bytes.set(new TextEncoder().encode(text).subarray(0, 80));
  return bytes;
}

function makeDescriptor(name: string, label: string, position: number, length: number): Uint8Array {
  const bytes = new Uint8Array(140).fill(0x20);
  const view = new DataView(bytes.buffer);
  view.setUint16(0, 2, false);
  view.setUint16(4, length, false);
  bytes.set(new TextEncoder().encode(name.slice(0, 8).padEnd(8)), 8);
  bytes.set(new TextEncoder().encode(label.slice(0, 40).padEnd(40)), 16);
  view.setUint16(64, 0, false);
  view.setUint16(66, 0, false);
  view.setUint32(84, position, false);
  bytes.set(new TextEncoder().encode(name.padEnd(32).slice(0, 32)), 88);
  view.setUint16(120, new TextEncoder().encode(label).length, false);
  return bytes;
}

function makeV8File(variable: { name: string; label: string; length: number }, row: string, labelType: "V8" | "V9", format = "", informat = ""): Uint8Array {
  const descriptor = makeDescriptor(variable.name, variable.label, 0, variable.length);
  const namestr = record("HEADER RECORD*******NAMSTV8 HEADER RECORD!!!!!!!");
  namestr.set(new TextEncoder().encode("000001"), 52);
  const member = record("HEADER RECORD*******MEMBV8  HEADER RECORD!!!!!!!");
  member.set(new TextEncoder().encode("0140"), 74);
  const labelHeader = record(`HEADER RECORD*******LABEL${labelType} HEADER RECORD!!!!!!!`);
  labelHeader.set(new TextEncoder().encode("00001"), 48);
  const nameBytes = new TextEncoder().encode(variable.name);
  const labelBytes = new TextEncoder().encode(variable.label);
  const formatBytes = new TextEncoder().encode(format);
  const informatBytes = new TextEncoder().encode(informat);
  let labelEntry: Uint8Array;
  if (labelType === "V8") {
    labelEntry = new Uint8Array(6 + nameBytes.length + labelBytes.length);
    const view = new DataView(labelEntry.buffer);
    view.setUint16(0, 1, false);
    view.setUint16(2, nameBytes.length, false);
    view.setUint16(4, labelBytes.length, false);
    labelEntry.set(nameBytes, 6);
    labelEntry.set(labelBytes, 6 + nameBytes.length);
  } else {
    labelEntry = new Uint8Array(5 + nameBytes.length + labelBytes.length + formatBytes.length + informatBytes.length);
    labelEntry.set([1, nameBytes.length, labelBytes.length, formatBytes.length, informatBytes.length]);
    labelEntry.set(nameBytes, 5);
    labelEntry.set(labelBytes, 5 + nameBytes.length);
    labelEntry.set(formatBytes, 5 + nameBytes.length + labelBytes.length);
    labelEntry.set(informatBytes, 5 + nameBytes.length + labelBytes.length + formatBytes.length);
  }
  const labelPadded = new Uint8Array(Math.ceil(labelEntry.length / 80) * 80).fill(0x20);
  labelPadded.set(labelEntry);
  const dataPadded = new Uint8Array(80).fill(0x20);
  dataPadded.set(new TextEncoder().encode(row));
  const records = [
    record("HEADER RECORD*******LIBV8   HEADER RECORD!!!!!!!"),
    record("SAS     SASLIB 9.4 TEST"),
    record("05DEC26:12:00:00"),
    member,
    record("HEADER RECORD*******DSCPTV8 HEADER RECORD!!!!!!!"),
    record("SAS     TEST".padEnd(40) + "SASDATA "),
    record("05DEC26:12:00:00".padEnd(32) + "V8 fixture".padEnd(40) + "DATA    "),
    namestr,
    descriptor.subarray(0, 80),
    descriptor.subarray(80, 140),
    labelHeader,
    ...Array.from({ length: labelPadded.length / 80 }, (_, i) => labelPadded.subarray(i * 80, (i + 1) * 80)),
    record("HEADER RECORD*******OBSV8   HEADER RECORD!!!!!!!"),
    dataPadded
  ];
  const output = new Uint8Array(records.length * 80);
  records.forEach((item, i) => output.set(item, i * 80));
  return output;
}

describe("SAS XPORT V8 reader", () => {
  it("reads long variable names and labels from LABELV8", () => {
    const name = "long_variable_name";
    const label = "A long descriptive label that exceeds forty characters";
    const file = makeV8File({ name, label, length: 32 }, "A value".padEnd(32), "V8");
    const data = readXptV8(file, { rowCount: 1 });
    expect(data.names).toEqual([name]);
    expect(data.columns[name]).toEqual(["A value"]);
    expect(data.metadata.variables[0]?.label).toBe(label);
    expect(data.metadata.memberName).toBe("TEST");
  });

  it("reads long format descriptions from LABELV9", () => {
    const name = "long_variable_name";
    const label = "Label longer than forty characters for this variable";
    const file = makeV8File({ name, label, length: 32 }, "text".padEnd(32), "V9", "LONGFMTNAME.", "LONGIN.");
    const data = readXptV8(file, { rowCount: 1 });
    expect(data.metadata.variables[0]?.label).toBe(label);
    expect(data.metadata.variables[0]?.format).toBe("LONGFMTNAME.");
    expect(data.metadata.variables[0]?.informat).toBe("LONGIN.");
  });

  it("enforces input-byte and allocated-cell limits", () => {
    const file = makeV8File({ name: "value", label: "label", length: 16 }, "text".padEnd(16), "V8");
    expect(() => readXptV8(file, { rowCount: 1, maxDataBytes: file.length - 1 })).toThrow(/byte limit/);
    expect(() => readXptV8(file, { rowCount: 1, maxCells: 0 })).toThrow(/cell count exceeds limit/);
    expect(() => readXptV8(file, { rowCount: 1, maxDataBytes: -1 })).toThrow(TypeError);
    expect(() => readXptV8(file, { rowCount: 1, maxCells: -1 })).toThrow(TypeError);
  });


  it("reports structured LABELV8 index and padding errors", () => {
    const invalidIndex = makeV8File({ name: "long_variable_name", label: "A long descriptive label that exceeds forty characters", length: 32 }, "text".padEnd(32), "V8");
    const labelDataStart = 11 * 80;
    new DataView(invalidIndex.buffer, invalidIndex.byteOffset, invalidIndex.byteLength).setUint16(labelDataStart, 0, false);
    let indexError: unknown;
    try {
      readXptV8(invalidIndex, { rowCount: 1 });
    } catch (error) {
      indexError = error;
    }
    expect(indexError).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(indexError).toMatchObject({
      format: "SAS XPORT V8",
      code: "INVALID_LONG_LABEL_VARIABLE_INDEX",
      offset: labelDataStart,
      section: "long-label-data"
    });

    const badPadding = makeV8File({ name: "long_variable_name", label: "A long descriptive label that exceeds forty characters", length: 32 }, "text".padEnd(32), "V8");
    const nameLength = new TextEncoder().encode("long_variable_name").length;
    const labelLength = new TextEncoder().encode("A long descriptive label that exceeds forty characters").length;
    const paddingOffset = labelDataStart + 6 + nameLength + labelLength;
    badPadding[paddingOffset] = 0;
    let paddingError: unknown;
    try {
      readXptV8(badPadding, { rowCount: 1 });
    } catch (error) {
      paddingError = error;
    }
    expect(paddingError).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(paddingError).toMatchObject({
      format: "SAS XPORT V8",
      code: "NONBLANK_LONG_LABEL_PADDING",
      offset: paddingOffset,
      section: "long-label-padding"
    });
  });

  it("reports structured observation-data length and padding errors", () => {
    const file = makeV8File({ name: "value", label: "label", length: 16 }, "text".padEnd(16), "V8");
    let truncated: unknown;
    try {
      readXptV8(file, { rowCount: 6 });
    } catch (error) {
      truncated = error;
    }
    expect(truncated).toBeInstanceOf(BinaryFormatRangeError);
    expect(truncated).toMatchObject({
      format: "SAS XPORT V8",
      code: "TRUNCATED_OBSERVATION_DATA",
      offset: file.length,
      section: "observation-data"
    });

    let padding: unknown;
    try {
      readXptV8(file, { rowCount: 0 });
    } catch (error) {
      padding = error;
    }
    expect(padding).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(padding).toMatchObject({
      format: "SAS XPORT V8",
      code: "EXCESS_OBSERVATION_PADDING",
      offset: expect.any(Number),
      section: "observation-data"
    });
  });

  it("reports structured format and record context for invalid headers", () => {
    const file = makeV8File({ name: "value", label: "label", length: 16 }, "text".padEnd(16), "V8");
    file[0] = 0;
    let caught: unknown;
    try {
      readXptV8(file, { rowCount: 1 });
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(caught).toBeInstanceOf(SyntaxError);
    expect(caught).toMatchObject({
      format: "SAS XPORT V8",
      code: "UNEXPECTED_RECORD",
      offset: 0,
      section: "record-header",
      record: 1
    });
  });

  it("reports structured resource-limit context", () => {
    const file = makeV8File({ name: "value", label: "label", length: 16 }, "text".padEnd(16), "V8");
    let caught: unknown;
    try {
      readXptV8(file, { rowCount: 1, maxCells: 0 });
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(BinaryFormatRangeError);
    expect(caught).toBeInstanceOf(RangeError);
    expect(caught).toMatchObject({
      format: "SAS XPORT V8",
      code: "CELL_LIMIT",
      section: "observation-data"
    });
  });

  it("attaches variable context to malformed NAMESTR descriptors", () => {
    const file = makeV8File({ name: "value", label: "label", length: 16 }, "text".padEnd(16), "V8");
    new DataView(file.buffer, file.byteOffset, file.byteLength).setUint16(640, 3, false);
    let caught: unknown;
    try {
      readXptV8(file, { rowCount: 1 });
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(caught).toMatchObject({
      format: "SAS XPORT V8",
      code: "UNSUPPORTED_VARIABLE_TYPE",
      offset: 640,
      section: "namestr-descriptor",
      record: 9,
      variable: "1"
    });
  });

  it("rejects a V5 header and invalid row count", () => {
    const file = makeV8File({ name: "variable", label: "label", length: 16 }, "text".padEnd(16), "V8");
    const invalid = file.slice();
    invalid[20] = 0;
    expect(() => readXptV8(invalid, { rowCount: 1 })).toThrow(SyntaxError);
    expect(() => readXptV8(file, { rowCount: -1 })).toThrow(TypeError);
  });
});
