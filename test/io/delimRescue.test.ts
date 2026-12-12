// Beyond R: the readers of /io on text R reads wrongly or not at all. The encoding found for Japanese text that does
// not declare one (a broken byte, a short Shift_JIS text that is also valid UTF-8, EUC-JP), and broken CSV read as far
// as it goes by default (strict: true gives R's behaviour, compared with R in test/io/delim.test.ts and
// test/fuzz1351-io-delim.test.ts): a quote never closed, short and long lines, names missing, values not of their
// colClasses, missing and repeated row names. The values expected are those of the text as written.
import { execFileSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { readCsv, readTable } from "../../src/entries/io.js";
import { chooseEncoding } from "../../src/io/encoding.js";

const utf8 = (s: string) => new TextEncoder().encode(s);
// (Shift_JIS and EUC-JP bytes from iconv, which macOS and Linux both have)
const iconv = (s: string, to: string) => new Uint8Array(execFileSync("iconv", ["-f", "UTF-8", "-t", to], { input: s }));
const sjis = (s: string) => iconv(s, "CP932");

describe("the encoding of text that does not declare one", () => {
  it("a UTF-8 file with a broken byte stays UTF-8: the byte is U+FFFD, a warning names its line", () => {
    const good = utf8("名前,値\n山田,1\n佐藤,2\n");
    const broken = new Uint8Array([...good.slice(0, -3), 0xff, ...good.slice(-3)]);
    const r = readCsv(broken);
    expect(r.encoding).toBe("utf-8");
    expect(r.data).toEqual({ 名前: ["山田", "佐藤�"], 値: [1, 2] });
    expect(r.warnings).toEqual(['the text was read as UTF-8, the encoding it fits best; 1 sequence is not valid UTF-8 (line 3): read as "�"']);
  });

  it("a Shift_JIS file with a broken byte stays Shift_JIS", () => {
    const good = sjis("名前,値\n山田,1\n佐藤,2\n");
    // (a byte 0x80 after 山田: not a Shift_JIS character)
    const broken = new Uint8Array([...good.slice(0, 12), 0x80, ...good.slice(12)]);
    const r = readCsv(broken);
    expect(r.encoding).toBe("shift_jis");
    expect(r.data.名前).toEqual(["山田\ufffd", "佐藤"]);
    expect(r.warnings[0]).toMatch(/^the text was read as Shift_JIS, the encoding it fits best; 1 sequence is not valid Shift_JIS \(line 2\)/);
  });

  it("EUC-JP is found", () => {
    const r = readCsv(iconv("名前,値\n山田,1\nひらがな,2\n", "EUC-JP"));
    expect(r.encoding).toBe("euc-jp");
    expect(r.data).toEqual({ 名前: ["山田", "ひらがな"], 値: [1, 2] });
    expect(r.warnings).toEqual(["the text was read as EUC-JP (it is not valid UTF-8, and EUC-JP fits it better than Shift_JIS); if the text is not Japanese (Chinese or Korean, say), give its encoding (\"GB18030\", \"Big5\", \"EUC-KR\")"]);
  });

  it("a short Shift_JIS text that is also valid UTF-8 is read as UTF-8 with a warning; encoding: \"CP932\" reads it", () => {
    const bytes = sjis("x\nﾃｽ\n");
    const r = readCsv(bytes);
    expect(r.encoding).toBe("utf-8");
    expect(r.warnings).toEqual(['the text was read as UTF-8, but it has no Japanese as UTF-8 and is also valid Shift_JIS: give encoding: "CP932" if it looks garbled']);
    expect(readCsv(bytes, { encoding: "CP932" }).data).toEqual({ x: ["ﾃｽ"] });
  });

  it("long Latin text in UTF-8 is not ambiguous, and Latin-1 is windows-1252", () => {
    expect(chooseEncoding([utf8("é".repeat(40))])).toEqual({ encoding: "utf-8", invalid: 0, ambiguous: false });
    expect(chooseEncoding([new Uint8Array([0x63, 0x61, 0x66, 0xe9, 0x2c, 0x0a, 0xe0, 0x20, 0xe8, 0x0a])]).encoding).toBe("windows-1252");
  });

  it("an encoding given: broken bytes are U+FFFD with a warning", () => {
    const good = utf8("a\nあ\n");
    const r = readCsv(new Uint8Array([...good.slice(0, 2), 0xff, ...good.slice(2)]), { encoding: "UTF-8" });
    expect(r.data.a).toEqual(["�あ"]);
    expect(r.warnings).toEqual(['1 sequence is not valid UTF-8 (line 2): read as "�"']);
  });

  it("a string cut in the middle of a character (a fixed-width field of SPSS or SAS) does not spoil the others", () => {
    const cut = sjis("漢字").slice(0, -1);
    expect(chooseEncoding([sjis("日本語"), sjis("ひらがな"), cut])).toEqual({ encoding: "shift_jis", invalid: 1, ambiguous: false });
  });
});

describe("broken CSV, read as far as it goes (strict: true gives R's behaviour)", () => {
  it("a quote never closed is a character (R: no data at all)", () => {
    const text = 'a,b\n"x,1\n2,3\n4,5\n';
    expect(readCsv(text, { strict: true }).nrow).toBe(0);
    const r = readCsv(text);
    expect(r.data).toEqual({ a: ['"x', "2", "4"], b: [1, 3, 5] });
    expect(r.warnings).toEqual(["a quote is never closed (line 2): it was read as a character"]);
  });

  it("a quote never closed further down (R: the rest of the text in one field)", () => {
    const text = `a,b\n${Array.from({ length: 8 }, (_, i) => `${i},x`).join("\n")}\n8,"y\n9,z\n`;
    expect(readCsv(text, { strict: true }).nrow).toBe(9);
    const r = readCsv(text);
    expect(r.nrow).toBe(10);
    expect(r.data.b!.slice(-2)).toEqual(['"y', "z"]);
    expect(r.warnings).toEqual(["a quote is never closed (line 10): it was read as a character"]);
  });

  it("a short line without fill is filled (R: an error)", () => {
    expect(() => readTable("1 2 3\n4 5\n", { strict: true })).toThrow("line 2 did not have 3 elements");
    const r = readTable("1 2 3\n4 5\n");
    expect(r.data).toEqual({ V1: [1, 4], V2: [2, 5], V3: [3, null] });
    expect(r.warnings).toEqual(["line 2 has fewer than 3 fields: the others were read as missing (as fill does)"]);
  });

  it("a longer line further down adds a column (R: wrapped into a row of its own)", () => {
    const text = "a,b\n1,2\n3,4\n5,6\n7,8\n9,10\n11,12,13\n";
    const rr = readCsv(text, { strict: true });
    expect(rr.nrow).toBe(7);
    expect(rr.data.a!.slice(-2)).toEqual([11, 13]);
    const r = readCsv(text);
    expect(r.data).toEqual({ a: [1, 3, 5, 7, 9, 11], b: [2, 4, 6, 8, 10, 12], V3: [null, null, null, null, null, 13] });
    expect(r.warnings).toEqual(["line 7 has more fields than the 2 columns: the columns V3 were added"]);
  });

  it("more fields than names in the first lines: the others are named (R: an error)", () => {
    expect(() => readCsv("a,b\n1,2,3,4\n", { strict: true })).toThrow("more columns than column names");
    const r = readCsv("a,b\n1,2,3,4\n");
    expect(r.data).toEqual({ a: [1], b: [2], V3: [3], V4: [4] });
    expect(r.warnings).toEqual(["the first lines have 4 fields but there are 2 names: the other columns were named V3 to V4"]);
    // (one field more than the names is R's row names, not a repair)
    expect(readCsv("a,b\nr1,1,2\n").rowNames).toEqual(["r1"]);
  });

  it("a value not of its colClasses is missing (R: an error)", () => {
    expect(() => readCsv("a\n1\nx\n3\n", { colClasses: "integer", strict: true })).toThrow("scan() expected 'an integer', got 'x'");
    const r = readCsv("a\n1\nx\n3\n", { colClasses: "integer" });
    expect(r.data).toEqual({ a: [1, null, 3] });
    expect(r.warnings).toEqual(["column a: 1 value is not an integer (line 3): read as NA"]);
  });

  it("repeated and missing row names are made unique (R: an error)", () => {
    expect(() => readCsv("id,v\nx,1\nx,2\n", { rowNames: 1, strict: true })).toThrow("duplicate 'row.names' are not allowed");
    // (an empty field is the row name "", as in R; NA is a missing one)
    const r = readCsv("id,v\nx,1\nx,2\nNA,3\n", { rowNames: 1 });
    expect(r.rowNames).toEqual(["x", "x.1", "NA"]);
    expect(r.data).toEqual({ v: [1, 2, 3] });
    expect(r.warnings).toEqual(['the row names of line 4 are missing: read as "NA"', 'row names are repeated: made unique ("x" -> "x.1")']);
  });

  it("text R reads without trouble is read the same either way", () => {
    for (const text of ["a,b\n1,x\n2,y\n", "a,b\n1,2\n3\n", "a,b\nr1,1,2\nr2,3,4\n", 'a,b\n"x ""q""",1\n']) {
      expect(readCsv(text)).toEqual(readCsv(text, { strict: true }));
    }
  });
});
