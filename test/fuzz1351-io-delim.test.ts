// readTable, readCsv, readCsv2, readDelim, readDelim2 (base R's read.table family) on covering arrays of their options
// and the text read (1.36.0, Issue #586; experiments/fuzz1351-io-delim.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-io-delim.json). The text comes as its bytes (base64; UTF-8 or Shift_JIS). See
// test/helpers/fuzz.ts.
import { describe, expect, it } from "vitest";
import { readCsv, readCsv2, readDelim, readDelim2, readTable, type ReadTableOptions, type ReadTableResult } from "../src/entries/io.js";
import { checkFuzz, type FuzzCall, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-io-delim";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = Record<string, any>;

const strs = (v: unknown): string[] => (v === undefined || v === null ? [] : [v].flat().map(String));

/**
 * The options as the readers take them: R's names camelCased, the strings the maker chose from the input; strict: true
 * (R's behaviour on broken text: the default reads it as far as it goes, test/io/delimRescue.test.ts)
 */
function optionsOf(i: Opts, o: Opts): ReadTableOptions {
  const out: Opts = { strict: true };
  for (const [k, v] of Object.entries(o)) {
    const key = k === "fileEncoding" ? "encoding" : k.replace(/\.([a-z])/g, (_, c: string) => c.toUpperCase());
    out[key] = v;
  }
  for (const k of ["sep", "quote", "dec", "commentChar", "encoding"]) if (i[k] !== undefined) out[k] = String(i[k]);
  if (i.naStrings !== undefined) out.naStrings = strs(i.naStrings);
  if (i.colNames !== undefined) out.colNames = strs(i.colNames);
  if (i.colClasses !== undefined) {
    const v = [i.colClasses].flat().map((x) => (x === null || x === "NA" ? null : String(x)));
    out.colClasses = v.length === 1 ? v[0] : v;
  }
  if (i.rowNames !== undefined) {
    if (i.rowNames === "null") out.rowNames = null;
    else {
      const v = [i.rowNames].flat();
      // (R reads a character vector of length 1 as a column's name, as rStats.js reads a string)
      out.rowNames = typeof v[0] === "number" ? v[0] : v.length > 1 ? strs(v) : String(v[0]);
    }
  }
  return out as ReadTableOptions;
}

function fieldsOf(r: ReadTableResult): Fields {
  const out: Fields = {
    cols: r.columns.map((c) => c.name),
    classes: r.columns.map((c) => c.type),
    nrow: [r.nrow],
  };
  // (R's null row names reach the comparison as [null])
  out.rownames = r.rowNames === null ? [null] as never : [...r.rowNames];
  r.columns.forEach((c, j) => {
    const v = r.data[c.name]!;
    out[`v${j + 1}`] = Array.from(v, (x) => (x === null ? "NA" : x === "Inf" ? Infinity : x === "-Inf" ? -Infinity : x)) as (number | string)[];
  });
  return { ...out, warnings: [...r.warnings] };
}

const READERS: Record<string, (b: Uint8Array, o: ReadTableOptions) => ReadTableResult> = {
  "read.table": readTable, "read.csv": readCsv, "read.csv2": readCsv2, "read.delim": readDelim, "read.delim2": readDelim2,
};
const CALLS: Record<string, FuzzCall> = Object.fromEntries(Object.entries(READERS).map(([fn, read]) => [fn, {
  call: (i: Opts, o: Opts) => fieldsOf(read(new Uint8Array(Buffer.from(String(i.b64), "base64")), optionsOf(i, o))),
}]));

/** A case whose names R keeps twice (check.names = FALSE) */
const repeatedNames = (c: Parameters<KnownFuzz["when"]>[0]): boolean => {
  const cols = strs((c.r.value as Opts | undefined)?.cols);
  return c.opts["check.names"] === false && new Set(cols).size !== cols.length;
};
const KNOWN: KnownFuzz[] = [
  {
    fn: "read.delim", when: (c) => repeatedNames(c) || (c.opts["check.names"] === false && c.r.error === "subscript out of bounds"),
    reason: "D1379 (design): with checkNames false R keeps a repeated name twice (and stops when rowNames names it); rStats.js's columns are an object's keys, so the second gets \".1\"",
  },
  {
    fn: "read.csv2", when: (c) => typeof c.opts["row.names"] === "number" && c.opts["row.names"] < 1,
    reason: "D1380 (design): rowNames as a position below 1: R takes it as an index of R's (-1: the column left when the first is dropped; 0: an error); rStats.js stops (\"no column\")",
  },
];

describe("fuzz1351-io-delim: the read.table family on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
