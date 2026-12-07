// readSav, readPor, readSas, readXpt and asFactor against haven 2.5.5 (oracle/io-haven.R, oracle/io-por.R; the fixtures
// io-haven and io-por, the files in test/fixtures/io/): the files haven wrote, read
// by both under the same options. Where rStats.js converts a format that haven leaves as a number (or reads it as
// another kind), the numbers are compared after the conversion (FORMAT_DIFFERENCES below; the database of
// differences has them).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { asFactor, readPor, readSas, readSav, readXpt, type DataFileResult, type FileVariableType } from "../../src/entries/io.js";

const DIR = new URL("../fixtures/io/", import.meta.url);

interface Column {
  class: string | string[];
  values: (string | null)[];
  label?: string | null;
  format?: string | string[] | null;
  labels?: { values: (string | null)[] | string; names: string[] | string } | null;
  na_values?: (string | null)[] | string | null;
  na_range?: (string | null)[] | null;
}
interface Case {
  file: string;
  fn: "read_sav" | "read_por" | "read_sas" | "read_xpt";
  options: Record<string, unknown>;
  error?: string;
  result?: { names: string[] | string; nrow: number; label?: string | null; cols: Record<string, Column> };
  factors?: { column: string; levels: string; values: (string | null)[] | string | null; lev: string[] | string }[];
}

const fixture = JSON.parse(readFileSync(new URL("../fixtures/io-haven.json", import.meta.url), "utf8")) as { haven: string; cases: Case[] };
// the portable files that oracle/io-por.mjs wrote (haven cannot write them), read by haven's read_por
const porFixture = JSON.parse(readFileSync(new URL("../fixtures/io-por.json", import.meta.url), "utf8")) as { haven: string; cases: Case[] };
fixture.cases.push(...porFixture.cases);
const arr = <T>(x: T | T[] | null | undefined): T[] => (x === null || x === undefined ? [] : Array.isArray(x) ? x : [x]);
const num = (s: string | null): number | null =>
  s === null ? null : s === "Inf" ? Infinity : s === "-Inf" ? -Infinity : Number(s);

/** The kind haven gives a column, from its class */
function havenType(cls: string[]): FileVariableType {
  if (cls.includes("Date")) return "date";
  if (cls.includes("POSIXct")) return "datetime";
  if (cls.includes("hms")) return "time";
  if (cls.includes("character")) return "character";
  return "numeric";
}

/**
 * The number in the file, from haven's value and kind, and from it the number rStats.js gives for its kind: the two
 * readers differ only in which formats are dates (rStats.js follows SAS and SPSS, haven a shorter list)
 */
function expectedNumber(v: number, hType: FileVariableType, ours: FileVariableType, spss: boolean): number {
  if (hType === ours) return v;
  const raw = spss
    ? hType === "date" ? v * 86400 + 12219379200 : hType === "datetime" ? v + 12219379200 : v
    : hType === "date" ? v + 3653 : hType === "datetime" ? v + 315619200 : v;
  return spss
    ? ours === "date" ? (raw - 12219379200) / 86400 : ours === "datetime" ? raw - 12219379200 : raw
    : ours === "date" ? raw - 3653 : ours === "datetime" ? raw - 315619200 : raw;
}

/** The formats whose kind rStats.js takes from SAS's and SPSS's documentation, where haven differs */
const FORMAT_DIFFERENCES = new Set(["DATEAMPM", "TOD", "MONYY", "YEAR", "WORDDATE", "JULIAN", "date", "QYR", "MOYR",
  "WKYR", "YMDHMS", "MTIME"]);

function read(c: Case): DataFileResult {
  const bytes = readFileSync(new URL(`${c.fn === "read_por" ? "por" : "haven"}/${c.file}`, DIR));
  const o = c.options;
  const opts: Record<string, unknown> = {};
  if ("col_select" in o) opts.colSelect = arr(o.col_select as string | string[]);
  if ("skip" in o) opts.skip = o.skip;
  if ("n_max" in o) opts.nMax = o.n_max;
  if ("user_na" in o) opts.userNa = o.user_na;
  if ("encoding" in o) opts.encoding = o.encoding;
  if (c.fn === "read_sav") return readSav(bytes, opts);
  if (c.fn === "read_xpt") return readXpt(bytes, opts);
  if (c.fn === "read_por") return readPor(bytes, opts);
  return readSas(bytes, opts);
}

describe(`haven readers against haven ${fixture.haven}`, () => {
  for (const c of fixture.cases) {
    it(`${c.fn}("${c.file}", ${JSON.stringify(c.options)})`, () => {
      if (c.error !== undefined) {
        // haven's errors that rStats.js shares: an unknown column, a fractional skip
        expect(() => read(c)).toThrow();
        return;
      }
      const r = read(c);
      const e = c.result!;
      expect(Object.keys(r.data)).toEqual(arr(e.names));
      expect(r.nrow).toBe(e.nrow);
      const spss = c.fn === "read_sav" || c.fn === "read_por";
      for (const [i, name] of arr(e.names).entries()) {
        const col = e.cols[name]!;
        const v = r.variables[i]!;
        const got = r.data[name]!;
        const hType = havenType(arr(col.class));
        const format = arr(col.format)[0] ?? null;
        expect(v.name).toBe(name);
        // haven takes a .sas7bdat format's name alone and drops the width SAS stores beside it ("BEST" for BEST12.);
        // rStats.js keeps the width, as SAS shows it (the files haven writes hold the whole format in the name)
        if (c.fn === "read_sas" && format !== null && v.format !== format) {
          expect(v.format?.replace(/\d+(\.\d+)?$/, ""), `${name} format`).toBe(format);
        } else {
          expect(v.format, `${name} format`).toBe(format);
        }
        expect(v.label, `${name} label`).toBe(col.label ?? null);
        const fname = format?.replace(/[\d.]+$/, "") ?? "";
        if (v.type !== hType) expect(FORMAT_DIFFERENCES.has(fname), `${name} ${format}: ${v.type} vs ${hType}`).toBe(true);
        const values = arr(col.values);
        expect(got.length, `${name} rows`).toBe(values.length);
        values.forEach((x, k) => {
          const y = got[k];
          if (hType === "character") {
            expect(y, `${name}[${k}]`).toBe(x);
          } else if (x === null) {
            expect(y, `${name}[${k}]`).toBeNull();
          } else {
            const want = expectedNumber(num(x)!, hType, v.type, spss);
            expect(typeof y, `${name}[${k}]`).toBe("number");
            if (want === 0 || !Number.isFinite(want)) expect(y).toBe(want);
            else expect(Math.abs((y as number) - want) / Math.abs(want), `${name}[${k}] ${y} vs ${want}`).toBeLessThan(1e-15);
          }
        });
        const labs = col.labels;
        if (labs) {
          const names = arr(labs.names);
          const vals = arr(labs.values as (string | null)[] | string);
          expect(v.valueLabels?.map((l) => l.label), `${name} labels`).toEqual(names);
          expect(v.valueLabels?.map((l) => l.value), `${name} label values`).toEqual(
            vals.map((x) => (hType === "character" ? x : num(x))));
        } else {
          expect(v.valueLabels, `${name} labels`).toBeUndefined();
        }
        const naValues = arr(col.na_values as (string | null)[] | string | null);
        const naRange = arr(col.na_range);
        if (naValues.length > 0 || naRange.length > 0) {
          expect(v.userMissing?.values, `${name} na_values`).toEqual(naValues.map((x) => (hType === "character" ? x : num(x))));
          if (naRange.length > 0) expect(v.userMissing?.range).toEqual(naRange.map(num));
          else expect(v.userMissing?.range).toBeUndefined();
        }
      }
      for (const f of c.factors ?? []) {
        const af = asFactor(r, { columns: [f.column], levels: f.levels as "default" });
        expect(af.levels[f.column], `${f.column} ${f.levels} levels`).toEqual(arr(f.lev));
        expect(af.data[f.column], `${f.column} ${f.levels} values`).toEqual(arr(f.values));
      }
    });
  }
});
