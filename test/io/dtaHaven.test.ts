// readDta and asFactor against haven 2.5.5's read_dta and as_factor (oracle/io-dta.R; the fixture io-dta): the files
// haven and foreign wrote (test/fixtures/io/dta/haven) and those of oracle/io-dta.mjs (test/fixtures/io/dta/synth),
// read by both under the same options. Where rStats.js follows Stata and haven does not, the comparison allows for it
// (each case is in the database of differences):
// - strings keep their trailing blanks (haven drops them): compared without them;
// - the left-aligned date formats (%-td, %-tc) are dates (haven: numbers), %tC has its leap seconds taken out
//   (haven reads it as %tc): compared after the conversion;
// - the files before 118 are read in the encoding their bytes fit (haven: windows-1252): read here with
//   encoding: "windows-1252", haven's reading;
// - the value labels of 104 to 108, which haven 2.5.5 does not read (foreign's 108 files have them: rStats.js reads
//   them as foreign wrote them; test/io/dta.test.ts), and format 119's strL references, which haven 2.5.5 writes and
//   reads as 2 + 6 bytes (Stata: 3 + 5; rStats.js reads haven's files too, with a warning);
// - what haven refuses and rStats.js reads (formats 120 and 121, binary strLs, no variables, its own Japanese files
//   before 118, the value labels of 104 and 105) is checked against Stata's meaning in test/io/dta.test.ts.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { asFactor, readDta, type DataFileResult, type FileVariableType } from "../../src/entries/io.js";
import { tCToTc } from "../../src/io/stata-dta.js";

const DIR = new URL("../fixtures/io/dta/", import.meta.url);

interface Column {
  class: string | string[];
  values: (string | null)[] | string | null;
  tags?: (string | null)[] | string | null;
  label?: string | null;
  format?: string | null;
  labels?: { values: (string | null)[] | string | null; tags: (string | null)[] | string | null; names: string[] | string } | null;
}
interface Case {
  dir: "haven" | "synth";
  file: string;
  options: Record<string, unknown> | unknown[];
  error?: string;
  result?: { names: string[] | string; nrow: number; label?: string | null; cols: Record<string, Column> };
  factors?: { column: string; levels: string; values: (string | null)[] | string | null; lev: string[] | string }[];
}

const fixture = JSON.parse(readFileSync(new URL("../fixtures/io-dta.json", import.meta.url), "utf8")) as { haven: string; foreign: string; cases: Case[] };
const arr = <T>(x: T | T[] | null | undefined): T[] => (x === null || x === undefined ? [] : Array.isArray(x) ? x : [x]);
const num = (s: string | null): number | null =>
  s === null ? null : s === "Inf" ? Infinity : s === "-Inf" ? -Infinity : Number(s);

function havenType(cls: string[]): FileVariableType {
  if (cls.includes("Date")) return "date";
  if (cls.includes("POSIXct")) return "datetime";
  if (cls.includes("character")) return "character";
  return "numeric";
}

/** The release of a file from its first bytes */
function release(bytes: Uint8Array): number {
  return bytes[0] === 0x3c ? Number(new TextDecoder().decode(bytes.subarray(28, 31))) : bytes[0]!;
}

function read(c: Case): { r: DataFileResult; release: number } {
  const bytes = readFileSync(new URL(`${c.dir}/${c.file}`, DIR));
  const o = (Array.isArray(c.options) ? {} : c.options) as Record<string, unknown>;
  const opts: Record<string, unknown> = {};
  if ("col_select" in o) opts.colSelect = arr(o.col_select as string | string[]);
  if ("skip" in o) opts.skip = o.skip;
  if ("n_max" in o) opts.nMax = o.n_max;
  const rel = release(bytes);
  // haven's reading of a file that does not say its encoding
  opts.encoding = "encoding" in o ? o.encoding : rel < 118 ? "windows-1252" : undefined;
  if (opts.encoding === undefined) delete opts.encoding;
  return { r: readDta(bytes, opts), release: rel };
}

/** The number rStats.js gives for haven's, where the two read a format differently */
function expected(v: number, hType: FileVariableType, format: string, ours: FileVariableType): number {
  // the number in the file
  const raw = hType === "date" ? v + 3653 : hType === "datetime" ? Math.round((v + 315619200) * 1000) : v;
  if (ours === "date") return raw - 3653;
  if (ours === "datetime") return (/^%-?tC/.test(format) ? tCToTc(raw) : raw) / 1000 - 315619200;
  return raw;
}

/** Files that haven misreads: the strL references of 119 written as Stata documents them (haven reads 2 + 6 bytes) */
const HAVEN_MISREADS = new Set(["synth/strls-119-lsf.dta", "synth/strls-119-msf.dta"]);

describe(`readDta against haven ${fixture.haven} (and foreign ${fixture.foreign}'s files)`, () => {
  it("haven misreads the strLs of 119 as Stata documents them (rStats.js: test/io/dta.test.ts)", () => {
    for (const f of HAVEN_MISREADS) {
      const c = fixture.cases.find((x) => `${x.dir}/${x.file}` === f)!;
      expect(arr(c.result!.cols.t!.values)[0]).not.toBe("first");
      expect(read(c).r.data.t![0]).toBe("first");
    }
  });
  for (const c of fixture.cases.filter((x) => !HAVEN_MISREADS.has(`${x.dir}/${x.file}`))) {
    it(`read_dta("${c.dir}/${c.file}", ${JSON.stringify(c.options)})`, () => {
      if (c.error !== undefined) {
        const optionError = /select columns|single integer/.test(c.error);
        if (optionError) expect(() => read(c)).toThrow();
        // (what haven refuses and rStats.js reads: test/io/dta.test.ts)
        else expect(() => read(c)).not.toThrow();
        return;
      }
      const { r, release: rel } = read(c);
      const e = c.result!;
      expect(Object.keys(r.data)).toEqual(arr(e.names));
      expect(r.nrow).toBe(e.nrow);
      expect(r.label).toBe(e.label ?? null);
      for (const [i, name] of arr(e.names).entries()) {
        const col = e.cols[name]!;
        const v = r.variables[i]!;
        const got = r.data[name]!;
        const hType = havenType(arr(col.class));
        const format = col.format ?? "";
        expect(v.format, `${name} format`).toBe(col.format ?? null);
        expect(v.label, `${name} label`).toBe(col.label ?? null);
        if (v.type !== hType) {
          // only where rStats.js follows Stata's meaning of the format
          expect(/^%-(td|d|tc|tC)/.test(format), `${name} ${format}: ${v.type} vs ${hType}`).toBe(true);
        }
        const values = arr(col.values);
        const tags = arr(col.tags);
        expect(got.length, `${name} rows`).toBe(values.length);
        values.forEach((x, k) => {
          const y = got[k];
          if (hType === "character") {
            // haven drops the trailing blanks that Stata keeps (of str#; it keeps those of strLs)
            expect(y === x ? x : y === null ? null : (y as string).replace(/ +$/, ""), `${name}[${k}]`).toBe(x);
          } else if (x === null) {
            expect(y, `${name}[${k}]`).toBeNull();
            expect(v.missingTags?.[k] ?? null, `${name}[${k}] tag`).toBe(tags[k] ?? null);
          } else {
            const want = expected(num(x)!, hType, format, v.type);
            expect(typeof y, `${name}[${k}]`).toBe("number");
            if (want === 0 || !Number.isFinite(want)) expect(y).toBe(want);
            else expect(Math.abs((y as number) - want) / Math.abs(want), `${name}[${k}] ${y} vs ${want}`).toBeLessThan(1e-15);
          }
        });
        const labs = col.labels;
        if (labs && rel > 108) {
          const names = arr(labs.names);
          const vals = arr(labs.values);
          const ltags = arr(labs.tags);
          expect(v.valueLabels?.map((l) => l.label), `${name} labels`).toEqual(names);
          expect(v.valueLabels?.map((l) => (l.tag === undefined ? l.value : `NA(${l.tag})`)), `${name} label values`).toEqual(
            vals.map((x, k) => (x === null ? `NA(${ltags[k]})` : num(x))));
        } else if (rel > 108) {
          expect(v.valueLabels, `${name} labels`).toBeUndefined();
        }
      }
      for (const f of c.factors ?? []) {
        if (rel <= 108) continue;
        const af = asFactor(r, { columns: [f.column], levels: f.levels as "default" });
        expect(af.levels[f.column], `${f.column} ${f.levels} levels`).toEqual(arr(f.lev));
        expect(af.data[f.column], `${f.column} ${f.levels} values`).toEqual(arr(f.values));
      }
    });
  }
});
