import { describe, expect, it } from "vitest";
import { readXptV5 } from "../../src/io/sas-xpt-v5.js";
import { BinaryFormatRangeError, BinaryFormatSyntaxError } from "../../src/io/errors.js";

interface FixtureVariable {
  name: string;
  type: 1 | 2;
  length: number;
  position: number;
  label?: string;
  format?: string;
}

function record(text: string): Uint8Array {
  const bytes = new Uint8Array(80).fill(0x20);
  bytes.set(new TextEncoder().encode(text).subarray(0, 80));
  return bytes;
}

function descriptor(variable: FixtureVariable): Uint8Array {
  const bytes = new Uint8Array(140).fill(0x20);
  const view = new DataView(bytes.buffer);
  view.setUint16(0, variable.type, false);
  view.setUint16(4, variable.length, false);
  bytes.set(new TextEncoder().encode(variable.name.padEnd(8).slice(0, 8)), 8);
  bytes.set(new TextEncoder().encode((variable.label ?? "").padEnd(40).slice(0, 40)), 16);
  bytes.set(new TextEncoder().encode((variable.format ?? "").padEnd(8).slice(0, 8)), 56);
  view.setUint16(64, 0, false);
  view.setUint16(66, 0, false);
  view.setUint32(84, variable.position, false);
  return bytes;
}

function xptFixture(variables: FixtureVariable[], dataBytes: Uint8Array): Uint8Array {
  const descriptors = new Uint8Array(Math.ceil((variables.length * 140) / 80) * 80).fill(0x20);
  variables.forEach((variable, i) => descriptors.set(descriptor(variable), i * 140));
  const namestr = record("HEADER RECORD*******NAMESTR HEADER RECORD!!!!!!!");
  namestr.set(new TextEncoder().encode(String(variables.length).padStart(4, "0")), 54);
  const member = record("HEADER RECORD*******MEMBER  HEADER RECORD!!!!!!!");
  member.set(new TextEncoder().encode("0140"), 74);
  const data = new Uint8Array(Math.ceil(dataBytes.length / 80) * 80).fill(0x20);
  data.set(dataBytes);
  const records = [
    record("HEADER RECORD*******LIBRARY HEADER RECORD!!!!!!!"),
    record("SAS     SASLIB 6.06 TEST"),
    record("05DEC26:12:00:00"),
    member,
    record("HEADER RECORD*******DSCRPTR HEADER RECORD!!!!!!!"),
    record("SAS     TEST    SASDATA 6.06 TEST"),
    record("05DEC26:12:00:00".padEnd(32) + "Fixture label".padEnd(40) + "DATA    "),
    namestr,
    ...Array.from({ length: descriptors.length / 80 }, (_, i) => descriptors.subarray(i * 80, (i + 1) * 80)),
    record("HEADER RECORD*******OBS     HEADER RECORD!!!!!!!"),
    ...Array.from({ length: data.length / 80 }, (_, i) => data.subarray(i * 80, (i + 1) * 80))
  ];
  const output = new Uint8Array(records.length * 80);
  records.forEach((item, i) => output.set(item, i * 80));
  return output;
}

describe("SAS XPORT V5 reader", () => {
  it("reads numeric and character columns when row count is supplied", () => {
    const rows = new Uint8Array(32);
    rows.set([0x41, 0x10, 0, 0, 0, 0, 0, 0], 0);
    rows.set(new TextEncoder().encode("A       "), 8);
    rows.set([0xc1, 0x10, 0, 0, 0, 0, 0, 0], 16);
    rows.set(new TextEncoder().encode("B       "), 24);
    const file = xptFixture([
      { name: "score", type: 1, length: 8, position: 0, label: "Score" },
      { name: "group", type: 2, length: 8, position: 8, label: "Group" }
    ], rows);
    const data = readXptV5(file, { rowCount: 2 });
    expect(data.names).toEqual(["score", "group"]);
    expect(data.columns.score).toEqual([1, -1]);
    expect(data.columns.group).toEqual(["A", "B"]);
    expect(data.metadata.variables[0]?.label).toBe("Score");
    expect(data.metadata.memberLabel).toBe("Fixture label");
  });

  it("preserves special numeric missing codes in metadata", () => {
    const rows = new Uint8Array(8);
    rows.set([0x41, 0, 0, 0, 0, 0, 0, 0]);
    const file = xptFixture([{ name: "value", type: 1, length: 8, position: 0 }], rows);
    const data = readXptV5(file, { rowCount: 1 });
    expect(data.columns.value).toEqual([null]);
    expect(data.metadata.missingValues.value).toEqual([{ row: 0, code: "A" }]);
  });

  it("infers row count only when the 80-byte padding is unambiguous", () => {
    const rows = new Uint8Array(100).fill(0x20);
    rows.fill(0x41, 0, 100);
    const file = xptFixture([{ name: "text", type: 2, length: 100, position: 0 }], rows);
    const data = readXptV5(file);
    expect(data.nrow).toBe(1);
    expect(data.columns.text).toEqual(["A".repeat(100)]);
  });

  it("requires rowCount when blank record padding is ambiguous", () => {
    const rows = new Uint8Array(8);
    rows.set([0x41, 0x10, 0, 0, 0, 0, 0, 0]);
    const file = xptFixture([{ name: "value", type: 1, length: 8, position: 0 }], rows);
    expect(() => readXptV5(file)).toThrow(/pass options.rowCount/);
  });

  it("enforces input-byte and allocated-cell limits", () => {
    const file = xptFixture([{ name: "value", type: 1, length: 8, position: 0 }], new Uint8Array(8));
    expect(() => readXptV5(file, { rowCount: 1, maxDataBytes: file.length - 1 })).toThrow(/byte limit/);
    expect(() => readXptV5(file, { rowCount: 1, maxCells: 0 })).toThrow(/cell count exceeds limit/);
    expect(() => readXptV5(file, { rowCount: 1, maxDataBytes: -1 })).toThrow(TypeError);
    expect(() => readXptV5(file, { rowCount: 1, maxCells: -1 })).toThrow(TypeError);
  });


  it("reports structured observation-data length and padding errors", () => {
    const file = xptFixture([{ name: "value", type: 1, length: 8, position: 0 }], new Uint8Array(8));
    let truncated: unknown;
    try {
      readXptV5(file, { rowCount: 11 });
    } catch (error) {
      truncated = error;
    }
    expect(truncated).toBeInstanceOf(BinaryFormatRangeError);
    expect(truncated).toMatchObject({
      format: "SAS XPORT V5",
      code: "TRUNCATED_OBSERVATION_DATA",
      offset: file.length,
      section: "observation-data"
    });

    let padding: unknown;
    try {
      readXptV5(file, { rowCount: 0 });
    } catch (error) {
      padding = error;
    }
    expect(padding).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(padding).toMatchObject({
      format: "SAS XPORT V5",
      code: "EXCESS_OBSERVATION_PADDING",
      offset: expect.any(Number),
      section: "observation-data"
    });
  });

  it("reports structured format and record context for invalid headers", () => {
    const file = xptFixture([{ name: "value", type: 1, length: 8, position: 0 }], new Uint8Array(8));
    file[0] = 0;
    let caught: unknown;
    try {
      readXptV5(file, { rowCount: 1 });
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(caught).toBeInstanceOf(SyntaxError);
    expect(caught).toMatchObject({
      format: "SAS XPORT V5",
      code: "UNEXPECTED_RECORD",
      offset: 0,
      section: "record-header",
      record: 1
    });
  });

  it("reports structured resource-limit context", () => {
    const file = xptFixture([{ name: "value", type: 1, length: 8, position: 0 }], new Uint8Array(8));
    let caught: unknown;
    try {
      readXptV5(file, { rowCount: 1, maxCells: 0 });
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(BinaryFormatRangeError);
    expect(caught).toBeInstanceOf(RangeError);
    expect(caught).toMatchObject({
      format: "SAS XPORT V5",
      code: "CELL_LIMIT",
      section: "observation-data"
    });
  });

  it("attaches variable context to malformed NAMESTR descriptors", () => {
    const file = xptFixture([{ name: "value", type: 1, length: 8, position: 0 }], new Uint8Array(8));
    new DataView(file.buffer, file.byteOffset, file.byteLength).setUint16(640, 3, false);
    let caught: unknown;
    try {
      readXptV5(file, { rowCount: 1 });
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(BinaryFormatSyntaxError);
    expect(caught).toMatchObject({
      format: "SAS XPORT V5",
      code: "UNSUPPORTED_VARIABLE_TYPE",
      offset: 640,
      section: "namestr-descriptor",
      record: 9,
      variable: "1"
    });
  });

  it("rejects invalid headers and row counts", () => {
    const file = xptFixture([{ name: "value", type: 1, length: 8, position: 0 }], new Uint8Array(8));
    const invalid = file.slice();
    invalid[0] = 0;
    expect(() => readXptV5(invalid, { rowCount: 1 })).toThrow(SyntaxError);
    expect(() => readXptV5(file, { rowCount: -1 })).toThrow(TypeError);
  });
});
