// What the comparisons with haven and readxl do not reach: `dates: "iso"` (no counterpart in R), the errors of the
// options, asFactor's choice of columns, and the inputs the readers take (ArrayBuffer, typed arrays, DataView).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { asFactor, excelSheets, readPor, readSas, readSav, readXlsx, readXpt } from "../../src/entries/io.js";

const file = (p: string) => readFileSync(new URL(`../fixtures/io/${p}`, import.meta.url));

describe("dates as ISO strings", () => {
  it("readSav, readXpt, readSas: Date, POSIXct and hms columns", () => {
    for (const r of [readSav(file("haven/basic.sav"), { dates: "iso" }), readXpt(file("haven/basic-v8.xpt"), { dates: "iso" }),
      readSas(file("haven/basic.sas7bdat"), { dates: "iso" })]) {
      expect(r.data.day).toEqual(["2026-12-07", "1960-01-01", "1959-12-31", "1582-10-15", null, "2100-02-28"]);
      expect(r.data.stamp).toEqual(["2026-12-07T12:34:56.25Z", "1970-01-01T00:00:00Z", "1959-12-31T23:59:59Z",
        "2000-02-29T00:00:01Z", null, "2038-01-19T03:14:08Z"]);
      expect(r.data.clock).toEqual(["00:00:00", "12:34:56.5", "23:59:59", "30:00:00", null, "00:00:01"]);
      expect(r.variables.find((v) => v.name === "day")!.type).toBe("date");
    }
  });

  it("readPor: the same columns", () => {
    const r = readPor(file("por/basic.por"), { dates: "iso" });
    expect(r.data.d).toEqual(["2026-12-07", "1960-01-01", "1582-10-15", null, "2100-02-28"]);
    expect(r.data.t).toEqual(["2026-12-07T12:34:56.5Z", "1970-01-01T00:00:00Z", "2000-02-29T00:00:01Z", null, "1959-12-31T23:59:59Z"]);
  });

  it("readXlsx: date-times, and the times of day on 1899-12-31", () => {
    const r = readXlsx(file("xlsx/types.xlsx"), { dates: "iso" });
    expect(r.data.date).toEqual(["2026-12-07T00:00:00Z", "1900-01-01T00:00:00Z", "1900-03-01T00:00:00Z", null, "2025-12-09T00:00:00Z"]);
    expect(r.data.time![0]).toBe("1899-12-31T12:00:00Z");
    expect(r.warnings).toEqual(["NA inserted for impossible 1900-02-29 datetime"]);
  });
});

describe("options", () => {
  it("unknown keys, bad values and unknown names are errors", () => {
    const sav = file("haven/basic.sav");
    expect(() => readSav(sav, { colselect: ["a"] } as never)).toThrow(/unknown option 'colselect'/);
    expect(() => readSav(sav, { colSelect: ["nope"] })).toThrow(/no column named "nope"/);
    expect(() => readSav(sav, { skip: 1.5 })).toThrow(RangeError);
    expect(() => readSav(sav, { dates: "text" as never })).toThrow(RangeError);
    expect(() => readXlsx(file("xlsx/sheets.xlsx"), { sheet: 9 })).toThrow(/position 9, only 4/);
    expect(() => readXlsx(file("xlsx/sheets.xlsx"), { sheet: "nope" })).toThrow(/no sheet named "nope"/);
    expect(() => readXlsx(file("xlsx/types.xlsx"), { range: "1:3" })).toThrow(/A1 notation/);
    expect(() => readXlsx(file("xlsx/names.xlsx"), { colNames: ["a", "b"] })).toThrow(/8 columns/);
    expect(() => readSav("not bytes" as never)).toThrow(TypeError);
  });

  it("asFactor: the chosen columns only, an unknown column is an error", () => {
    const r = readSav(file("haven/labels.sav"));
    const f = asFactor(r, { columns: ["yn"] });
    expect(Object.keys(f.levels)).toEqual(["yn"]);
    expect(f.data.unord).toEqual(r.data.unord);
    expect(() => asFactor(r, { columns: ["nope"] })).toThrow(/no column named "nope"/);
    expect(() => asFactor(r, { levels: "codes" as never })).toThrow(RangeError);
  });
});

describe("where rStats.js gives a value and R stops (D1376, D1377)", () => {
  it("asFactor with levels on a column without value labels: a factor of its values (haven: 'Arguments in ... must be used')", () => {
    const r = readSav(file("haven/labels.sav"));
    const f = asFactor(r, { columns: ["plain"], levels: "values" });
    expect(f.levels.plain).toEqual(["10", "20", "30", "40", "50", "60", "70", "80"]);
  });
  it("readXlsx with nMax 0 and a skip column type: no columns (readxl: 'All columns in a tibble must be vectors')", () => {
    const r = readXlsx(file("xlsx/stored.xlsx"), { nMax: 0, colTypes: ["text", "skip"] });
    expect(r.columns.map((c) => c.name)).toEqual(["a"]);
    expect(r.nrow).toBe(0);
  });
});

describe("SAS7BDAT headers it does not know", () => {
  it("an alignment mark other than 0x22 or 0x33 stops the reading (a SAS Viya example has 0x32; haven stops too)", () => {
    const b = new Uint8Array(file("haven/basic.sas7bdat"));
    b[35] = 0x32;
    expect(() => readSas(b)).toThrow(/unsupported header layout \(byte 35 is 0x32/);
  });
});

describe("inputs", () => {
  it("an ArrayBuffer, a Uint8Array view at an offset and a DataView read the same", () => {
    const b = file("haven/basic.sav");
    const ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
    const shifted = new Uint8Array(b.byteLength + 7);
    shifted.set(b, 7);
    const want = readSav(b).data;
    expect(readSav(ab).data).toEqual(want);
    expect(readSav(new Uint8Array(shifted.buffer, 7, b.byteLength)).data).toEqual(want);
    expect(readSav(new DataView(shifted.buffer, 7, b.byteLength)).data).toEqual(want);
    expect(excelSheets(new Uint8Array(file("xlsx/sheets.xlsx")).buffer)).toEqual(["first", "second sheet", "日本語", "empty"]);
  });
});
