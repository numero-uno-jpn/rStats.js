// The review of the data-file readers in the debugging stage of 1.44.x (experiments/debug144-review-io.md, I1 to I13):
// each finding on a small corrupt or unusual file built in memory.
import { readFileSync } from "node:fs";
import { deflateRawSync, deflateSync, inflateRawSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { readDta, readPor, readSas, readSav, readXlsx, readXpt } from "../../src/entries/io.js";
import { civilDate, splitDays } from "../../src/io/civil-date.js";
import { BinaryFormatRangeError, BinaryFormatSyntaxError, isBinaryFormatError } from "../../src/io/errors.js";
import { inflateRaw } from "../../src/io/inflate.js";
import { readXptV8 } from "../../src/io/sas-xpt-v8.js";
import { decompressSpssZsavData } from "../../src/io/spss-compression.js";
import { readStataDta } from "../../src/io/stata-dta.js";
import { noteTime } from "../helpers/timing.js";

const fixture = (path: string): Uint8Array => new Uint8Array(readFileSync(new URL(`../fixtures/io/${path}`, import.meta.url)));

/** The error that a call throws (fails the test when it returns) */
function thrown(fn: () => unknown): unknown {
  try {
    fn();
  } catch (error) {
    return error;
  }
  throw new Error("expected the call to throw");
}

// ---- a minimal ZIP writer and reader for .xlsx files ----
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of data) c = CRC_TABLE[(c ^ b) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function unzip(bytes: Uint8Array): Map<string, Uint8Array> {
  const b = Buffer.from(bytes);
  let e = b.length - 22;
  while (b.readUInt32LE(e) !== 0x06054b50) e--;
  const n = b.readUInt16LE(e + 10);
  let o = b.readUInt32LE(e + 16);
  const out = new Map<string, Uint8Array>();
  for (let i = 0; i < n; i++) {
    const method = b.readUInt16LE(o + 10), cs = b.readUInt32LE(o + 20), nl = b.readUInt16LE(o + 28);
    const xl = b.readUInt16LE(o + 30), cl = b.readUInt16LE(o + 32), lo = b.readUInt32LE(o + 42);
    const name = b.toString("utf8", o + 46, o + 46 + nl);
    const d = lo + 30 + b.readUInt16LE(lo + 26) + b.readUInt16LE(lo + 28);
    const raw = b.subarray(d, d + cs);
    out.set(name, new Uint8Array(method === 8 ? inflateRawSync(raw) : raw));
    o += 46 + nl + xl + cl;
  }
  return out;
}
function zip(entries: Map<string, Uint8Array | string>, declared: Record<string, number> = {}): Uint8Array {
  const locals: Buffer[] = [];
  const centrals: Buffer[] = [];
  let off = 0;
  for (const [name, v] of entries) {
    const data = typeof v === "string" ? Buffer.from(v, "utf8") : Buffer.from(v);
    const comp = deflateRawSync(data);
    const crc = crc32(data);
    const usize = declared[name] ?? data.length;
    const nb = Buffer.from(name, "utf8");
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(8, 8);
    lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(comp.length, 18); lh.writeUInt32LE(usize, 22); lh.writeUInt16LE(nb.length, 26);
    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(8, 10);
    ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(comp.length, 20); ch.writeUInt32LE(usize, 24); ch.writeUInt16LE(nb.length, 28);
    ch.writeUInt32LE(off, 42);
    locals.push(lh, nb, comp);
    centrals.push(ch, nb);
    off += 30 + nb.length + comp.length;
  }
  const cd = Buffer.concat(centrals);
  const eo = Buffer.alloc(22);
  eo.writeUInt32LE(0x06054b50, 0); eo.writeUInt16LE(entries.size, 8); eo.writeUInt16LE(entries.size, 10);
  eo.writeUInt32LE(cd.length, 12); eo.writeUInt32LE(off, 16);
  return new Uint8Array(Buffer.concat([...locals, cd, eo]));
}
const XLSX_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>';
const SST = '<?xml version="1.0"?><sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">';
/** types.xlsx with its sheet (and shared strings, styles) replaced */
function workbook(sheetData: string, sharedStrings?: string | null, styles?: (xml: string) => string): Uint8Array {
  const e: Map<string, Uint8Array | string> = unzip(fixture("xlsx/types.xlsx"));
  e.set("xl/worksheets/sheet1.xml", `${XLSX_HEAD}${sheetData}</sheetData></worksheet>`);
  if (sharedStrings === null) e.delete("xl/sharedStrings.xml");
  else if (sharedStrings !== undefined) e.set("xl/sharedStrings.xml", `${SST}${sharedStrings}</sst>`);
  if (styles) e.set("xl/styles.xml", styles(Buffer.from(e.get("xl/styles.xml") as Uint8Array).toString("utf8")));
  return zip(e);
}

// ---- a Stata format-120 file of alias variables only (little-endian) ----
function dta120Aliases(k: number, nobs: number): Uint8Array {
  const out: number[] = [];
  const map: number[] = new Array(14).fill(0);
  let mapAt = 0;
  const text = (s: string) => { for (const ch of s) out.push(ch.charCodeAt(0)); };
  const u16 = (v: number) => out.push(v & 0xff, v >>> 8);
  const u64 = (v: number) => { const b = new Uint8Array(8); new DataView(b.buffer).setBigUint64(0, BigInt(v), true); out.push(...b); };
  const field = (s: string, len: number) => { for (let i = 0; i < len; i++) out.push(i < s.length ? s.charCodeAt(i) : 0); };
  const at = (i: number) => { map[i] = out.length; };
  at(0); text("<stata_dta><header><release>120</release><byteorder>LSF</byteorder><K>"); u16(k);
  text("</K><N>"); u64(nobs); text("</N><label>"); u16(0); text("</label><timestamp>"); out.push(0); text("</timestamp></header>");
  at(1); text("<map>"); mapAt = out.length; for (let i = 0; i < 14; i++) u64(0); text("</map>");
  at(2); text("<variable_types>"); for (let i = 0; i < k; i++) u16(65525); text("</variable_types>");
  at(3); text("<varnames>"); for (let i = 0; i < k; i++) field(`a${i}`, 129); text("</varnames>");
  at(4); text("<sortlist>"); for (let i = 0; i <= k; i++) u16(0); text("</sortlist>");
  at(5); text("<formats>"); for (let i = 0; i < k; i++) field("%9.0g", 57); text("</formats>");
  at(6); text("<value_label_names>"); for (let i = 0; i < k; i++) field("", 129); text("</value_label_names>");
  at(7); text("<variable_labels>"); for (let i = 0; i < k; i++) field("", 321); text("</variable_labels>");
  at(8); text("<characteristics></characteristics>");
  at(9); text("<data></data>");
  at(10); text("<strls></strls>");
  at(11); text("<value_labels></value_labels>");
  at(12); text("</stata_dta>");
  at(13);
  const bytes = new Uint8Array(out);
  const view = new DataView(bytes.buffer);
  map.forEach((v, i) => view.setBigUint64(mapAt + 8 * i, BigInt(v), true));
  return bytes;
}

describe("debug 1.44.x: the data-file readers (experiments/debug144-log.md I1-I13)", () => {
  it("I1: a .sav cut right after the header is the library's error, not a TypeError", () => {
    for (const f of ["labels.sav", "basic.sav", "long.sav", "empty0.sav", "basic.zsav"]) {
      const e = thrown(() => readSav(fixture(`haven/${f}`).slice(0, 176)));
      expect(isBinaryFormatError(e), f).toBe(true);
      expect((e as BinaryFormatSyntaxError).code).toMatch(/MISSING_DICTIONARY_TERMINATOR|TRUNCATED/);
    }
  });

  it("I2: an XPORT V8 file with fewer rows than its OBSV8 header declares is a truncated file", () => {
    for (const f of ["many-v8.xpt", "basic-v8.xpt", "long32-v8.xpt"]) {
      const b = fixture(`haven/${f}`);
      const full = readXpt(b).nrow;
      expect(full).toBeGreaterThan(0);
      const ok: number[] = [];
      for (let n = 80; n < b.length; n += 80) {
        try { readXpt(b.slice(0, n)); ok.push(n); } catch (e) { expect(isBinaryFormatError(e)).toBe(true); }
      }
      expect(ok, f).toEqual([]);
    }
    const e = thrown(() => readXptV8(fixture("haven/basic-v8.xpt").slice(0, 1600)));
    expect(e).toBeInstanceOf(BinaryFormatRangeError);
    expect((e as BinaryFormatRangeError).code).toBe("TRUNCATED_OBSERVATION_DATA");
  });

  it("I2: the declared count settles an ambiguous end; without one the reading is as before", () => {
    const b = fixture("haven/blankend-v8.xpt");
    // declared 3: the last row is blank (the .sas7bdat of the same data has 3 rows)
    expect(readXptV8(b).nrow).toBe(3);
    // haven's reading (D1374) is kept by "fewest" and readXpt
    expect(readXptV8(b, { ambiguousRows: "fewest" }).nrow).toBe(2);
    expect(readXpt(b).nrow).toBe(2);
    // the count blanked: ambiguous, as before
    const s = Buffer.from(b).toString("latin1");
    const obs = s.indexOf("HEADER RECORD*******OBSV8");
    const blanked = b.slice();
    blanked.fill(0x20, obs + 48, obs + 63);
    expect((thrown(() => readXptV8(blanked)) as BinaryFormatRangeError).code).toBe("AMBIGUOUS_ROW_COUNT");
    expect(readXptV8(blanked, { ambiguousRows: "fewest" }).nrow).toBe(2);
  });

  it("I3: a .dta whose rows take 0 bytes gives nobs rows without a loop over them", () => {
    const format114 = (nobs: number) => {
      const b = new Uint8Array(116);
      b[0] = 114; b[1] = 2; b[2] = 1;
      new DataView(b.buffer).setUint32(6, nobs, true);
      return b;
    };
    const small = readDta(format114(5));
    expect(small.nrow).toBe(5);
    expect(Object.keys(small.data)).toEqual([]);
    const t0 = performance.now();
    const big = readDta(format114(2 ** 32 - 1));
    expect(big.nrow).toBe(4294967295);
    noteTime(performance.now() - t0, 2000);

    // alias variables only (format 120): columns of nobs missing values
    const alias = readStataDta(dta120Aliases(2, 3));
    expect(alias.nobs).toBe(3);
    expect(alias.columns).toEqual([[null, null, null], [null, null, null]]);
    expect(alias.warnings.join(" ")).toMatch(/alias variables/);
    const tooMany = thrown(() => readStataDta(dta120Aliases(1, 2 ** 31)));
    expect(tooMany).toBeInstanceOf(BinaryFormatRangeError);
    expect((tooMany as BinaryFormatRangeError).code).toBe("ROW_LIMIT");
    expect(readStataDta(dta120Aliases(0, 2 ** 53 - 1)).nobs).toBe(2 ** 53 - 1);
  });

  it("I4: the phonetic runs (<rPh>, <phoneticPr>) are not part of a shared string", () => {
    const b = workbook('<row r="1"><c r="A1" t="s"><v>0</v></c></row><row r="2"><c r="A2" t="s"><v>1</v></c></row>',
      '<si><t>name</t></si><si><t>山田</t><rPh sb="0" eb="2"><t>ヤマダ</t></rPh><phoneticPr fontId="1" type="noConversion"/></si>');
    expect(readXlsx(b).data).toEqual({ name: ["山田"] });
    const runs = workbook('<row r="1"><c r="A1" t="s"><v>0</v></c></row><row r="2"><c r="A2" t="s"><v>1</v></c></row>',
      '<si><t>name</t></si><si><r><t>東京</t></r><r><t>都</t></r><rPh sb="0" eb="2"><t>トウキョウ</t></rPh><rPh sb="2" eb="3"><t>ト</t></rPh></si>');
    expect(readXlsx(runs).data).toEqual({ name: ["東京都"] });
  });

  it("I5: an empty run <t/> is the empty string", () => {
    const b = workbook('<row r="1"><c r="A1" t="s"><v>0</v></c><c r="B1" t="inlineStr"><is><t>B</t></is></c></row>' +
      '<row r="2"><c r="A2" t="s"><v>1</v></c><c r="B2" t="inlineStr"><is><r><t xml:space="preserve"/></r><r><t>xyz</t></r></is></c></row>',
      '<si><t>name</t></si><si><r><t/></r><r><rPr><b/></rPr><t>abc</t></r></si>');
    expect(readXlsx(b).data).toEqual({ name: ["abc"], B: ["xyz"] });
  });

  it("I6: a missing closing tag is the library's error, found in one linear pass", () => {
    const n = 8000; // took 0.8 s (rows) and seconds (cells, shared strings at 32000) before
    let rows = "";
    for (let i = 1; i <= n; i++) rows += `<row r="${i}"><c r="A${i}"><v>${i}</v></c>`;
    let cells = '<row r="1">';
    for (let i = 1; i <= 4 * n; i++) cells += `<c r="A1"><v>${i}</v>`;
    let strings = "";
    for (let i = 1; i <= 4 * n; i++) strings += `<si><t>x${i}</t>`;
    const cases: [string, Uint8Array][] = [
      ["row", workbook(rows, null)],
      ["c", workbook(`${cells}</row>`, null)],
      ["si", workbook('<row r="1"><c r="A1" t="s"><v>0</v></c></row>', strings)],
      // one row without its end among closed rows
      ["row", workbook('<row r="1"><c r="A1"><v>1</v></c><row r="2"><c r="A2"><v>2</v></c></row>', null)],
    ];
    for (const [tag, b] of cases) {
      const t0 = performance.now();
      const e = thrown(() => readXlsx(b));
      noteTime(performance.now() - t0, 1000);
      expect(e).toBeInstanceOf(BinaryFormatSyntaxError);
      expect((e as BinaryFormatSyntaxError).code).toBe("MALFORMED_XML");
      expect((e as Error).message).toContain(`<${tag}>`);
    }
    // closed rows of the same size are read
    let closed = '<row r="1"><c r="A1" t="inlineStr"><is><t>v</t></is></c></row>';
    for (let i = 2; i <= n; i++) closed += `<row r="${i}"><c r="A${i}"><v>${i}</v></c></row>`;
    const r = readXlsx(workbook(closed, null));
    expect(r.nrow).toBe(n - 1);
    expect(r.data.v![n - 2]).toBe(n);
  });

  it("I7: a used range of more than 2^27 cells is refused before it is allocated", () => {
    const sheet = (rows: number) => `<row r="1"><c r="XFD1"><v>1</v></c></row><row r="${rows}"><c r="A${rows}"><v>1</v></c></row>`;
    for (const rows of [20000, 1048576]) {
      const e = thrown(() => readXlsx(workbook(sheet(rows), null)));
      expect(e).toBeInstanceOf(BinaryFormatRangeError);
      expect((e as BinaryFormatRangeError).code).toBe("RANGE_CELL_LIMIT");
      expect((e as Error).message).toMatch(new RegExp(`A2:XFD${rows}.*pass \`range\``));
    }
    const ok = readXlsx(workbook(sheet(100), null));
    expect([ok.nrow, Object.keys(ok.data).length]).toEqual([99, 16384]);
    expect(readXlsx(workbook(sheet(1048576), null), { range: "A1:B3" }).nrow).toBe(2);
  });

  it("I8: value labels are merged in linear time, with the same result", () => {
    // basic.sav with a value-label set of n labels for its first variable (values i mod n/2: the later label wins)
    const b = Buffer.from(fixture("haven/basic.sav"));
    let o = 176;
    for (;;) {
      const t = b.readInt32LE(o);
      if (t === 2) {
        const hasLabel = b.readInt32LE(o + 8), nm = Math.abs(b.readInt32LE(o + 12));
        o += 32;
        if (hasLabel) o += 4 + Math.ceil(b.readUInt32LE(o) / 4) * 4;
        o += nm * 8;
      } else if (t === 3) {
        const n = b.readUInt32LE(o + 4);
        o += 8;
        for (let i = 0; i < n; i++) o += 8 + Math.ceil((b[o + 8]! + 1) / 8) * 8;
        o += 8 + 4 * b.readUInt32LE(o + 4);
      } else if (t === 6) o += 8 + 80 * b.readInt32LE(o + 4);
      else if (t === 7) o += 16 + b.readUInt32LE(o + 8) * b.readUInt32LE(o + 12);
      else if (t === 999) break;
      else throw new Error(`record ${t}`);
    }
    const n = 40000;
    const rec = Buffer.alloc(8 + n * 16 + 12);
    rec.writeInt32LE(3, 0); rec.writeUInt32LE(n, 4);
    for (let i = 0; i < n; i++) {
      rec.writeDoubleLE(i % (n / 2), 8 + i * 16);
      rec[16 + i * 16] = 1;
      rec[17 + i * 16] = i < n / 2 ? 65 : 66;
    }
    const p = 8 + n * 16;
    rec.writeInt32LE(4, p); rec.writeUInt32LE(1, p + 4); rec.writeUInt32LE(1, p + 8);
    const t0 = performance.now();
    const r = readSav(new Uint8Array(Buffer.concat([b.subarray(0, o), rec, b.subarray(o)])));
    noteTime(performance.now() - t0, 1200); // 1.3 s before here, several on a CI runner
    const labels = r.variables[0]!.valueLabels!;
    expect(labels.length).toBe(n / 2);
    expect(labels.every((l, i) => l.value === i && l.label === "B")).toBe(true);

    // .por: a dictionary with basic.por's character table, 1 numeric variable X and n labels
    const src = [...fixture("por/basic.por")].filter((c) => c !== 13 && c !== 10);
    const table = src.slice(200, 456);
    const PA = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz .<(+|&[]!$*);^-/|,%_>`:#@'=\"";
    const enc = (s: string) => [...s].map((c) => table[64 + PA.indexOf(c)]!);
    const b30 = (v: number) => `${v.toString(30).toUpperCase()}/`;
    const str = (s: string) => b30(s.length) + s;
    let t = `SPSSPORTA${str("20261212")}${str("120000")}4${b30(1)}7${b30(0)}${str("X")}5/8/2/5/8/2/`;
    t += `D${b30(1)}${str("X")}${b30(n)}`;
    for (let i = 0; i < n; i++) t += b30(i % (n / 2)) + str(i < n / 2 ? "A" : "B");
    t += `F${b30(1)}${b30(2)}Z`;
    const out = [...src.slice(0, 456), ...enc(t)];
    while (out.length % 80) out.push(enc("Z")[0]!);
    const t1 = performance.now();
    const por = readPor(new Uint8Array(out));
    noteTime(performance.now() - t1, 600); // 1.8 s before
    const porLabels = por.variables[0]!.valueLabels!;
    expect(porLabels.length).toBe(n / 2);
    expect(porLabels.every((l, i) => l.value === i && l.label === "B")).toBe(true);
  });

  it("I9: dates and date-times beyond the range of Date are written with integer arithmetic", () => {
    const dta = readDta(fixture("dta/haven/dates-v13.dta"), { dates: "iso" });
    expect(dta.data.v1![4]).toBe("+4324794792-06-27");
    const vals = ["1", "-1", "0", "60", "2958465.99999999", "1e9", "1e12"];
    let s = '<row r="1"><c r="A1" t="inlineStr"><is><t>d</t></is></c></row>';
    vals.forEach((v, i) => { s += `<row r="${i + 2}"><c r="A${i + 2}" s="2"><v>${v}</v></c></row>`; });
    expect(readXlsx(workbook(s, null), { dates: "iso" }).data.d).toEqual([
      "1900-01-01T00:00:00Z", "1899-12-30T00:00:00Z", "1899-12-31T00:00:00Z", null, "9999-12-31T23:59:59.999Z",
      "+2739807-01-02T00:00:00Z", "+2737908906-12-26T00:00:07.168Z",
    ]);
    // the same strings as Date.prototype.toISOString over the whole range of Date (years -271821 to 275760)
    for (let k = 0; k < 4000; k++) {
      const d = Math.floor(-1e8 + Math.random() * 2e8);
      const iso = new Date(d * 86400000).toISOString();
      expect(civilDate(d)).toBe(iso.slice(0, iso.indexOf("T")));
    }
    expect([civilDate(-719528), civilDate(-719529), civilDate(-1), civilDate(2932897)])
      .toEqual(["0000-01-01", "-000001-12-31", "1969-12-31", "+010000-01-01"]);
    // 400 years are 146097 days, far beyond Date and beyond 2^53 (the year read back as a number)
    const year = (t: string): bigint => BigInt(t.slice(0, -6));
    for (const d of [0, 59, 60, 12345, -12345]) {
      const [y, md] = [year(civilDate(d)), civilDate(d).slice(-5)];
      for (const k of [1e6, 1e10, -1e10]) {
        expect(year(civilDate(d + 146097 * k))).toBe(y + 400n * BigInt(k));
        expect(civilDate(d + 146097 * k).slice(-5)).toBe(md);
      }
      const big = 146097n * 10n ** 30n;
      expect(year(civilDate(BigInt(d) + big))).toBe(y + 400n * 10n ** 30n);
    }
    // a double beyond 2^53 is a whole number, read exactly (2^50 eras of 400 years after 1970-01-01)
    expect(civilDate(146097 * 2 ** 50)).toBe(`+${400n * 2n ** 50n + 1970n}-01-01`);
    expect(splitDays(-1, 86400)).toEqual({ days: -1, rest: 86399 });
    expect(splitDays(2 ** 60, 86400)).toEqual({ days: 2n ** 60n / 86400n, rest: Number(2n ** 60n % 86400n) });
    expect(splitDays(-(2 ** 60), 86400).rest).toBe(86400 - Number(2n ** 60n % 86400n));
  });

  it("I10: the East Asian built-in formats 27-36 and 50-58 are dates unless a <numFmt> defines them", () => {
    const sheet = '<row r="1"><c r="A1" t="inlineStr"><is><t>id14</t></is></c><c r="B1" t="inlineStr"><is><t>id31</t></is></c>' +
      '<c r="C1" t="inlineStr"><is><t>id57</t></is></c></row><row r="2"><c r="A2" s="1"><v>46363</v></c><c r="B2" s="2"><v>46363</v></c>' +
      '<c r="C2" s="3"><v>46363</v></c></row>';
    const xfs = '<cellXfs count="4"><xf numFmtId="0"/><xf numFmtId="14"/><xf numFmtId="31"/><xf numFmtId="57"/></cellXfs>';
    const r = readXlsx(workbook(sheet, null, (st) => st.replace(/<cellXfs[\s\S]*?<\/cellXfs>/, xfs)));
    expect(r.data).toEqual({ id14: [1796601600], id31: [1796601600], id57: [1796601600] });
    expect(r.columns.map((c) => c.type)).toEqual(["date", "date", "date"]);
    // a definition of 31 as a number format takes precedence
    const defined = readXlsx(workbook(sheet, null, (st) => st.replace(/<numFmts[\s\S]*?<\/numFmts>/, "")
      .replace(/<cellXfs[\s\S]*?<\/cellXfs>/, `<numFmts count="1"><numFmt numFmtId="31" formatCode="0.00"/></numFmts>${xfs}`)));
    expect(defined.data.id31).toEqual([46363]);
    expect(defined.data.id57).toEqual([1796601600]);
  });

  it("I11: an unknown SAS character-set code is the library's error", () => {
    const c = fixture("haven/basic.sas7bdat").slice();
    c[70] = 1;
    const e = thrown(() => readSas(c));
    expect(isBinaryFormatError(e)).toBe(true);
    expect((e as BinaryFormatSyntaxError).code).toBe("UNSUPPORTED_CHARACTER_SET");
    expect(readSas(c, { encoding: "windows-1252" }).nrow).toBe(readSas(fixture("haven/basic.sas7bdat")).nrow);
  });

  it("I12: a .dta of format 117 or later must end with </stata_dta>", () => {
    for (const f of ["dta/haven/dates-v13.dta", "dta/synth/strls-118-lsf.dta", "dta/synth/strls-117-lsf.dta", "dta/synth/alias-120.dta"]) {
      const b = fixture(f);
      expect(() => readStataDta(b), f).not.toThrow();
      for (let cut = 1; cut <= 12; cut++) {
        const e = thrown(() => readStataDta(b.slice(0, b.length - cut)));
        expect(e, `${f} -${cut}`).toBeInstanceOf(BinaryFormatRangeError);
        expect((e as BinaryFormatRangeError).code).toBe("TRUNCATED_INPUT");
      }
    }
  });

  it("I13: a declared size that the compressed bytes cannot produce is refused before allocation", () => {
    const data = new Uint8Array(1000).fill(7);
    const raw = new Uint8Array(deflateRawSync(data));
    const ctx = { format: "XLSX", section: "test" };
    expect(inflateRaw(raw, { expectedSize: 1000, maxSize: 1000 }, ctx)).toEqual(data);
    const e = thrown(() => inflateRaw(raw, { expectedSize: 128 * 1024 * 1024 - 1, maxSize: 128 * 1024 * 1024 }, ctx));
    expect(e).toBeInstanceOf(BinaryFormatRangeError);
    expect((e as BinaryFormatRangeError).code).toBe("DEFLATE_DECLARED_SIZE_IMPOSSIBLE");
    // an .xlsx entry that declares 128 MiB
    const e2 = unzip(fixture("xlsx/types.xlsx"));
    const x = thrown(() => readXlsx(zip(e2, { "xl/worksheets/sheet1.xml": 128 * 1024 * 1024 - 1 })));
    expect((x as BinaryFormatRangeError).code).toBe("DEFLATE_DECLARED_SIZE_IMPOSSIBLE");
    // a ZSAV block that declares 60 MiB from a few bytes
    const zsav = (declared: number) => {
      const compressed = new Uint8Array(deflateSync(data));
      const trailerOffset = 24 + compressed.length;
      const file = new Uint8Array(trailerOffset + 48);
      const v = new DataView(file.buffer);
      v.setBigUint64(8, BigInt(trailerOffset), true);
      v.setBigUint64(16, 48n, true);
      file.set(compressed, 24);
      v.setInt32(trailerOffset + 16, 65536, true);
      v.setInt32(trailerOffset + 20, 1, true);
      v.setBigUint64(trailerOffset + 32, 24n, true);
      v.setInt32(trailerOffset + 40, declared, true);
      v.setInt32(trailerOffset + 44, compressed.length, true);
      return file;
    };
    expect(decompressSpssZsavData(zsav(1000), 0).data).toEqual(data);
    const z = thrown(() => decompressSpssZsavData(zsav(60 * 1024 * 1024), 0));
    expect(z).toBeInstanceOf(BinaryFormatRangeError);
    expect((z as BinaryFormatRangeError).code).toBe("ZSAV_BLOCK_SIZE_IMPOSSIBLE");
  });
});

describe("the review of the changes of 1.44.1 (experiments/debug144-review-diff144.md)", () => {
  it("D1: an empty <v/> is no value in every cell type (a shared-string cell read the first string)", () => {
    const sst = "<si><t>name</t></si><si><t>apple</t></si><si><t>pear</t></si>";
    const s = '<row r="1"><c r="A1" t="s"><v>0</v></c></row><row r="2"><c r="A2" t="s"><v>1</v></c></row>' +
      '<row r="3"><c r="A3" t="s"><v/></c></row><row r="4"><c r="A4" t="s"><v>2</v></c></row>';
    expect(readXlsx(workbook(s, sst)).data).toEqual({ name: ["apple", null, "pear"] });
    for (const t of ["b", "str", "e"]) {
      // (a row after it: trailing empty rows are left out, as readxl)
      const c = `<row r="1"><c r="A1" t="s"><v>0</v></c></row><row r="2"><c r="A2" t="${t}"><v/></c></row>` +
        '<row r="3"><c r="A3" t="s"><v>1</v></c></row>';
      expect(readXlsx(workbook(c, sst)).data.name).toEqual([null, "apple"]);
    }
  });
  it("D3: a date serial whose seconds overflow is missing, with a warning, under dates \"iso\"", () => {
    const s = '<row r="1"><c r="A1" t="inlineStr"><is><t>d</t></is></c></row><row r="2"><c r="A2" s="2"><v>1e305</v></c></row>' +
      '<row r="3"><c r="A3" s="2"><v>1</v></c></row>';
    const r = readXlsx(workbook(s, null), { dates: "iso" });
    expect(r.data.d).toEqual([null, "1900-01-01T00:00:00Z"]);
    expect(r.warnings.join(" ")).toMatch(/beyond the range of date-times/);
  });
});
