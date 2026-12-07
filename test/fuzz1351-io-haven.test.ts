// readSav, readPor, readSas, readXpt and asFactor (haven's read_sav, read_por, read_sas, read_xpt, as_factor) on
// covering arrays of their options and the file read (1.36.0, Issue #586; experiments/fuzz1351-io-haven.R, the arrays
// briefs/check-1.35.1/arrays/fuzz1351-io-haven.json, the files test/fixtures/io/). See test/helpers/fuzz.ts.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { asFactor, readPor, readSas, readSav, readXpt, type DataFileResult } from "../src/entries/io.js";
import { checkFuzz, type FuzzCall, type FuzzCase, type KnownFuzz } from "./helpers/fuzz.js";
import type { Fields } from "./helpers/degenerate.js";

const EXP = "fuzz1351-io-haven";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Opts = Record<string, any>;

const bytes = (path: string) => readFileSync(new URL(`./fixtures/io/${path}`, import.meta.url));
const strs = (v: unknown): string[] => (v === undefined ? [] : [v].flat().map(String));

/** The recorded options as the readers take them (a single column name is recorded unboxed) */
function readOptions(o: Opts): Opts {
  // haven's names have underscores (n_max, col_select, user_na), which checkFuzz's camelCasing of dots leaves alone
  const out: Opts = Object.fromEntries(Object.entries(o).map(([k, v]) => [k.replace(/_([a-z])/g, (_, ch: string) => ch.toUpperCase()), v]));
  if (out.colSelect !== undefined) out.colSelect = strs(out.colSelect);
  return out;
}

/** What the experiment records of a read: the names, kinds, formats and each column's values */
function frameFields(r: DataFileResult): Fields {
  const out: Fields = { cols: r.variables.map((v) => v.name), kinds: r.variables.map((v) => v.type), formats: r.variables.map((v) => v.format ?? "") };
  for (const v of r.variables) out[`v_${v.name}`] = r.data[v.name] as (number | string)[];
  return { ...out, warnings: [...r.warnings] };
}

const reader = (read: (b: Buffer, o: Opts) => DataFileResult): FuzzCall => ({
  call: (i, o) => {
    const opts = readOptions(o);
    // the column names from the input (the options' reading made numbers of them)
    if (opts.colSelect !== undefined) opts.colSelect = strs(i.sel);
    return frameFields(read(bytes(i.path as string), opts));
  },
});

const CALLS: Record<string, FuzzCall> = {
  read_sav: reader((b, o) => readSav(b, o)),
  read_por: reader((b, o) => readPor(b, o)),
  read_sas: reader((b, o) => readSas(b, o)),
  read_xpt: reader((b, o) => readXpt(b, o)),
  as_factor: {
    call: (i, o) => {
      const path = i.path as string;
      const read = path.endsWith(".por") ? readPor : readSav;
      const file = read(bytes(path), { userNa: i.userNa === true });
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
const dataset = (c: FuzzCase): string => String(c.factors?.dataset ?? "");
const KNOWN: KnownFuzz[] = [
  {
    fn: "read_sas", when: (c) => dataset(c) === "sasfmt",
    reason: "D1371 (design): SAS formats that haven leaves as numbers (TOD, MONYY, YEAR, WORDDATE, JULIAN, lower-case names) or reads as a date (DATEAMPM, a date-time) are read as SAS defines them",
  },
  {
    fn: "read_xpt", when: (c) => dataset(c) === "sasfmt" || dataset(c) === "sasfmt-v5",
    reason: "D1371 (design): SAS formats that haven leaves as numbers or reads as a date (DATEAMPM) are read as SAS defines them",
  },
  {
    fn: "read_sav", when: (c) => dataset(c) === "spssfmt",
    reason: "D1372 (design): SPSS's QYR, MOYR, WKYR (dates), YMDHMS (a date-time) and MTIME (a time) are converted; haven leaves them as numbers",
  },
  {
    fn: "read_sas", when: (c) => dataset(c) === "haven-iris",
    reason: "D1373 (design): a .sas7bdat format keeps the width SAS stores beside its name (BEST12, $6); haven gives BEST, $",
  },
  {
    fn: "read_xpt", when: (c) => dataset(c) === "blankend" || dataset(c) === "blankend-v5",
    reason: "D1374 (design): the blank end of the file read as padding, as haven, with a warning that haven does not give",
  },
  {
    fn: "as_factor", when: (c) => c.opts.columns !== undefined && c.opts.levels !== undefined,
    reason: "D1376 (design): asFactor applies `levels` to a column without value labels too (its values, or none for \"labels\"); haven's as_factor takes `levels` only for labelled vectors (\"Arguments in `...` must be used\")",
  },
];

describe("fuzz1351-io-haven: the haven readers on covering arrays", () => {
  it("matches R on every case", () => {
    const counts = checkFuzz(EXP, CALLS, KNOWN);
    expect(Object.keys(counts).sort()).toEqual(Object.keys(CALLS).sort());
  });
});
