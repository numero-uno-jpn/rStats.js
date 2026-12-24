// The readers of /io: findings IO1 to IO14 of the review of 2026-12-23 (experiments/review3/io.md). The files are built
// in memory (test/helpers/dataFiles.mjs) from the public descriptions of the formats; what each holds is written there.
import { describe, expect, it } from "vitest";
import { excelSheets, readCsv, readPor, readSas, readSav, readXlsx } from "../src/entries/io.js";
// @ts-expect-error (plain JavaScript)
import * as files from "./helpers/dataFiles.mjs";

const { sav, sas, por, str, b30, book, encode } = files as Record<string, (...a: unknown[]) => never>;
const sjis = (s: string): Uint8Array => encode!("shift_jis", s);
const latin = (s: string): Uint8Array => encode!("windows-1252", s);
const cell = (at: string, value: string | number, type = "", style: number | "" = ""): string =>
  `<c r="${at}"${style === "" ? "" : ` s="${style}"`}${type ? ` t="${type}"` : ""}><v>${value}</v></c>`;
const column = (cells: string[]): string => ["<c r=\"A1\" t=\"str\"><v>x</v></c>", ...cells].map((c, i) => `<row r="${i + 1}">${c}</row>`).join("");

describe("readPor", () => {
  it("the characters of places 148 to 155 of the portable set: ? ` : # @ ' = and the double quote", () => {
    const text = "a?`:#@'=\"z_>";
    const S = str as unknown as (s: string) => string, N = b30 as unknown as (x: number) => string;
    const f = N(1) + N(20) + N(0);
    const file = por!("4" + N(1) + "7" + N(20) + S("Q") + f + f + "C" + S("Male or female?") + "F" + S(text) + S("don't know"));
    const r = readPor(file);
    expect(r.data.Q).toEqual([text, "don't know"]);
    expect(r.variables[0]!.label).toBe("Male or female?");
  });
});

describe("readXlsx", () => {
  const value = (format: string): unknown => {
    const r = readXlsx(book!({ fmts: [format], rows: column([cell("A2", 1234.5, "", 1)]) }));
    return [r.columns[0]!.type, r.data.x![0]];
  };
  it("a blank as wide as a character (_D) or a fill character (*s) is no part of a date", () => {
    for (const f of ["#,##0.00\\ _D_M", "_-* #,##0.00\\ _D_M_-;-* #,##0.00\\ _D_M_-", "_P_t_s0.0", "0_m_k", "*d0", "_\"0.0", "0\"d\"", "_(0_)"]) expect(value(f)).toEqual(["numeric", 1234.5]);
    // 1234.5 days from 1899-12-30: 1903-05-18 12:00 UTC (readxl: experiments/fix1492/J9/03-readxl.txt)
    for (const f of ["yyyy-mm-dd", "_-dd/mm/yy_-", "\"on\" d mmm", "[hh]:mm", "[$-411]ggge\\年m\\月d\\日"]) expect(value(f)).toEqual(["date", Date.UTC(1903, 4, 18, 12) / 1000]);
  });
  it("a workbook with a chart sheet", () => {
    const chart = { rels: '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/chartsheet" Target="chartsheets/sheet1.xml"/>', files: { "xl/chartsheets/sheet1.xml": "<chartsheet/>" } };
    const b = book!({ rows: column([cell("A2", 7)]), extraSheet: '<sheet name="Chart1" sheetId="2" r:id="rId2"/>', ...chart });
    expect(excelSheets(b)).toEqual(["S", "Chart1"]); // as readxl (02-readxl.txt)
    expect(readXlsx(b).data).toEqual({ x: [7] });
    expect(() => readXlsx(b, { sheet: "Chart1" })).toThrow(/"Chart1" is a chart sheet.*the worksheets are "S"/);
    expect(() => readXlsx(b, { sheet: 2 })).toThrow(/chart sheet/);
  });
  it("an apostrophe in the sheet's name of a range is written twice, as Excel does", () => {
    const b = book!({ name: "John's", rows: column([cell("A2", 7), cell("A3", 8)]) });
    expect(readXlsx(b, { range: "'John''s'!A1:A2" }).data).toEqual({ x: [7] });
    expect(readXlsx(b, { range: "John's!A1:A2" }).data).toEqual({ x: [7] });
  });
  it("the escapes _xHHHH_ of a formula's text, as of the other strings", () => {
    const b = book!({ strings: ["<t>a_x000D_b</t>"], rows: column([cell("A2", "a_x000D_b", "str"), cell("A3", 0, "s"), cell("A4", "_x005F_x000D_", "str")]) });
    expect(readXlsx(b).data.x).toEqual(["a\rb", "a\rb", "_x000D_"]);
  });
});

describe("Shift_JIS files", () => {
  const vars = () => [{ name: "X", label: "性別" }, { name: "S", width: 8 }], rows = [[1, "東京"], [2, "大阪"]];
  const read = (o: object, options = {}) => readSav(sav!({ vars: vars(), rows, encode: sjis, ...o }), options);
  it("readSav: a file that declares UTF-8 wrongly, however it writes the name", () => {
    for (const enc of ["UTF-8", "utf-8", "UTF8"]) {
      const r = read({ enc });
      expect(r.data.S).toEqual(["東京", "大阪"]);
      expect(r.encoding).toBe("shift_jis");
      expect(r.warnings[0]).toContain("declares UTF-8 but");
    }
    expect(read({ encode: undefined, enc: "UTF-8" }).encoding).toBe("utf-8");
    expect(read({ enc: "CP932" })).toMatchObject({ encoding: "shift_jis", warnings: [] });
  });
  it("readSav: a file that only says ASCII (codes 2 and 3)", () => {
    for (const charset of [2, 3]) {
      const r = read({ enc: null, charset });
      expect(r.data.S).toEqual(["東京", "大阪"]);
      expect(r.variables[0]!.label).toBe("性別");
      expect(r.warnings[0]).toMatch(/Shift_JIS/);
    }
  });
  it("readSav: Latin text of such a file stays windows-1252 without a warning, also where it is valid Shift_JIS", () => {
    const words = ["Müller", "it’s", "éléments", "étés", "Müllers"];
    const r = readSav(sav!({ vars: [{ name: "S", width: 12, label: "Größe" }], rows: words.map((w) => [w]), encode: latin, enc: null, charset: 2 }));
    expect(r).toMatchObject({ data: { S: words }, encoding: "windows-1252", warnings: [] });
    expect(r.variables[0]!.label).toBe("Größe");
  });
  it("names that differ in a byte A-Z or a-z", () => {
    expect(readSav(sav!({ vars: [{ name: "ア" }, { name: "ヂ" }], rows: [[1, 2]], encode: sjis, enc: null, info3: false })).data).toEqual({ ア: [1], ヂ: [2] });
    const long = { vars: [{ name: "ア", long: "アあ" }, { name: "ヂ", long: "ヂい" }], rows: [[1, 2]], encode: sjis, enc: null, charset: 932 };
    for (const o of [{}, { encoding: "auto" }]) expect(readSav(sav!(structuredCloneLike(long)), o).data).toEqual({ アあ: [1], ヂい: [2] });
    const s = { vars: [{ name: "ア", label: "氏名" }, { name: "ヂ", char: 8 }], rows: [[1, "東京"]], enc: sjis, label: "データ" };
    for (const [encCode, o] of [[0, {}], [138, {}], [138, { encoding: "auto" }]] as const) expect(readSas(sas!({ ...s, encCode }), o).data).toEqual({ ア: [1], ヂ: ["東京"] });
  });
  it("readSas: a wrong declaration of UTF-8 that makes two names one", () => {
    const f = sas!({ vars: [{ name: "あい" }, { name: "売上", char: 8 }], rows: [[1, "東京"]], encCode: 20, enc: sjis });
    const r = readSas(f);
    expect(r.data).toEqual({ あい: [1], 売上: ["東京"] });
    expect(r.warnings[0]).toContain("declares UTF-8 but");
    expect(() => readSas(f, { encoding: "UTF-8" })).toThrow(/duplicate variable names/);
  });
  it("names that are the same are still refused", () => {
    expect(() => readSas(sas!({ vars: [{ name: "ab" }, { name: "AB" }], rows: [[1, 2]], encCode: 0 }))).toThrow(/duplicate/);
  });
  function structuredCloneLike<T extends { vars: object[] }>(f: T): T {
    return { ...f, vars: f.vars.map((v) => ({ ...v })) };
  }
});

describe("limits and escapes", () => {
  it("readSav: more than 10 million cells", () => {
    // 100,000 rows of 101 numbers, one byte each in the row compression (101 is the number 1)
    const vars = Array.from({ length: 101 }, (_, j) => ({ name: `V${j}` }));
    const head = sav!({ vars, rows: [], comp: 1, ncases: 100_000 }) as Uint8Array;
    const all = new Uint8Array(head.length + 10_100_000).fill(101);
    all.set(head);
    const r = readSav(all, { nMax: 3, colSelect: ["V100"] });
    expect(r.data).toEqual({ V100: [1, 1, 1] });
  }, 60_000);
  it("readCsv: octal and hexadecimal escapes (allowEscapes)", () => {
    const read = (t: string) => readCsv(`a,b\n${t},1\n`, { allowEscapes: true }).data.a![0];
    expect(read("x\\x2Ay")).toBe("x*y");
    expect(read("x\\040y")).toBe("x y");
    expect(read('"\\101\\x41\\7"')).toBe("AA\x07");
    expect(read("a\\tb\\\\c")).toBe("a\tb\\c");
  });
});
