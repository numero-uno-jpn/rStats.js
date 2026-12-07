// readDta on the files of oracle/io-dta.mjs (test/fixtures/io/dta/synth): what each file holds by Stata's
// documentation (the .json beside it) against what readDta gives, for every format from 104 to 121 in both byte
// orders; and the errors, the leap seconds of %tC, the encodings and the extended missing values with asFactor.
// (The comparison with haven is test/io/dtaHaven.test.ts.)
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { asFactor, readDta } from "../../src/entries/io.js";
import { tCToTc } from "../../src/io/stata-dta.js";
// @ts-expect-error: a JavaScript module of the repository's oracles
import { dta } from "../../oracle/io-dta.mjs";

const DIR = new URL("../fixtures/io/dta/synth/", import.meta.url);
type Cell = number | string | null | { tag: string };
interface Expected {
  release: number; label: string; names: string[]; formats: (string | null)[]; labels: string[]; types: string[];
  rows: Cell[][]; valueLabels: Record<string, [number | { tag: string }, string][]>; lbl: string[];
}

/** What readDta gives for a value of the file, by the column's format (rStats.js follows Stata's formats) */
function converted(x: Cell, format: string | null): number | string | null {
  if (x === null || typeof x === "object") return null;
  if (typeof x === "string") return x;
  if (format && /^%-?(td|d)/.test(format)) return x - 3653;
  if (format && /^%-?tc/.test(format)) return x / 1000 - 315619200;
  if (format && /^%-?tC/.test(format)) return tCToTc(x) / 1000 - 315619200;
  return x;
}

describe("readDta on Stata's formats 104 to 121 (oracle/io-dta.mjs)", () => {
  const files = readdirSync(DIR).filter((f) => f.endsWith(".dta"));
  it("has the synthetic files", () => expect(files.length).toBeGreaterThan(60));
  for (const f of files) {
    it(f, () => {
      const e = JSON.parse(readFileSync(new URL(f.replace(/\.dta$/, ".json"), DIR), "utf8")) as Expected;
      const r = readDta(readFileSync(new URL(f, DIR)));
      expect(Object.keys(r.data)).toEqual(e.names);
      expect(r.nrow).toBe(e.rows.length);
      expect(r.label).toBe(e.label === "" ? null : e.label);
      e.names.forEach((name, i) => {
        const v = r.variables[i]!;
        expect(v.format).toBe(e.formats[i] ?? (e.types[i] === "str" || e.types[i] === "strL" ? "%9s" : "%9.0g"));
        expect(v.label).toBe(e.labels[i] === "" ? null : e.labels[i]);
        const col = r.data[name]!;
        e.rows.forEach((row, k) => {
          const want = e.types[i] === "alias" ? null : converted(row[i]!, v.format);
          const got = col[k];
          if (typeof want === "number" && want !== 0) expect(Math.abs((got as number) - want) / Math.abs(want), `${name}[${k}]`).toBeLessThan(1e-15);
          else expect(got, `${name}[${k}]`).toBe(want);
          const cell = row[i];
          const tag = cell !== null && typeof cell === "object" && "tag" in cell ? cell.tag : null;
          expect(v.missingTags?.[k] ?? null, `${name}[${k}] tag`).toBe(tag);
        });
        const table = e.valueLabels[e.lbl[i]!];
        if (table && e.types[i] !== "str") {
          const want = table.map(([x, label]) => (typeof x === "object" ? { value: null, tag: x.tag, label } : { value: x, label }));
          // the file's order: the values sorted, as Stata keeps them (104 and 105: as written)
          if (e.release >= 108) want.sort((a, b) => (a.value ?? 2147483621 + "abcdefghijklmnopqrstuvwxyz".indexOf(a.tag!) + 1) - (b.value ?? 2147483621 + "abcdefghijklmnopqrstuvwxyz".indexOf(b.tag!) + 1));
          expect(v.valueLabels).toEqual(want);
        } else {
          expect(v.valueLabels).toBeUndefined();
        }
      });
      if (e.types.includes("alias")) expect(r.warnings.join(" ")).toMatch(/alias variable/);
    });
  }
});

describe("readDta: formats, errors and options", () => {
  const numbers = (release: number) => ({
    release, le: true, label: "x", vars: [{ name: "a", type: "int" }], rows: [[1], [2], [3]],
  });
  it("refuses 102 and 103, the formats Stata never released, and files that are not Stata's", () => {
    for (const r of [102, 103]) {
      const b = dta(numbers(108));
      b[0] = r;
      expect(() => readDta(b)).toThrow(/format 10[23] \(Stata 1 to 3\) is not read/);
    }
    for (const r of [106, 107, 109, 112]) {
      const b = dta(numbers(108));
      b[0] = r;
      expect(() => readDta(b)).toThrow(/never released/);
    }
    const x = dta(numbers(118));
    x.set(new TextEncoder().encode("116"), "<stata_dta><header><release>".length);
    expect(() => readDta(x)).toThrow(/never released/);
    expect(() => readDta(new Uint8Array([0x50, 0x4b, 3, 4]))).toThrow(/not a Stata \.dta file/);
    expect(() => readDta(new Uint8Array(0))).toThrow(/too short/);
    expect(() => readDta("x" as unknown as Uint8Array)).toThrow(TypeError);
  });
  it("reads a file whose map has 0 for a section (as Stata 13 to 18 write <variable_labels> in some files)", () => {
    const d = { release: 118, le: true, vars: [{ name: "x", type: "int", label: "A label  " }, { name: "t", type: "strL" }],
      rows: [[1, "a  "], [2, "b"]], label: "Data  " };
    for (const zeroMap of [[7], [4, 5, 6, 7, 8], [11]]) {
      const r = readDta(dta({ ...d, zeroMap }));
      expect(r.data, JSON.stringify(zeroMap)).toEqual({ x: [1, 2], t: ["a  ", "b"] });
      // the labels lose their trailing blanks, as in haven; the data keep theirs, as in Stata
      expect(r.variables[0]!.label).toBe("A label");
      expect(r.label).toBe("Data");
    }
  });
  it("refuses a truncated file and a strL that is not in the table", () => {
    for (const release of [110, 115, 117, 118]) {
      const b = dta(numbers(release));
      expect(() => readDta(b.subarray(0, b.length - (release >= 117 ? 40 : 3)))).toThrow();
    }
    const s = dta({ release: 118, le: true, vars: [{ name: "t", type: "strL" }], rows: [[{ ref: [1, 1] }]] });
    expect(() => readDta(s)).toThrow(/not in the strL table/);
  });
  it("skip, nMax, colSelect and dates as the other readers", () => {
    const b = dta({ release: 118, le: false, vars: [{ name: "id", type: "long" }, { name: "day", type: "double", format: "%td" }],
      rows: [[1, 3653], [2, 3654], [3, null], [4, 0]] });
    const r = readDta(b, { skip: 1, nMax: 2, colSelect: ["day"], dates: "iso" });
    expect(r.data).toEqual({ day: ["1970-01-02", null] });
    expect(readDta(b, { skip: -1, nMax: -1 }).nrow).toBe(4);
    expect(() => readDta(b, { skip: 1.5 })).toThrow(/whole number/);
    expect(() => readDta(b, { colSelect: ["nope"] })).toThrow(/no column named "nope"/);
    expect(() => readDta(b, { nope: 1 } as never)).toThrow();
  });
  it("takes out the leap seconds of %tC (Stata's example)", () => {
    expect(tCToTc(1579598146120)).toBe(1579598122120);
    // before 1972 there are none; inside a leap second, the start of the next day
    expect(tCToTc(0)).toBe(0);
    const day = (Date.parse("1972-07-01T00:00:00Z") / 86400000 + 3653) * 86400000;
    expect(tCToTc(day - 1)).toBe(day - 1);
    expect(tCToTc(day + 500)).toBe(day);
    expect(tCToTc(day + 1000)).toBe(day);
    expect(tCToTc(day + 1500)).toBe(day + 500);
  });
  it("reads the strings of an old file in the encoding their bytes fit, or as asked", () => {
    const sjis = new Uint8Array([0x93, 0xfa, 0x96, 0x7b, 0x8c, 0xea]); // 日本語 in Shift_JIS
    const b = dta({ release: 115, le: true, vars: [{ name: "s", type: "str", width: 6 }], rows: [["aaaaaa"]] });
    // put the Shift_JIS bytes in the data (the writer writes UTF-8)
    const at = b.length - 6;
    b.set(sjis, at);
    const r = readDta(b);
    expect(r.data.s).toEqual(["日本語"]);
    expect(r.encoding).toBe("shift_jis");
    expect(r.warnings.join(" ")).toMatch(/Shift_JIS/);
    expect(readDta(b, { encoding: "windows-1252" }).data.s).toEqual([new TextDecoder("windows-1252").decode(sjis)]);
    expect(readDta(b, { encoding: "CP932" }).data.s).toEqual(["日本語"]);
    // a file of 118 is UTF-8, unless its bytes are not
    const u = dta({ release: 118, le: true, vars: [{ name: "s", type: "str", width: 9 }], rows: [["日本語"]] });
    expect(readDta(u).data.s).toEqual(["日本語"]);
    expect(readDta(u).encoding).toBe("utf-8");
    const w = dta({ release: 118, le: true, vars: [{ name: "s", type: "str", width: 9 }], rows: [["aaaaaa"]] });
    w.set(sjis, Buffer.from(w).indexOf("aaaaaa"));
    expect(readDta(w).data.s).toEqual(["日本語"]);
    expect(readDta(w).warnings.join(" ")).toMatch(/declares UTF-8/);
  });
});

describe("readDta on files haven and foreign wrote, where it reads beyond haven", () => {
  const H = new URL("../fixtures/io/dta/haven/", import.meta.url);
  it("the value labels of format 108 (foreign's write.dta version 6; haven 2.5.5 does not read them)", () => {
    const r = readDta(readFileSync(new URL("foreign-v6.dta", H)), { encoding: "windows-1252" });
    expect(r.variables.find((v) => v.name === "ff")!.valueLabels).toEqual([{ value: 1, label: "lo" }, { value: 2, label: "hi" }]);
    expect(r.data.ff).toEqual([1, 2, 1, null]);
    expect(r.label).toBe("Old data");
  });
  it("format 119's strLs as haven 2.5.5 writes them (2 + 6 bytes), with a warning", () => {
    const r = readDta(readFileSync(new URL("long-v15.dta", H)));
    expect((r.data.ss as string[]).map((x) => x.length)).toEqual([2045, 2046, 0, 1]);
    expect(r.warnings.join(" ")).toMatch(/2 \+ 6 bytes/);
    expect(readDta(readFileSync(new URL("long-v14.dta", H))).warnings).toEqual([]);
  });
  it("haven's own Japanese files before 118, which haven cannot read (UTF-8 bytes it then reads as windows-1252)", () => {
    for (const v of [8, 10, 12, 13]) {
      const r = readDta(readFileSync(new URL(`japanese-v${v}.dta`, H)));
      expect(r.data.ss).toEqual(["日本語", "café", "plain"]);
      expect(r.variables[0]!.label).toBe("ラベル");
      expect(r.variables[2]!.valueLabels).toEqual([{ value: 1, label: "はい" }, { value: 2, label: "いいえ" }]);
      expect(r.encoding).toBe("utf-8");
    }
  });
});

describe("asFactor with Stata's extended missing values (haven's as_factor of tagged NA; experiments/dta137-probe2, 3)", () => {
  const file = (values: (number | { tag: string } | null)[], labels: [number | { tag: string }, string][]) =>
    readDta(dta({ release: 118, le: true, vars: [{ name: "x", type: "double", lbl: "l" }], rows: values.map((v) => [v]),
      valueLabels: { l: labels } }));
  const levels = (f: ReturnType<typeof file>, mode: "default" | "both" | "labels" | "values") => {
    const a = asFactor(f, { levels: mode });
    return [a.data.x, a.levels.x];
  };
  it("probe 2: tags in the data in the order they occur, after the values", () => {
    const f = file([3, 1, { tag: "c" }, { tag: "a" }, null, { tag: "b" }, 2],
      [[3, "Three"], [{ tag: "c" }, "Cmiss"], [1, "One"], [{ tag: "a" }, "Amiss"], [9, "Unused"], [{ tag: "b" }, "Bmiss"]]);
    expect(levels(f, "default")).toEqual([["Three", "One", "Cmiss", "Amiss", null, "Bmiss", "2"],
      ["One", "2", "Three", "Unused", "Cmiss", "Amiss", "Bmiss"]]);
    expect(levels(f, "both")).toEqual([["[3] Three", "[1] One", "[NA] Cmiss", "[NA] Amiss", null, "[NA] Bmiss", "2"],
      ["[1] One", "2", "[3] Three", "[9] Unused", "[NA] Cmiss", "[NA] Amiss", "[NA] Bmiss"]]);
    expect(levels(f, "labels")).toEqual([["Three", "One", "Cmiss", "Amiss", null, "Bmiss", null],
      ["One", "Three", "Unused", "Amiss", "Bmiss", "Cmiss"]]);
    expect(levels(f, "values")).toEqual([["3", "1", null, null, null, null, "2"], ["1", "2", "3"]]);
  });
  it("probe 3: tags only in the labels, an unlabelled tag, a shared label", () => {
    const g = file([2, 1, null], [[{ tag: "b" }, "Bm"], [1, "One"], [{ tag: "a" }, "Am"]]);
    expect(levels(g, "default")).toEqual([["2", "One", null], ["One", "2", "Am", "Bm"]]);
    expect(levels(g, "labels")).toEqual([[null, "One", null], ["One", "Am", "Bm"]]);
    const h = file([{ tag: "c" }, 1], [[{ tag: "a" }, "Am"], [{ tag: "c" }, "Cm"], [{ tag: "b" }, "Bm"]]);
    expect(levels(h, "default")).toEqual([["Cm", "1"], ["1", "Cm", "Am", "Bm"]]);
    expect(levels(h, "both")).toEqual([["[NA] Cm", "1"], ["1", "[NA] Cm", "[NA] Am", "[NA] Bm"]]);
    expect(levels(h, "values")).toEqual([[null, "1"], ["1"]]);
    const k = file([{ tag: "d" }, { tag: "a" }, 5], [[{ tag: "a" }, "Am"], [5, "Five"]]);
    expect(levels(k, "default")).toEqual([[null, "Am", "Five"], ["Five", "Am"]]);
    expect(levels(k, "both")).toEqual([[null, "[NA] Am", "[5] Five"], ["[5] Five", "[NA] Am"]]);
    const m = file([1, { tag: "a" }, { tag: "a" }], [[1, "Same"], [{ tag: "a" }, "Same"]]);
    expect(levels(m, "default")).toEqual([["Same", "Same", "Same"], ["Same"]]);
    expect(levels(m, "both")).toEqual([["[1] Same", "[NA] Same", "[NA] Same"], ["[1] Same", "[NA] Same"]]);
    expect(levels(m, "values")).toEqual([["1", null, null], ["1"]]);
  });
});
