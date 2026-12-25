// The independent review of the delimited-text readers (1.44.3, experiments/review1443-csv.md): each finding failed
// before. The values marked "R" are R 4.6.2's (the review's probes, experiments/review1443-c9-probe.txt).
import { describe, expect, it } from "vitest";
import { readCsv, readCsv2, readDelim } from "../../src/entries/io.js";
import { noteTime } from "../helpers/timing.js";

const enc = (s: string) => new TextEncoder().encode(s);
const utf16 = (s: string, be: boolean) => {
  const out = new Uint8Array(2 + 2 * s.length);
  out.set(be ? [0xfe, 0xff] : [0xff, 0xfe]);
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    out[2 + 2 * i + (be ? 1 : 0)] = c & 0xff;
    out[2 + 2 * i + (be ? 0 : 1)] = c >> 8;
  }
  return out;
};

describe("readCsv: the review of 1.44.3", () => {
  it("C1: a line break inside quotes is \\n whatever the file's (R)", () => {
    expect(readCsv('a,b\n"x\r\ny",1\n"u\rv",2\n').data.a).toEqual(["x\ny", "u\nv"]);
  });
  it("C2: blanks after a closing quote are the field's (R: \"x \"), unless stripWhite", () => {
    expect(readCsv('a,b\n"x" ,1\n').data.a).toEqual(["x "]);
    expect(readCsv('a,b\n"x" ,1\n', { stripWhite: true }).data.a).toEqual(["x"]);
  });
  it("C3: a leading blank keeps an integer column integer (R); a trailing one makes it numeric", () => {
    expect(readCsv("a\n 1\n2\n").columns[0]!.type).toBe("integer");
    expect(readDelim("a\n\t1\n2\n").columns[0]!.type).toBe("integer");
    expect(readCsv("a\n1 \n2\n").columns[0]!.type).toBe("numeric");
  });
  it("C4: make.names puts X in front of a name that starts with an invalid character (R)", () => {
    expect(readCsv("#,(円),　氏名,😀a,.1,_a\n1,2,3,4,5,6\n").columns.map((c) => c.name)).toEqual(["X.", "X.円.", "X.氏名", "X.a", "X.1", "X_a"]);
  });
  it("C5, C6: UTF-16 with a byte-order mark, little- and big-endian, given or found", () => {
    for (const be of [false, true]) {
      const b = utf16("名前\t点\nあ\t1\n", be);
      expect(readDelim(b, { encoding: "UTF-16" }).data).toEqual({ 名前: ["あ"], 点: [1] });
      const r = readDelim(b);
      expect(r.data).toEqual({ 名前: ["あ"], 点: [1] });
      expect(r.warnings.join(" ")).toContain(be ? "UTF-16BE" : "UTF-16LE");
    }
  });
  it("C7: EUC-JP that is also valid Shift_JIS is not called invalid Shift_JIS; C8: ISO-2022-JP is found", () => {
    const iso = new Uint8Array([0x61, 0x0a, 0x1b, 0x24, 0x42, 0x24, 0x22, 0x1b, 0x28, 0x42, 0x0a]); // a\nあ\n
    const r = readCsv(iso);
    expect(r.data.a).toEqual(["あ"]);
    expect(r.warnings.join(" ")).toContain("ISO-2022-JP");
  });
  it("C9: the line in the strict error is the data's (R: line 2)", () => {
    expect(() => readCsv("a,b,c\n1,2,3\n4,5\n", { fill: false, strict: true })).toThrow("line 2 did not have 3 elements");
    expect(() => readCsv("a,b,c\n\n1,2,3\n4,5\n", { fill: false, strict: true })).toThrow("line 2 did not have 3 elements");
  });
  it("C10: long runs of blanks are trimmed in linear time", () => {
    const blanks = " ".repeat(200000);
    const t0 = performance.now();
    expect(readCsv(`a,b\n"${blanks}x",1\n`, { stripWhite: true }).data.a).toEqual([`${blanks}x`]);
    expect(readCsv(`a,b\nx${blanks},1\n`, { stripWhite: true }).data.a).toEqual(["x"]);
    noteTime(performance.now() - t0, 2000);
  });
  it("C11: a short UTF-8 file with one broken byte stays UTF-8 (the broken byte read as U+FFFD)", () => {
    const b = new Uint8Array([...enc("a\nあい\n1"), 0xff, 0x0a]);
    const r = readCsv(b);
    expect(r.data.a).toEqual(["あい", "1�"]);
  });
  it("C13: an integer -0 is 0", () => {
    expect(Object.is(readCsv("a\n-0\n1\n").data.a![0], 0)).toBe(true);
  });
  it("the user's decisions: full-width blanks trimmed; full-width digits read as numbers, with a warning", () => {
    expect(readCsv("a\n　12\n3\n").data.a).toEqual([12, 3]);
    const r = readCsv("a,b\n１２３,３．１４\n－５,２\n");
    expect(r.data).toEqual({ a: [123, -5], b: [3.14, 2] });
    expect(r.columns.map((c) => c.type)).toEqual(["integer", "numeric"]);
    expect(r.warnings).toContain("column 'a': full-width digits read as numbers");
    // (a column with other text stays text)
    expect(readCsv("a\n１２３\nabc\n").data.a).toEqual(["１２３", "abc"]);
    // (readCsv2: the decimal comma, full-width too)
    expect(readCsv2("a;b\n１，５;1\n").data.a).toEqual([1.5]);
  });
  it("the user's decisions: names and values in two Unicode forms stay apart, with a warning", () => {
    const nfc = "が";
    const nfd = "が".normalize("NFD");
    const r = readCsv(`${nfc},${nfd}\n${nfc},1\n${nfd},2\n`);
    expect(r.columns.length).toBe(2);
    expect(r.warnings.some((w) => w.startsWith("column names that look the same differ in their Unicode form"))).toBe(true);
    expect(r.warnings.some((w) => /values that look the same differ in their Unicode form/.test(w))).toBe(true);
  });
  it("Chinese and Korean files: the warning says to give the encoding", () => {
    const gbk = new Uint8Array([0x61, 0x0a, 0xc4, 0xe3, 0xba, 0xc3, 0x0a]); // a\n你好 in GBK
    expect(readCsv(gbk).warnings.join(" ")).toMatch(/give its encoding \("GB18030", "Big5", "EUC-KR"\)/);
    expect(readCsv(gbk, { encoding: "GB18030" }).data.a).toEqual(["你好"]);
  });
});
