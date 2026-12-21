// readDta and asFactor (haven's read_dta and as_factor) on covering arrays of their options and the file read (1.37.0;
// experiments/fuzz1351-io-dta.R, the arrays briefs/check-1.35.1/arrays/fuzz1351-io-dta.json, the files
// test/fixtures/io/dta/). Strings are compared without their trailing blanks (haven drops those of str#, rStats.js keeps
// them: test/io/dtaHaven.test.ts compares them). See test/helpers/fuzz.ts.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { asFactor, readDta, type DataFileResult } from "../src/entries/io.js";
import { checkFuzz, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-io-dta";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = Record<string, any>;

const bytes = (path: string) => readFileSync(new URL(`./fixtures/io/dta/${path}`, import.meta.url));
const strs = (v: unknown): string[] => (v === undefined ? [] : [v].flat().map(String));

/** The recorded options as readDta takes them (a single column name is recorded unboxed) */
function readOptions(o: Opts): Opts {
  const out: Opts = Object.fromEntries(Object.entries(o).map(([k, v]) => [k.replace(/_([a-z])/g, (_, ch: string) => ch.toUpperCase()), v]));
  if (out.colSelect !== undefined) out.colSelect = strs(out.colSelect);
  return out;
}

/** What the experiment records of a read: the names, kinds, formats, each column's values and tags */
function frameFields(r: DataFileResult): Fields {
  const out: Fields = { cols: r.variables.map((v) => v.name), kinds: r.variables.map((v) => v.type), formats: r.variables.map((v) => v.format ?? "") };
  for (const v of r.variables) {
    const col = r.data[v.name] as (number | string | null)[];
    out[`v_${v.name}`] = v.type === "character" ? col.map((x) => (typeof x === "string" ? x.replace(/ +$/, "") : x)) as string[] : col as number[];
    // (R records the tags of numeric columns only: a Date or POSIXct is not numeric there)
    out[`t_${v.name}`] = v.type === "numeric" ? col.map((_, i) => v.missingTags?.[i] ?? "") : [];
  }
  return { ...out, warnings: [...r.warnings] };
}

const CALLS: Record<string, FuzzCall> = {
  read_dta: {
    call: (i, o) => {
      const opts = readOptions(o);
      if (opts.colSelect !== undefined) opts.colSelect = strs(i.sel);
      // haven's reading of a file before 118 (rStats.js's default: the encoding the bytes fit; the files here are ASCII)
      return frameFields(readDta(bytes(i.path as string), opts));
    },
  },
  as_factor: {
    call: (i, o) => {
      const file = readDta(bytes(i.path as string));
      const columns = o.columns === undefined ? undefined : strs(i.sel);
      const f = asFactor(file, { ...(columns ? { columns } : {}), ...(o.levels === undefined ? {} : { levels: o.levels as "default" }) });
      const cols = columns ?? Object.keys(f.levels);
      const out: Fields = { cols };
      for (const n of cols) {
        out[`v_${n}`] = (f.data[n] as (string | null)[]).map((x) => x ?? "NA");
        out[`l_${n}`] = f.levels[n]!;
      }
      return { ...out, warnings: [] };
    },
  },
};

// ---- the known differences ----
const path = (c: FuzzCase): string => String(c.input?.path ?? "");
const KNOWN: KnownFuzz[] = [
  {
    fn: "read_dta", when: (c) => /dates-/.test(path(c)),
    reason: "D1385, D1386: the left-aligned date formats %-td and %-tc are dates as in Stata (haven: numbers), and %tC has UTC's leap seconds taken out (haven reads it as %tc)",
  },
  {
    fn: "read_dta", when: (c) => /japanese/.test(path(c)) && c.opts.encoding === "windows-1252",
    reason: "D1376 (design): encoding \"windows-1252\" decodes every byte (TextDecoder); haven's iconv refuses the five bytes the code page leaves undefined",
  },
  {
    fn: "read_dta", when: (c) => /strls/.test(path(c)) && c.opts.encoding === "windows-1252",
    reason: "D1387 (design): haven's encoding does not apply to strLs (UTF-8 whatever it says); rStats.js decodes every string in the encoding given",
  },
  {
    fn: "as_factor", when: (c) => /numbers-/.test(path(c)) && strs(c.input?.sel).includes("s"),
    reason: "D1384 (design): strings keep their trailing blanks (\"trl  \"), which haven drops from str# columns",
  },
  {
    fn: "as_factor", when: (c) => /basic-/.test(path(c)) && strs(c.input?.sel).some((n) => n === "day" || n === "stamp"),
    reason: "D1376 (design): asFactor takes a column of dates or date-times too; haven's as_factor has no method for Date",
  },
  {
    fn: "as_factor", when: (c) => c.opts.columns !== undefined && c.opts.levels !== undefined,
    reason: "D1376 (design): asFactor applies `levels` to a column without value labels too (its values, or none for \"labels\"); haven's as_factor takes `levels` only for labelled vectors (\"Arguments in `...` must be used\")",
  },
];

describe("fuzz1351-io-dta: readDta and asFactor on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
