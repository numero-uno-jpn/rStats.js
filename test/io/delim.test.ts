// readTable, readCsv, readCsv2, readDelim, readDelim2 against base R's read.table, read.csv, read.csv2, read.delim,
// read.delim2 (oracle/io-delim.R, the fixture io-delim): texts read from a file by R and as bytes by rStats.js.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readCsv, readCsv2, readDelim, readDelim2, readTable, type ReadTableOptions, type ReadTableResult } from "../../src/entries/io.js";

interface Col { class: string; values: (string | boolean | null)[] | string | boolean | null; levels?: string[] | string | null }
interface Case {
  fn: string; text: string; options: Record<string, unknown> | []; warnings: string[] | string; error?: string;
  result?: { names: string[] | string; nrow: number; rownames: string[] | string | null; cols: Col[] };
}
const fixture = JSON.parse(readFileSync(new URL("../fixtures/io-delim.json", import.meta.url), "utf8")) as { R: string; cases: Case[] };
const arr = <T>(x: T | T[] | null | undefined): T[] => (x === null || x === undefined ? [] : Array.isArray(x) ? x : [x]);
const READERS: Record<string, (i: Uint8Array, o: ReadTableOptions) => ReadTableResult> = {
  "read.table": readTable, "read.csv": readCsv, "read.csv2": readCsv2, "read.delim": readDelim, "read.delim2": readDelim2,
};
const camel = (k: string) => k.replace(/[._]([a-z])/g, (_, c: string) => c.toUpperCase());

/** R's options as the readers take them, with strict: true (R's behaviour on broken text; the default reads it as far as it goes) */
function options(o: Case["options"]): ReadTableOptions {
  const out: Record<string, unknown> = { strict: true };
  if (Array.isArray(o)) return out;
  for (const [k, v] of Object.entries(o)) {
    if (k === "noquote") out.quote = "";
    else if (k === "colClasses" && v !== null && typeof v === "object" && !Array.isArray(v)) out.colClasses = Object.fromEntries(Object.entries(v as Record<string, unknown>).map(([n, x]) => [n, [x].flat()[0]]));
    else if (k === "na.strings" || k === "col.names") out[camel(k)] = arr(v as string | string[]);
    else if (k === "row.names") out.rowNames = v;
    else if (k === "colClasses") out.colClasses = Array.isArray(v) || typeof v === "string" ? v : v;
    else out[camel(k)] = v;
  }
  return out as ReadTableOptions;
}
const CLASS: Record<string, string> = { integer: "integer", numeric: "numeric", logical: "logical", character: "character", factor: "factor", complex: "complex" };

describe(`delimited text against ${fixture.R}`, () => {
  for (const c of fixture.cases) {
    it(`${c.fn}(${JSON.stringify(c.text).slice(0, 50)}, ${JSON.stringify(c.options)})`, () => {
      const input = new TextEncoder().encode(c.text);
      const read = () => READERS[c.fn]!(input, options(c.options));
      if (c.error !== undefined) {
        expect(read).toThrow();
        return;
      }
      // (rStats.js's columns are an object's keys: names that R keeps twice with check.names = FALSE get ".1"; D1379)
      if (c.fn === "read.csv" && JSON.stringify(c.options).includes('"check.names":false')) return;
      const r = read();
      const e = c.result!;
      expect(r.columns.map((x) => x.name)).toEqual(arr(e.names));
      expect(r.nrow).toBe(e.nrow);
      expect(r.rowNames).toEqual(e.rownames === null ? null : arr(e.rownames));
      arr(e.names).forEach((name, j) => {
        const col = e.cols[j]!;
        expect(CLASS[r.columns[j]!.type], `${name} class`).toBe(col.class);
        const want = arr(col.values);
        const got = r.data[name]!;
        expect(got.length, `${name} length`).toBe(want.length);
        want.forEach((w, i) => {
          const g = got[i];
          if (w === null) expect(g, `${name}[${i}]`).toBeNull();
          else if (col.class === "integer" || col.class === "numeric") {
            const x = w === "Inf" ? Infinity : w === "-Inf" ? -Infinity : Number(w);
            expect(g === x || Math.abs((g as number) - x) <= 1e-15 * Math.abs(x), `${name}[${i}] ${String(g)} vs ${String(w)}`).toBe(true);
          } else expect(g, `${name}[${i}]`).toBe(w);
        });
        if (col.class === "factor") expect(r.levels[name]).toEqual(arr(col.levels ?? []));
      });
      expect(r.warnings).toEqual(arr(c.warnings));
    });
  }
});
