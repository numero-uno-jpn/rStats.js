// readXlsx and excelSheets against readxl 1.6.0 (oracle/io-readxl.R, the fixture io-readxl): the workbooks of oracle/io-xlsx.mjs and
// readxl's own examples, read by both under the same options; names, column types, values and warnings.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { excelSheets, readXlsx, type ReadXlsxOptions } from "../../src/entries/io.js";

const DIR = new URL("../fixtures/io/", import.meta.url);

type Value = string | boolean | null;
interface Col {
  class: string;
  values: Value[] | { class: string; value: Value }[];
}
interface Case {
  file: string;
  options: Record<string, unknown> | [];
  warnings: string[];
  error?: string;
  result?: { names: string[]; nrow: number; cols: Col[] };
}
const fixture = JSON.parse(readFileSync(new URL("../fixtures/io-readxl.json", import.meta.url), "utf8")) as {
  readxl: string; sheets: Record<string, string[]>; cases: Case[];
};
const arr = <T>(x: T | T[] | null | undefined): T[] => (x === null || x === undefined ? [] : Array.isArray(x) ? x : [x]);
const bytes = (file: string) => readFileSync(new URL(`xlsx/${file}`, DIR));

function options(o: Case["options"]): ReadXlsxOptions {
  const r: Record<string, unknown> = {};
  if (Array.isArray(o)) return r;
  for (const [k, v] of Object.entries(o)) {
    if (k === "col_types") r.colTypes = Array.isArray(v) && v.length === 1 ? v[0] : v;
    else if (k === "col_names") r.colNames = typeof v === "boolean" ? v : arr(v as string | string[]);
    else if (k === "n_max") r.nMax = v;
    else if (k === "guess_max") r.guessMax = v;
    else if (k === "trim_ws") r.trimWs = v;
    else if (k === "na") r.na = arr(v as string | string[]);
    else r[k] = v;
  }
  return r as ReadXlsxOptions;
}

/** The number or text readxl gave, compared with rStats.js's value of the same type */
function same(type: string, got: unknown, want: Value): boolean {
  if (want === null) return got === null;
  if (type === "logical") return got === want;
  if (type === "numeric" || type === "POSIXct") {
    const w = want === "Inf" ? Infinity : want === "-Inf" ? -Infinity : Number(want);
    return typeof got === "number" && (got === w || Math.abs(got - w) <= 1e-15 * Math.abs(w));
  }
  return got === want;
}

const CLASS: Record<string, string> = { logical: "logical", numeric: "numeric", date: "POSIXct", text: "character", list: "list" };

describe(`readXlsx against readxl ${fixture.readxl}`, () => {
  it("excelSheets", () => {
    for (const [file, names] of Object.entries(fixture.sheets)) expect(excelSheets(bytes(file)), file).toEqual(arr(names));
  });
  for (const c of fixture.cases) {
    it(`read_excel("${c.file}", ${JSON.stringify(c.options)})`, () => {
      const o = options(c.options);
      // cellranger's objects (cell_rows, cell_cols) have no counterpart: readXlsx takes A1 ranges
      if (typeof (o as { range?: unknown }).range === "object") return;
      if (c.error !== undefined) {
        expect(() => readXlsx(bytes(c.file), o)).toThrow();
        return;
      }
      const r = readXlsx(bytes(c.file), o);
      const e = c.result!;
      expect(r.columns.map((x) => x.name)).toEqual(arr(e.names));
      expect(r.nrow).toBe(e.nrow);
      arr(e.names).forEach((name, j) => {
        const col = arr(e.cols)[j]!;
        expect(CLASS[r.columns[j]!.type], `${name} type`).toBe(col.class);
        const got = r.data[name]!;
        const want = arr(col.values as Value[]);
        expect(got.length, `${name} rows`).toBe(want.length);
        want.forEach((w, i) => {
          if (col.class === "list") {
            const item = w as unknown as { class: string; value: Value };
            expect(same(item.class, got[i], item.value), `${name}[${i}] ${String(got[i])} vs ${item.class} ${String(item.value)}`).toBe(true);
          } else {
            expect(same(col.class, got[i], w), `${name}[${i}] ${String(got[i])} vs ${String(w)}`).toBe(true);
          }
        });
      });
      expect(r.warnings).toEqual([...new Set(arr(c.warnings))]);
    });
  }
});
