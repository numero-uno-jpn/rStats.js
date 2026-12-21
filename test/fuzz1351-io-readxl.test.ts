// readXlsx and excelSheets (readxl's read_excel, excel_sheets) on covering arrays of the options and the workbook read
// (1.36.0, Issue #586; experiments/fuzz1351-io-readxl.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-io-readxl.json,
// the workbooks test/fixtures/io/xlsx/). See test/helpers/fuzz.ts.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { excelSheets, readXlsx, type ReadXlsxOptions } from "../src/entries/io.js";
import { checkFuzz, type FuzzCall, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-io-readxl";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = Record<string, any>;

const bytes = (path: string) => readFileSync(new URL(`./fixtures/io/xlsx/${path}`, import.meta.url));
const strs = (v: unknown): string[] => (v === undefined || v === null ? [] : [v].flat().map(String));
const camel = (k: string): string => k.replace(/_([a-z])/g, (_, ch: string) => ch.toUpperCase());

/** The options as readXlsx takes them: R's names camelCased, the strings given from the input */
function optionsOf(i: Opts, o: Opts): ReadXlsxOptions {
  const out: Opts = Object.fromEntries(Object.entries(o).map(([k, v]) => [camel(k), v]));
  if (typeof i.sheet === "string") out.sheet = i.sheet;
  if (typeof i.range === "string") out.range = i.range;
  if (i.na !== undefined) out.na = strs(i.na);
  if (i.colNames !== undefined) out.colNames = strs(i.colNames);
  if (i.colTypes !== undefined) out.colTypes = strs(i.colTypes);
  return out as ReadXlsxOptions;
}

/** A list column's cell as the experiment records it: its class and its value as text */
function cellClass(v: unknown, type: string): string {
  if (v === null) return "blank";
  if (typeof v === "boolean") return "logical";
  if (typeof v === "string") return type === "date" ? "date" : "text";
  return "numeric";
}

const CALLS: Record<string, FuzzCall> = {
  read_excel: {
    call: (i, o) => {
      const r = readXlsx(bytes(i.path as string), optionsOf(i, o));
      // (names "Inf" as numbers: the comparison reads R's "Inf" as a number)
      const out: Fields = { cols: r.columns.map((c) => (c.name === "Inf" ? Infinity : c.name === "-Inf" ? -Infinity : c.name)) as never, types: r.columns.map((c) => c.type) };
      r.columns.forEach((c, j) => {
        const v = r.data[c.name]!;
        if (c.type === "list") {
          // (rStats.js's list cells do not say which numbers were dates: the class is compared through the values)
          out[`c${j + 1}`] = Array.from(v, (x) => cellClass(x, ""));
          out[`v${j + 1}`] = Array.from(v, (x) => (x === null ? "NA" : typeof x === "boolean" ? (x ? "TRUE" : "FALSE") : x as number | string));
        } else {
          // (a text "Inf" as the number: the comparison reads R's "Inf" as a number)
          out[`v${j + 1}`] = Array.from(v, (x) => (x === null ? "NA" : x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x as number | string | boolean)) as (number | string)[];
        }
      });
      return { ...out, warnings: [...r.warnings] };
    },
  },
  excel_sheets: { call: (i) => ({ sheets: excelSheets(bytes(i.path as string)), warnings: [] }) },
};

const KNOWN: KnownFuzz[] = [];

describe("fuzz1351-io-readxl: readXlsx on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
