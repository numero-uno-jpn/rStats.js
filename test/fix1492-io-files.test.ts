// Files of each format built byte by byte from the formats' public descriptions (PSPP's system-file and portable-file
// notes, SAS's TS-140, ECMA-376), or a fixture extended.
import { readFileSync } from "node:fs";
import { crc32 } from "node:zlib";
import { describe, expect, it } from "vitest";
import { asFactor, readCsv, readPor, readSas, readSav, readXlsx, readXpt } from "../src/entries/io.js";

const fixture = (path: string): Buffer => readFileSync(new URL(`./fixtures/io/${path}`, import.meta.url));

// ---------------------------------------------------------------- SPSS system file
interface SavVar { name: string; width?: number; format?: number; missing?: (number | string)[]; range?: boolean }
interface SavFile { vars: SavVar[]; rows: (number | string)[][]; labels?: { vars: number[]; labels: [number | string, string][] }[]; info?: { subtype: number; data: Buffer }[]; charset?: string }
function sav(f: SavFile): Uint8Array {
  const parts: Buffer[] = [];
  const i32 = (n: number) => { const b = Buffer.alloc(4); b.writeInt32LE(n); parts.push(b); };
  const f64 = (n: number) => { const b = Buffer.alloc(8); b.writeDoubleLE(n); parts.push(b); };
  const str = (s: string, n: number) => { const b = Buffer.alloc(n, 32); Buffer.from(s, "utf8").copy(b); parts.push(b); };
  const slots = (v: SavVar) => (v.width ? Math.ceil(v.width / 8) : 1);
  str("$FL2", 4); str("@(#) SPSS DATA FILE test", 60); i32(2); i32(f.vars.reduce((a, v) => a + slots(v), 0)); i32(0); i32(0); i32(f.rows.length); f64(100);
  str("01 Jan 26", 9); str("00:00:00", 8); str("", 64); str("", 3);
  for (const v of f.vars) {
    const format = v.format ?? (v.width ? (1 << 16) | (v.width << 8) : (5 << 16) | (8 << 8) | 2);
    const n = v.missing?.length ?? 0;
    i32(2); i32(v.width ?? 0); i32(0); i32(v.range ? -n : n); i32(format); i32(format); str(v.name, 8);
    for (const m of v.missing ?? []) typeof m === "number" ? f64(m) : str(m, 8);
    for (let k = 1; k < slots(v); k++) { i32(2); i32(-1); i32(0); i32(0); i32(0); i32(0); str("", 8); }
  }
  for (const set of f.labels ?? []) {
    i32(3); i32(set.labels.length);
    for (const [value, label] of set.labels) {
      typeof value === "number" ? f64(value) : str(value, 8);
      const n = Buffer.byteLength(label);
      parts.push(Buffer.from([n]));
      str(label, Math.ceil((n + 1) / 8) * 8 - 1);
    }
    i32(4); i32(set.vars.length); set.vars.forEach(i32);
  }
  for (const r of f.info ?? []) { i32(7); i32(r.subtype); i32(1); i32(r.data.length); parts.push(r.data); }
  if (f.charset !== undefined) { i32(7); i32(20); i32(1); i32(f.charset.length); parts.push(Buffer.from(f.charset)); }
  i32(999); i32(0);
  for (const row of f.rows) row.forEach((x, j) => { const v = f.vars[j]!; v.width ? str(x as string, slots(v) * 8) : f64(x as number); });
  return new Uint8Array(Buffer.concat(parts));
}

// ---------------------------------------------------------------- SPSS portable file
const num = (n: number): string => (n < 0 ? "-" : "") + Math.abs(n).toString(30).toUpperCase() + "/";
const txt = (s: string): string => num(s.length) + s;
function por(vars: { name: string; width: number; missing?: string }[], rows: (number | string)[][], extra = ""): Uint8Array {
  const chars = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz .<(+|&[]!$*);^-/|,%_>`:#@'=\"";
  const table = Array.from({ length: 256 }, (_, i) => (i > 64 && i < 64 + chars.length && i !== 126 ? chars[i - 64]! : "0"));
  table[126] = " ";
  let body = "SPSSPORTA" + txt("20260101") + txt("000000") + "4" + num(vars.length);
  for (const v of vars) {
    const fmt = num(v.width ? 1 : 5) + num(8) + num(v.width ? 0 : 2);
    body += "7" + num(v.width) + txt(v.name) + fmt + fmt + (v.missing ?? "");
  }
  body += extra + "F" + rows.map((r) => r.map((x) => (typeof x === "string" ? txt(x) : num(x))).join("")).join("") + "Z".repeat(20);
  const all = " ".repeat(200) + table.join("") + body;
  return new Uint8Array(Buffer.from(all.match(/.{1,80}/g)!.map((l) => l.padEnd(80, "Z")).join("\r\n") + "\r\n", "latin1"));
}

// ---------------------------------------------------------------- XLSX (a zip of XML parts, stored)
function zip(files: Record<string, string>): Uint8Array {
  const local: Buffer[] = [], central: Buffer[] = [];
  let offset = 0;
  for (const [name, content] of Object.entries(files)) {
    const data = Buffer.from(content), nameBytes = Buffer.from(name), crc = crc32(data);
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50); h.writeUInt16LE(20, 4); h.writeUInt32LE(crc, 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(nameBytes.length, 26);
    const e = Buffer.alloc(46);
    e.writeUInt32LE(0x02014b50); e.writeUInt16LE(20, 4); e.writeUInt16LE(20, 6); e.writeUInt32LE(crc, 16); e.writeUInt32LE(data.length, 20); e.writeUInt32LE(data.length, 24); e.writeUInt16LE(nameBytes.length, 28); e.writeUInt32LE(offset, 42);
    local.push(h, nameBytes, data); central.push(e, nameBytes);
    offset += 30 + nameBytes.length + data.length;
  }
  const directory = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50); end.writeUInt16LE(central.length / 2, 8); end.writeUInt16LE(central.length / 2, 10); end.writeUInt32LE(directory.length, 12); end.writeUInt32LE(offset, 16);
  return new Uint8Array(Buffer.concat([...local, directory, end]));
}
const xlsx = (sheet: string): Uint8Array => zip({
  "[Content_Types].xml": '<Types><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
  "xl/workbook.xml": '<workbook><sheets><sheet name="S" sheetId="1" r:id="r1"/></sheets></workbook>',
  "xl/_rels/workbook.xml.rels": '<Relationships><Relationship Id="r1" Type="x/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
  "xl/worksheets/sheet1.xml": `<worksheet><sheetData>${sheet}</sheetData></worksheet>`,
});
const s = (text: string): string => `<c t="inlineStr"><is><t>${text}</t></is></c>`;
const n = (v: number): string => `<c><v>${v}</v></c>`;

describe("SAS transport files with a second member", () => {
  for (const [name, encoding] of [["basic-v5.xpt", "windows-1252"], ["basic-v8.xpt", "windows-1252"]] as const) {
    it(`reads the first member only (${name})`, () => {
      const one = fixture(`haven/${name}`);
      // (the library header is the first three 80-byte records; the rest is the member)
      const two = Buffer.concat([one, one.subarray(240)]);
      const a = readXpt(one, { encoding }), b = readXpt(two, { encoding });
      expect(b.nrow).toBe(a.nrow);
      expect(b.data).toEqual(a.data);
    });
  }
});

describe("SPSS strings with leading blanks", () => {
  const labels: [string, string][] = [[" 1", "one"], [" 2", "two"]];
  it("sav: the declared missing value and the labels keep them, as the data", () => {
    const f = readSav(sav({ vars: [{ name: "S", width: 2, missing: [" 9"] }], rows: [[" 1"], [" 9"], ["9"]], labels: [{ vars: [1], labels }] }));
    expect(f.data.S).toEqual([" 1", null, "9"]);
    expect(f.variables[0]!.userMissing!.values).toEqual([" 9"]);
    expect(f.variables[0]!.valueLabels!.map((l) => l.value)).toEqual([" 1", " 2"]);
    expect(asFactor(f).data.S).toEqual(["one", null, "9"]);
  });
  it("por: the same", () => {
    const f = readPor(por([{ name: "S", width: 2, missing: "8" + txt(" 9") }], [[" 1"], [" 9"], ["9"]], "D" + num(1) + txt("S") + num(1) + txt(" 1") + txt("one")));
    expect(f.data.S).toEqual([" 1", null, "9"]);
    expect(f.variables[0]!.valueLabels!.map((l) => l.value)).toEqual([" 1"]);
  });
});

describe("SPSS portable: a missing range and a discrete value", () => {
  it("keeps both (LO THRU 0, then 99)", () => {
    const f = readPor(por([{ name: "X", width: 0, missing: "9" + num(0) + "8" + num(99) }], [[-5], [0], [3], [99]]));
    expect(f.data.X).toEqual([null, null, 3, null]);
    expect(f.variables[0]!.userMissing).toEqual({ values: [99], range: [-Infinity, 0] });
  });
  it("keeps both (5 to 7, then 99)", () => {
    const f = readPor(por([{ name: "X", width: 0, missing: "B" + num(5) + num(7) + "8" + num(99) }], [[6], [8], [99]]));
    expect(f.data.X).toEqual([null, 8, null]);
  });
});

describe("SPSS sav metadata", () => {
  const one: SavFile = { vars: [{ name: "A" }], rows: [[1]] };
  it("reads a file that declares CP932", () => {
    const f = sav({ vars: [{ name: "S", width: 8 }], rows: [["x"]], charset: "CP932" });
    // (あ in Shift_JIS is 0x82 0xA0)
    const bytes = Buffer.from(f);
    bytes.set([0x82, 0xa0], bytes.length - 8);
    expect(readSav(bytes).data.S).toEqual(["あ"]);
  });
  it("accepts a multiple-response set of Japanese variable names", () => {
    expect(readSav(sav({ ...one, info: [{ subtype: 7, data: Buffer.from("$m=C 1 m 問1\n") }], charset: "UTF-8" })).data.A).toEqual([1]);
  });
  it("accepts a variable set whose name does not start with $", () => {
    expect(readSav(sav({ ...one, info: [{ subtype: 5, data: Buffer.from("demographics= A\n") }] })).data.A).toEqual([1]);
  });
  it("keeps the order of long-string value labels", () => {
    const u32 = (k: number) => { const b = Buffer.alloc(4); b.writeUInt32LE(k); return b; };
    const p = (t: string) => Buffer.concat([u32(Buffer.byteLength(t)), Buffer.from(t)]);
    const data = Buffer.concat([p("L"), u32(10), u32(3), p("b         "), p("bee"), p("10        "), p("ten"), p("2         "), p("two")]);
    const f = readSav(sav({ vars: [{ name: "L", width: 10 }], rows: [["2"], ["b"], ["10"]], info: [{ subtype: 21, data }] }));
    expect(f.variables[0]!.valueLabels!.map((l) => l.value)).toEqual(["b", "10", "2"]);
  });
});

describe("date columns of haven's readers", () => {
  // SPSS DATE: seconds since 14 October 1582; 1970-01-01 is 12219379200
  const day = 12219379200 + 86400 * 100;
  const file = (): Uint8Array => sav({ vars: [{ name: "D", format: (20 << 16) | (11 << 8), missing: [day + 86400 * 2] }], rows: [[day], [day + 86400], [day + 86400 * 2]], labels: [{ vars: [1], labels: [[day + 86400, "special"]] }] });
  it("converts the value labels and missing values as the data", () => {
    const f = readSav(file(), { userNa: true });
    expect(f.data.D).toEqual([100, 101, 102]);
    expect(f.variables[0]!.valueLabels).toEqual([{ value: 101, label: "special" }]);
    expect(f.variables[0]!.userMissing!.values).toEqual([102]);
    expect(asFactor(f).data.D![1]).toBe("special");
  });
  it("with dates: \"iso\" too", () => {
    const f = readSav(file(), { userNa: true, dates: "iso" });
    expect(f.variables[0]!.valueLabels![0]!.value).toBe(f.data.D![1]);
    expect(f.variables[0]!.userMissing!.values[0]).toBe(f.data.D![2]);
  });
  it("carries a fraction that rounds to 1000 ms into the seconds", () => {
    const f = readSav(sav({ vars: [{ name: "T", format: (21 << 16) | (8 << 8) }], rows: [[59.9999999], [3599.9999999]] }), { dates: "iso" });
    expect(f.data.T).toEqual(["00:01:00", "01:00:00"]);
  });
});

describe("sas7bdat names", () => {
  it("does not take two Japanese names for one with the automatic encoding", () => {
    const bytes = Buffer.from(fixture("haven/basic.sas7bdat"));
    // (the column text holds "int\0dbl\0", each name padded to four bytes)
    const at = bytes.indexOf("int\0dbl\0");
    expect(at).toBeGreaterThan(0);
    // (お is E3 81 8A, ず is E3 81 9A: as windows-1252 they end in Š and š)
    bytes.write("お", at, "utf8");
    bytes.write("ず", at + 4, "utf8");
    expect(Object.keys(readSas(bytes, { encoding: "auto" }).data).slice(0, 2)).toEqual(["お", "ず"]);
  });
});

describe("xlsx", () => {
  it("numbers a row without r after the row before", () => {
    const f = readXlsx(xlsx(`<row>${s("x")}</row><row>${n(1)}</row><row>${n(2)}</row>`));
    expect(f.data.x).toEqual([1, 2]);
  });
  it("decodes the _xHHHH_ escapes of strings", () => {
    const f = readXlsx(xlsx(`<row>${s("x")}</row><row>${s("line1_x000D_\nline2")}</row><row>${s("a_x005F_x000D_b")}</row>`));
    expect(f.data.x).toEqual(["line1\r\nline2", "a_x000D_b"]);
  });
  it("repairs duplicate names given in colNames", () => {
    const f = readXlsx(xlsx(`<row>${n(1)}${n(2)}</row>`), { colNames: ["a", "a"] });
    expect(f.data).toEqual({ "a...1": [1], "a...2": [2] });
  });
  it("takes colNames with one name per column of colTypes, skipped ones included", () => {
    const f = readXlsx(xlsx(`<row>${n(1)}${n(2)}</row>`), { colNames: ["a", "b"], colTypes: ["skip", "numeric"] });
    expect(f.data).toEqual({ b: [2] });
    expect(readXlsx(xlsx(`<row>${n(1)}${n(2)}</row>`), { colNames: ["b"], colTypes: ["skip", "numeric"] }).data).toEqual({ b: [2] });
  });
  it("keeps a column named __proto__", () => {
    const f = readXlsx(xlsx(`<row>${s("__proto__")}${s("b")}</row><row>${n(1)}${n(2)}</row>`));
    expect(Object.keys(f.data)).toEqual(["__proto__", "b"]);
  });
});

describe("delimited text", () => {
  it("keeps a column named __proto__", () => {
    const f = readCsv("__proto__,b\n1,2\n", { checkNames: false });
    expect(Object.keys(f.data)).toEqual(["__proto__", "b"]);
  });
});
