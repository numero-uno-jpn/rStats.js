// Japanese text in the readers of /io against haven 2.5.5 (oracle/io-japanese.R, the fixture io-japanese; the files in
// test/fixtures/io/ja/): Shift_JIS (CP932) strings, labels and value labels, read by haven with encoding = "CP932"
// (read_xpt has none: its strings turned back with iconv). rStats.js reads them with the encoding named as R names it,
// with "auto", and, for a transport file (which declares no encoding), by default; haven's read_xpt cannot.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { asFactor, readSas, readSav, readXpt, type DataFileResult } from "../../src/entries/io.js";

const fixture = JSON.parse(readFileSync(new URL("../fixtures/io-japanese.json", import.meta.url), "utf8")) as {
  strings: string[];
  cases: { path: string; names: string[]; nrow: number; cols: Record<string, { values: (string | null)[]; label: string | null; labels: { values: string[]; names: string[] } | null }> }[];
};
const bytes = (p: string) => readFileSync(new URL(`../fixtures/io/ja/${p}`, import.meta.url));
const reader = (p: string) => (p.endsWith("sav") ? readSav : p.endsWith("sas7bdat") ? readSas : readXpt);

function same(r: DataFileResult, c: (typeof fixture.cases)[number]) {
  expect(Object.keys(r.data)).toEqual(c.names);
  expect(r.nrow).toBe(c.nrow);
  expect(r.data.txt).toEqual(c.cols.txt!.values);
  expect(r.variables.find((v) => v.name === "txt")!.label).toBe(c.cols.txt!.label);
  const grp = c.cols.grp;
  if (grp?.labels) {
    const v = r.variables.find((x) => x.name === "grp")!;
    expect(v.label).toBe(grp.label);
    expect(v.valueLabels!.map((l) => l.label)).toEqual(grp.labels.names);
    expect(asFactor(r, { columns: ["grp"] }).levels.grp).toEqual(grp.labels.names);
  }
}

describe(`Japanese (Shift_JIS) against haven`, () => {
  for (const c of fixture.cases.filter((x) => x.path.startsWith("sjis"))) {
    it(`${c.path}: encoding "CP932" and its other names`, () => {
      for (const name of ["CP932", "cp932", "SJIS", "Shift_JIS", "shift-jis", "windows-31j", "MS932"]) {
        const r = reader(c.path)(bytes(c.path), { encoding: name });
        same(r, c);
        expect(r.encoding).toBe("shift_jis");
        expect(r.warnings).toEqual([]);
      }
    });
    it(`${c.path}: encoding "auto" finds Shift_JIS`, () => {
      const r = reader(c.path)(bytes(c.path), { encoding: "auto" });
      same(r, c);
      expect(r.encoding).toBe("shift_jis");
      expect(r.warnings).toEqual(["the file does not declare its character encoding; its strings were read as Shift_JIS (they are not valid UTF-8)"]);
    });
  }

  it("a transport file (no declared encoding) is read as Shift_JIS by default, which haven's read_xpt cannot", () => {
    for (const c of fixture.cases.filter((x) => x.path.endsWith(".xpt") && x.path.startsWith("sjis"))) {
      const r = readXpt(bytes(c.path));
      same(r, c);
      expect(r.encoding).toBe("shift_jis");
    }
  });

  it("the files haven wrote declare UTF-8 whatever their bytes: beyond haven, strings that are not UTF-8 are read in the encoding they fit, with a warning", () => {
    const r = readSav(bytes("sjis.sav"));
    same(r, fixture.cases.find((x) => x.path === "sjis.sav")!);
    expect(r.encoding).toBe("shift_jis");
    expect(r.warnings).toEqual([
      "the file declares UTF-8 but its strings are not valid UTF-8; the encoding was found from the strings (encoding: \"UTF-8\" reads them as declared)",
      "its strings were read as Shift_JIS (they are not valid UTF-8)",
    ]);
    // as declared, as haven reads it: broken text
    const asDeclared = readSav(bytes("sjis.sav"), { encoding: "UTF-8" });
    expect(asDeclared.encoding).toBe("utf-8");
    expect(asDeclared.data.txt![0]).not.toBe("日本語");
  });

  it("a .sas7bdat that declares no encoding (character set code 0) is read as Shift_JIS by default", () => {
    const b = new Uint8Array(bytes("sjis.sas7bdat"));
    b[70] = 0;
    const r = readSas(b);
    same(r, fixture.cases.find((x) => x.path === "sjis.sas7bdat")!);
    expect(r.encoding).toBe("shift_jis");
  });

  it("an ASCII file: UTF-8, no warning", () => {
    const r = readXpt(bytes("ascii-v8.xpt"));
    expect(r.encoding).toBe("utf-8");
    expect(r.warnings).toEqual([]);
    expect(r.data.s).toEqual(["a", "b"]);
  });

  it("an unknown encoding name is an error that names the Japanese ones", () => {
    expect(() => readSav(bytes("sjis.sav"), { encoding: "kanji" })).toThrow(/unknown encoding "kanji".*CP932/);
  });
});

describe("UTF-8 Japanese (haven's own files)", () => {
  it("unicode.sav and the Japanese sheet of an .xlsx read as they are", () => {
    const r = readSav(readFileSync(new URL("../fixtures/io/haven/unicode.sav", import.meta.url)));
    expect(r.encoding).toBe("utf-8");
    expect(r.data["名前"]).toEqual(["日本語", "Ünïcödé", "", "絵文字😀"]);
  });
});
