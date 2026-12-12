// The reader of Stata data files (.dta), formats 104 to 121: the header, the descriptors (storage types, names,
// display formats, value-label names), the variable labels, the data (byte, int, long, float, double, str1 to str2045,
// strL with its GSO table), the 27 missing values (".", ".a" to ".z") and the value-label tables. Not exported from
// the package: src/io/haven.ts builds readDta on it.
//
// Formats 113 to 121 follow StataCorp's programmer documentation of each format, Stata's online help `dta` (118),
// `dta_113`, `dta_114`, `dta_115`, `dta_117`, `dta_119`, `dta_120` and `dta_121` (https://www.stata.com/help.cgi?dta,
// read 2026-12-08). Stata no longer documents the formats before 113; their differences (the widths of the names,
// formats and labels, the storage-type codes of 104 to 110, the missing values without the extended ones, the
// expansion fields, the value-label table of 104 and 105) are adapted from ReadStat (src/stata/readstat_dta.c,
// readstat_dta.h and readstat_dta_read.c at commit 0fc1b47a6728ad9f195f535bf9192e0da20e6895; MIT License, Copyright
// (c) 2013-2016 Evan Miller; THIRD_PARTY_NOTICES.md), which reads 104, 105, 108, 110 and 111 among the old ones. The
// rest is written for rStats.js. Format 120 and 121 (Stata 18's alias variables) are read from Stata's documentation
// alone: no reader in R reads them.

import { BinaryFormatRangeError, BinaryFormatSyntaxError } from "./errors.js";
import type { BinaryBufferInput } from "./binary.js";

/** How a column is stored in the file */
export type DtaStorage = "byte" | "int" | "long" | "float" | "double" | "str" | "strL" | "alias";

/** A variable of a .dta file, as the descriptors and the variable labels give it */
export interface DtaVariable {
  readonly name: string;
  readonly label: string;
  readonly format: string;
  readonly storage: DtaStorage;
  /** The width of a str# column (#); 0 for the others */
  readonly width: number;
  /** The name of its value-label table ("" for none) */
  readonly valueLabelName: string;
}

/** One entry of a value-label table: a value (or an extended missing value, by its letter) and its label */
export interface DtaValueLabel {
  readonly value: number | null;
  /** "a" to "z" for a label of .a to .z */
  readonly tag?: string;
  readonly label: string;
}

/** A .dta file read */
export interface DtaFile {
  /** The format: 104 to 121 */
  readonly release: number;
  readonly littleEndian: boolean;
  readonly nvar: number;
  readonly nobs: number;
  /** The dataset label ("" for none) */
  readonly label: string;
  readonly variables: readonly DtaVariable[];
  /** One array per variable: numbers, strings, null for a missing value */
  readonly columns: readonly (number | string | null)[][];
  /** One array per variable when it has an extended missing value (.a to .z: the letter), else null */
  readonly tags: readonly ((string | null)[] | null)[];
  /** The value-label tables by name, their entries in the file's order */
  readonly valueLabels: ReadonlyMap<string, readonly DtaValueLabel[]>;
  /** Whether the file declares its strings' encoding (UTF-8, from format 118 on) */
  readonly encodingDeclared: boolean;
  /** Warnings (an alias variable, whose values are in another frame) */
  readonly warnings: readonly string[];
}

/** Options of the reader */
export interface DtaReadOptions {
  /** TextDecoder's label for the strings; default UTF-8 from format 118 on, else windows-1252 */
  readonly encoding?: string;
}

const FORMAT = "Stata DTA";

function syntax(message: string, code: string, offset?: number): BinaryFormatSyntaxError {
  return new BinaryFormatSyntaxError(`Stata .dta: ${message}`, { format: FORMAT, code, ...(offset === undefined ? {} : { offset }) });
}
function truncated(offset: number, section: string): BinaryFormatRangeError {
  return new BinaryFormatRangeError(`Stata .dta: the file ends inside the ${section} (at byte ${offset})`, {
    format: FORMAT, code: "TRUNCATED_INPUT", offset, section,
  });
}

/** The formats Stata released (104 to 121 without 106, 107, 109, 112 and 116, which no Stata wrote) */
const RELEASED = new Set([104, 105, 108, 110, 111, 113, 114, 115, 117, 118, 119, 120, 121]);

/** The layout of a format: the widths of its fixed-length fields */
interface Layout {
  readonly release: number;
  readonly xml: boolean;
  readonly nameLen: number;
  readonly formatLen: number;
  readonly lblNameLen: number;
  readonly varLabelLen: number;
  readonly dataLabelLen: number;
  readonly timestampLen: number;
  /** 0: none (104); 2 or 4: the bytes of an expansion field's length */
  readonly expansionLenLen: number;
  /** The storage-type codes: "old" (104-110: letters), "111" (111-115: bytes 251-255), "117" (2-byte) */
  readonly typeCodes: "old" | "111" | "117";
  /** Whether the extended missing values exist (113 on) */
  readonly tagged: boolean;
  /** The bytes of v and o in a strL's (v,o) in the data */
  readonly strlV: number;
  readonly strlO: number;
}

function layout(release: number): Layout {
  return {
    release,
    xml: release >= 117,
    nameLen: release < 110 ? 9 : release < 118 ? 33 : 129,
    formatLen: release < 105 ? 7 : release < 114 ? 12 : release < 118 ? 49 : 57,
    lblNameLen: release < 110 ? 9 : release < 118 ? 33 : 129,
    varLabelLen: release < 108 ? 32 : release < 118 ? 81 : 321,
    dataLabelLen: release < 108 ? 32 : 81,
    timestampLen: release < 105 ? 0 : 18,
    expansionLenLen: release < 105 ? 0 : release < 110 ? 2 : 4,
    typeCodes: release >= 117 ? "117" : release >= 111 ? "111" : "old",
    tagged: release >= 113,
    strlV: release === 117 ? 4 : release === 119 || release === 121 ? 3 : 2,
    strlO: release === 117 ? 4 : release === 119 || release === 121 ? 5 : 6,
  };
}

/** The storage of a type code and its width in the data (bytes) */
function storageOf(code: number, l: Layout, offset: number): { storage: DtaStorage; width: number; bytes: number } {
  if (l.typeCodes === "117") {
    if (code >= 1 && code <= 2045) return { storage: "str", width: code, bytes: code };
    switch (code) {
      case 32768: return { storage: "strL", width: 0, bytes: 8 };
      case 65525: if (l.release >= 120) return { storage: "alias", width: 0, bytes: 0 }; break;
      case 65526: return { storage: "double", width: 0, bytes: 8 };
      case 65527: return { storage: "float", width: 0, bytes: 4 };
      case 65528: return { storage: "long", width: 0, bytes: 4 };
      case 65529: return { storage: "int", width: 0, bytes: 2 };
      case 65530: return { storage: "byte", width: 0, bytes: 1 };
    }
  } else if (l.typeCodes === "111") {
    switch (code) {
      case 0xfb: return { storage: "byte", width: 0, bytes: 1 };
      case 0xfc: return { storage: "int", width: 0, bytes: 2 };
      case 0xfd: return { storage: "long", width: 0, bytes: 4 };
      case 0xfe: return { storage: "float", width: 0, bytes: 4 };
      case 0xff: return { storage: "double", width: 0, bytes: 8 };
    }
    if (code >= 1 && code <= 244) return { storage: "str", width: code, bytes: code };
  } else {
    switch (code) {
      case 0x62: return { storage: "byte", width: 0, bytes: 1 };
      case 0x69: return { storage: "int", width: 0, bytes: 2 };
      case 0x6c: return { storage: "long", width: 0, bytes: 4 };
      case 0x66: return { storage: "float", width: 0, bytes: 4 };
      case 0x64: return { storage: "double", width: 0, bytes: 8 };
    }
    if (code > 0x7f) return { storage: "str", width: code - 0x7f, bytes: code - 0x7f };
  }
  throw syntax(`unknown storage type ${code} in a format-${l.release} file`, "UNKNOWN_TYPE", offset);
}

/** The text of the bytes up to the first NUL */
function cstring(bytes: Uint8Array, dec: TextDecoder): string {
  const end = bytes.indexOf(0);
  return dec.decode(end < 0 ? bytes : bytes.subarray(0, end));
}

const TAGS = "abcdefghijklmnopqrstuvwxyz";

/** A cursor over the file: positions checked, numbers in the file's byte order */
class Cursor {
  readonly view: DataView;
  pos = 0;
  constructor(readonly bytes: Uint8Array, readonly le: boolean) {
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  }
  need(n: number, section: string): void {
    if (n < 0 || this.pos + n > this.bytes.length) throw truncated(this.pos, section);
  }
  u8(section: string): number {
    this.need(1, section);
    return this.view.getUint8(this.pos++);
  }
  u16(section: string): number {
    this.need(2, section);
    const v = this.view.getUint16(this.pos, this.le);
    this.pos += 2;
    return v;
  }
  i16(section: string): number {
    this.need(2, section);
    const v = this.view.getInt16(this.pos, this.le);
    this.pos += 2;
    return v;
  }
  u32(section: string): number {
    this.need(4, section);
    const v = this.view.getUint32(this.pos, this.le);
    this.pos += 4;
    return v;
  }
  i32(section: string): number {
    this.need(4, section);
    const v = this.view.getInt32(this.pos, this.le);
    this.pos += 4;
    return v;
  }
  u64(section: string): number {
    this.need(8, section);
    const v = this.view.getBigUint64(this.pos, this.le);
    this.pos += 8;
    if (v > BigInt(Number.MAX_SAFE_INTEGER)) throw syntax(`a count or position beyond 2^53 in the ${section}`, "TOO_LARGE", this.pos - 8);
    return Number(v);
  }
  take(n: number, section: string): Uint8Array {
    this.need(n, section);
    const b = this.bytes.subarray(this.pos, this.pos + n);
    this.pos += n;
    return b;
  }
  /** An unsigned integer of n bytes (1 to 8) */
  uint(n: number, section: string): number {
    const b = this.take(n, section);
    let v = 0;
    for (let i = 0; i < n; i++) v = v * 256 + b[this.le ? n - 1 - i : i]!;
    return v;
  }
  tag(text: string, section: string): void {
    const at = this.pos;
    const b = this.take(text.length, section);
    for (let i = 0; i < text.length; i++) {
      if (b[i] !== text.charCodeAt(i)) throw syntax(`expected ${text} at byte ${at} (the ${section})`, "BAD_TAG", at);
    }
  }
  isAt(text: string): boolean {
    if (this.pos + text.length > this.bytes.length) return false;
    for (let i = 0; i < text.length; i++) if (this.bytes[this.pos + i] !== text.charCodeAt(i)) return false;
    return true;
  }
}

/** The leap seconds of UTC: the days (since 1960-01-01) at whose end one was inserted (IERS; none after 2016) */
const LEAP_DAYS = [
  "1972-06-30", "1972-12-31", "1973-12-31", "1974-12-31", "1975-12-31", "1976-12-31", "1977-12-31", "1978-12-31",
  "1979-12-31", "1981-06-30", "1982-06-30", "1983-06-30", "1985-06-30", "1987-12-31", "1989-12-31", "1990-12-31",
  "1992-06-30", "1993-06-30", "1994-06-30", "1995-12-31", "1997-06-30", "1998-12-31", "2005-12-31", "2008-12-31",
  "2012-06-30", "2015-06-30", "2016-12-31",
].map((d) => Date.parse(`${d}T00:00:00Z`) / 86400000 + 3653);

/**
 * A %tC value (milliseconds since 1960-01-01 counting the leap seconds of UTC) as a %tc value (milliseconds of
 * 86,400 seconds a day): the leap seconds inserted before it taken out. A value inside a leap second (23:59:60) is
 * read as the start of the next day. Stata's own example: 1,579,598,146,120 (%tC) is 1,579,598,122,120 (%tc).
 */
export function tCToTc(ms: number): number {
  let k = 0;
  for (let i = 0; i < LEAP_DAYS.length; i++) {
    // the leap second after day d is, in %tC, [ (d + 1) * 86400000 + i * 1000, + 1000 )
    const start = (LEAP_DAYS[i]! + 1) * 86400000 + i * 1000;
    if (ms < start) break;
    if (ms < start + 1000) return start - i * 1000;
    k = i + 1;
  }
  return ms - k * 1000;
}

/**
 * Reads a .dta file. Errors: a file that is not one, a format Stata never released or that cannot be compared
 * (102, 103), a truncated or malformed file.
 */
export function readStataDta(input: BinaryBufferInput, options: DtaReadOptions = {}): DtaFile {
  const bytes = input instanceof ArrayBuffer ? new Uint8Array(input) : new Uint8Array(input.buffer, input.byteOffset, input.byteLength);
  if (bytes.length < 2) throw syntax("the file is too short to be a Stata file", "NOT_DTA", 0);
  const xml = bytes[0] === 0x3c; // "<stata_dta>"
  let release: number;
  let le: boolean;
  const c0 = new Cursor(bytes, true);
  if (xml) {
    c0.tag("<stata_dta>", "header");
    c0.tag("<header>", "header");
    c0.tag("<release>", "header");
    const r = c0.take(3, "header");
    release = Number(String.fromCharCode(...r));
    if (!/^\d{3}$/.test(String.fromCharCode(...r))) throw syntax("the release is not a number", "BAD_RELEASE", 20);
    c0.tag("</release>", "header");
    c0.tag("<byteorder>", "header");
    const bo = String.fromCharCode(...c0.take(3, "header"));
    if (bo !== "MSF" && bo !== "LSF") throw syntax(`unknown byte order ${JSON.stringify(bo)}`, "BAD_BYTEORDER");
    le = bo === "LSF";
    c0.tag("</byteorder>", "header");
    if (release < 117 && RELEASED.has(release)) throw syntax(`format ${release} in the tagged form of 117 and later`, "BAD_RELEASE");
  } else {
    release = bytes[0]!;
    if (bytes[1] !== 1 && bytes[1] !== 2) {
      throw syntax("not a Stata .dta file (the first bytes are neither a format number and a byte order nor \"<stata_dta>\")", "NOT_DTA", 1);
    }
    le = bytes[1] === 2;
    if (release === 102 || release === 103) {
      throw syntax(`format ${release} (Stata 1 to 3) is not read: Stata no longer documents it and no reader to compare with (R's haven, ReadStat) reads it`, "UNSUPPORTED_RELEASE", 0);
    }
    if (release >= 117 && RELEASED.has(release)) throw syntax(`format ${release} without the tags of 117 and later`, "BAD_RELEASE", 0);
  }
  if (!RELEASED.has(release)) {
    throw syntax(release >= 102 && release <= 121
      ? `format ${release} was never released by Stata`
      : `not a Stata .dta file, or an unknown format (${release})`, "UNSUPPORTED_RELEASE", 0);
  }
  const l = layout(release);
  const dec = new TextDecoder(options.encoding ?? (release >= 118 ? "utf-8" : "windows-1252"));
  const c = new Cursor(bytes, le);
  c.pos = c0.pos;
  const warnings: string[] = [];

  // ---- header ----
  let nvar: number;
  let nobs: number;
  let label: string;
  if (l.xml) {
    c.tag("<K>", "header");
    nvar = release === 119 || release === 121 ? c.u32("header") : c.u16("header");
    c.tag("</K>", "header");
    c.tag("<N>", "header");
    nobs = release >= 118 ? c.u64("header") : c.u32("header");
    c.tag("</N>", "header");
    c.tag("<label>", "header");
    const ll = release >= 118 ? c.u16("header") : c.u8("header");
    label = dec.decode(c.take(ll, "header"));
    c.tag("</label>", "header");
    c.tag("<timestamp>", "header");
    const tl = c.u8("header");
    c.take(tl, "header");
    c.tag("</timestamp>", "header");
    c.tag("</header>", "header");
  } else {
    c.pos = 2;
    c.u8("header"); // filetype
    c.u8("header"); // unused
    nvar = c.u16("header");
    nobs = c.u32("header");
    label = cstring(c.take(l.dataLabelLen, "header"), dec);
    c.take(l.timestampLen, "header");
  }

  // ---- descriptors ----
  let map: number[] = [];
  if (l.xml) {
    c.tag("<map>", "map");
    for (let i = 0; i < 14; i++) map.push(c.u64("map"));
    c.tag("</map>", "map");
  }
  /** Whether the bytes at a position are a tag */
  const tagAt = (pos: number, text: string): boolean => {
    if (!(pos > 0) || pos + text.length > bytes.length) return false;
    for (let i = 0; i < text.length; i++) if (bytes[pos + i] !== text.charCodeAt(i)) return false;
    return true;
  };
  // The sections follow one another; the map is used only where a section is not where the one before ended (files
  // of Stata 13 to 18 may have 0 in the map for <variable_labels>: experiments/dta137-log.md, 5)
  const section = (i: number, open: string, what: string) => {
    if (!l.xml) return;
    if (!c.isAt(open) && tagAt(map[i]!, open)) c.pos = map[i]!;
    c.tag(open, what);
  };
  const close = (text: string, what: string) => {
    if (l.xml) c.tag(text, what);
  };
  // the minimum bytes each variable takes in the descriptors: a count too large for the file is an error, not a
  // huge allocation
  const perVar = (l.xml ? 2 : 1) + l.nameLen + l.formatLen + l.lblNameLen + l.varLabelLen;
  if (nvar * perVar > bytes.length) throw truncated(bytes.length, "descriptors");

  section(2, "<variable_types>", "variable types");
  const codes: number[] = [];
  const codeAt: number[] = [];
  for (let i = 0; i < nvar; i++) {
    codeAt.push(c.pos);
    codes.push(l.xml ? c.u16("variable types") : c.u8("variable types"));
  }
  close("</variable_types>", "variable types");
  section(3, "<varnames>", "variable names");
  const names: string[] = [];
  for (let i = 0; i < nvar; i++) names.push(cstring(c.take(l.nameLen, "variable names"), dec));
  close("</varnames>", "variable names");
  if (l.xml) {
    // the sort order is not needed (haven does not keep it): K + 1 entries of 2 bytes (4 in 119 and 121)
    section(4, "<sortlist>", "sort list");
    const wide = release === 119 || release === 121;
    const ends = [wide ? 4 : 2, wide ? 2 : 4].map((size) => c.pos + size * (nvar + 1));
    const end = ends.find((e) => tagAt(e, "</sortlist>"));
    if (end === undefined) {
      if (!tagAt(map[5]!, "<formats>")) throw syntax("the sort list's length does not fit the number of variables", "BAD_SORTLIST", c.pos);
      c.pos = map[5]!;
    } else {
      c.pos = end;
      c.tag("</sortlist>", "sort list");
    }
  } else {
    c.take(2 * (nvar + 1), "sort list");
  }
  section(5, "<formats>", "formats");
  const formats: string[] = [];
  for (let i = 0; i < nvar; i++) formats.push(cstring(c.take(l.formatLen, "formats"), dec));
  close("</formats>", "formats");
  section(6, "<value_label_names>", "value-label names");
  const lblNames: string[] = [];
  for (let i = 0; i < nvar; i++) lblNames.push(cstring(c.take(l.lblNameLen, "value-label names"), dec));
  close("</value_label_names>", "value-label names");
  section(7, "<variable_labels>", "variable labels");
  const varLabels: string[] = [];
  for (let i = 0; i < nvar; i++) varLabels.push(cstring(c.take(l.varLabelLen, "variable labels"), dec));
  close("</variable_labels>", "variable labels");

  // ---- characteristics / expansion fields (skipped) ----
  if (l.xml) {
    section(8, "<characteristics>", "characteristics");
    while (c.isAt("<ch>")) {
      c.tag("<ch>", "characteristics");
      const len = c.u32("characteristics");
      c.take(len, "characteristics");
      c.tag("</ch>", "characteristics");
    }
    c.tag("</characteristics>", "characteristics");
  } else if (l.expansionLenLen > 0) {
    for (;;) {
      const type = c.u8("expansion fields");
      const len = l.expansionLenLen === 2 ? c.u16("expansion fields") : c.u32("expansion fields");
      if (type === 0 && len === 0) break;
      c.take(len, "expansion fields");
    }
  }

  // ---- storage and the width of a row ----
  const kinds = codes.map((code, i) => storageOf(code, l, codeAt[i]!));
  const aliases = kinds.filter((k) => k.storage === "alias").length;
  let rowBytes = kinds.reduce((s, k) => s + k.bytes, 0);
  let aliasBytes = 0;
  section(9, "<data>", "data");
  const dataStart = c.pos;
  if (l.xml) {
    // the data's length from the map's <strls> (needed for an alias, whose width Stata does not document), else from
    // the storage types
    const dataLen = tagAt(map[10]!, "<strls>") ? map[10]! - dataStart - "</data>".length : rowBytes * nobs;
    if (aliases > 0 && nobs > 0) {
      // Stata's documentation does not say what an alias takes in a row: it is found from the map (none, as far as
      // an alias's values are in its frame), and the file is refused if the rest does not divide evenly
      const extra = dataLen / nobs - rowBytes;
      if (!Number.isInteger(extra) || extra < 0 || extra % aliases !== 0) {
        throw syntax("the data section's length does not fit the variables' storage types", "BAD_DATA_LENGTH", dataStart);
      }
      aliasBytes = extra / aliases;
      rowBytes += extra;
    } else if (dataLen !== rowBytes * nobs) {
      throw syntax(`the data section is ${dataLen} bytes, not the ${rowBytes * nobs} that ${nobs} rows of the variables take`, "BAD_DATA_LENGTH", dataStart);
    }
  }
  if (aliases > 0) {
    warnings.push(`${aliases === 1 ? "an alias variable" : `${aliases} alias variables`} (${names.filter((_, i) => kinds[i]!.storage === "alias").join(", ")}): Stata 18's links to a variable in another frame, whose values are not in the file; read as missing`);
  }

  // ---- strLs (read first: the data refer to them), after the data ----
  const gso = new Map<string, string>();
  let afterStrls = 0;
  if (l.xml) {
    const s = new Cursor(bytes, le);
    s.pos = dataStart;
    s.need(rowBytes * nobs, "data");
    s.pos += rowBytes * nobs;
    s.tag("</data>", "data");
    s.tag("<strls>", "strLs");
    while (s.isAt("GSO")) {
      s.tag("GSO", "strLs");
      const v = s.u32("strLs");
      const o = release === 117 ? s.u32("strLs") : s.u64("strLs");
      const t = s.u8("strLs");
      const len = s.u32("strLs");
      const content = s.take(len, "strLs");
      // t 130: text with its terminating NUL; t 129 (binary): the bytes as they are, NULs included (haven 2.5.5
      // refuses a file with one; experiments/dta137-log.md)
      if (t === 130) gso.set(`${v},${o}`, cstring(content, dec));
      else if (t === 129) gso.set(`${v},${o}`, dec.decode(content));
      else throw syntax(`a strL of unknown type ${t}`, "BAD_STRL", s.pos - len - 5);
    }
    s.tag("</strls>", "strLs");
    afterStrls = s.pos;
  }

  // ---- data ----
  c.pos = dataStart;
  c.need(rowBytes * nobs, "data");
  // A row of 0 bytes (no variables, or only aliases): the columns are made without a loop over nobs rows (experiments/debug144-log.md I3).
  if (rowBytes === 0 && kinds.length > 0 && nobs > 0x7fffffff) {
    throw new BinaryFormatRangeError(`Stata .dta: too many rows (${nobs}) for the columns of alias variables`, { format: FORMAT, code: "ROW_LIMIT", section: "data" });
  }
  const columns: (number | string | null)[][] = kinds.map(() => rowBytes === 0 ? new Array(nobs).fill(null) : new Array(nobs));
  const tags: ((string | null)[] | null)[] = kinds.map(() => null);
  const view = c.view;
  const maxByte = l.tagged ? 100 : 126;
  const maxInt = l.tagged ? 32740 : 32766;
  const maxLong = l.tagged ? 2147483620 : 2147483646;
  // (v,o) of a strL: 3 + 5 bytes in 119 and 121 by Stata's documentation; haven 2.5.5 writes them as 2 + 6 bytes, as in
  // 118 (experiments/dta137-log.md): a file whose first reference is found only that way is read that way, with a warning
  let [vLen, oLen] = [l.strlV, l.strlO];
  // (not for a row of 0 bytes, whose loop would not advance: experiments/debug144-log.md I3)
  if (l.strlV === 3 && gso.size > 0 && rowBytes > 0) {
    const first = kinds.findIndex((k) => k.storage === "strL");
    const offsetOf = kinds.slice(0, first).reduce((s, k) => s + (k.storage === "alias" ? aliasBytes : k.bytes), 0);
    const at = (vl: number, ol: number) => {
      const vo = new Cursor(bytes, le);
      vo.pos = c.pos + offsetOf;
      return `${vo.uint(vl, "data")},${vo.uint(ol, "data")}`;
    };
    for (let i = 0; i < nobs; i++, c.pos += rowBytes) {
      const spec = at(3, 5);
      if (spec === "0,0") continue;
      if (!gso.has(spec) && gso.has(at(2, 6))) {
        [vLen, oLen] = [2, 6];
        warnings.push(`the strL references are written as in format 118 (2 + 6 bytes, as haven 2.5.5 writes format ${release}), not as Stata's documentation of ${release} says (3 + 5); read that way`);
      }
      break;
    }
    c.pos = dataStart;
  }
  const setTag = (j: number, i: number, t: string) => {
    let a = tags[j];
    if (!a) {
      a = new Array(nobs).fill(null);
      tags[j] = a;
    }
    a[i] = t;
  };
  for (let i = 0, rows = rowBytes === 0 ? 0 : nobs; i < rows; i++) {
    let p = c.pos + i * rowBytes;
    for (let j = 0; j < kinds.length; j++) {
      const k = kinds[j]!;
      const col = columns[j]!;
      switch (k.storage) {
        case "byte": {
          const v = view.getInt8(p);
          if (v > maxByte) {
            col[i] = null;
            if (l.tagged && v > 101) setTag(j, i, TAGS[v - 102]!);
          } else col[i] = v;
          break;
        }
        case "int": {
          const v = view.getInt16(p, le);
          if (v > maxInt) {
            col[i] = null;
            if (l.tagged && v > 32741) setTag(j, i, TAGS[v - 32742]!);
          } else col[i] = v;
          break;
        }
        case "long": {
          const v = view.getInt32(p, le);
          if (v > maxLong) {
            col[i] = null;
            if (l.tagged && v > 2147483621) setTag(j, i, TAGS[v - 2147483622]!);
          } else col[i] = v;
          break;
        }
        case "float": {
          const bits = view.getInt32(p, le);
          if (bits > 0x7effffff) {
            col[i] = null;
            // .a is 0x7f000800, each letter 0x800 further; between two letters is the lower one (".a_")
            const t = (bits - 0x7f000800) >> 11;
            if (l.tagged && bits >= 0x7f000800 && t <= 25) setTag(j, i, TAGS[t]!);
          } else {
            const v = view.getFloat32(p, le);
            col[i] = Number.isNaN(v) ? null : v;
          }
          break;
        }
        case "double": {
          const hi = view.getInt32(p + (le ? 4 : 0), le);
          if (hi > 0x7fdfffff) {
            col[i] = null;
            // .a is 0x7fe0010000000000, each letter 2^40 further
            const t = (hi - 0x7fe00100) >> 8;
            if (l.tagged && hi >= 0x7fe00100 && t <= 25) setTag(j, i, TAGS[t]!);
          } else {
            const v = view.getFloat64(p, le);
            col[i] = Number.isNaN(v) ? null : v;
          }
          break;
        }
        case "str":
          col[i] = cstring(bytes.subarray(p, p + k.bytes), dec);
          break;
        case "strL": {
          const vo = new Cursor(bytes, le);
          vo.pos = p;
          const v = vo.uint(vLen, "data");
          const o = vo.uint(oLen, "data");
          if (v === 0 && o === 0) col[i] = "";
          else {
            const s = gso.get(`${v},${o}`);
            if (s === undefined) throw syntax(`the strL (${v},${o}) of row ${i + 1}, variable ${names[j]} is not in the strL table`, "MISSING_STRL", p);
            col[i] = s;
          }
          break;
        }
        case "alias":
          col[i] = null;
          break;
      }
      p += k.storage === "alias" ? aliasBytes : k.bytes;
    }
  }
  c.pos += rowBytes * nobs;
  if (l.xml) close("</data>", "data");

  // ---- value labels ----
  const valueLabels = new Map<string, DtaValueLabel[]>();
  const entry = (raw: number): { value: number | null; tag?: string } => {
    if (raw <= maxLong) return { value: raw };
    if (l.tagged && raw > 2147483621) return { value: null, tag: TAGS[raw - 2147483622]! };
    return { value: null };
  };
  const addTable = (name: string, table: Cursor, len: number) => {
    const start = table.pos;
    const n = table.u32("value labels");
    const txtlen = table.u32("value labels");
    if (8 + 8 * n + txtlen > len) throw syntax(`the value-label table ${name} is longer than its record`, "BAD_VALUE_LABELS", start);
    const off: number[] = [];
    for (let i = 0; i < n; i++) off.push(table.u32("value labels"));
    const val: number[] = [];
    for (let i = 0; i < n; i++) val.push(table.i32("value labels"));
    const txt = table.take(txtlen, "value labels");
    const list: DtaValueLabel[] = valueLabels.get(name) ?? [];
    for (let i = 0; i < n; i++) {
      if (off[i]! >= txtlen) throw syntax(`a label of the value-label table ${name} starts beyond its text`, "BAD_VALUE_LABELS", start);
      const e = entry(val[i]!);
      // (a label of "." itself cannot be given in Stata: it is not kept)
      if (e.value === null && e.tag === undefined) continue;
      list.push({ ...e, label: cstring(txt.subarray(off[i]!), dec) });
    }
    valueLabels.set(name, list);
    table.pos = start + len;
  };
  if (l.xml) {
    c.pos = afterStrls;
    section(11, "<value_labels>", "value labels");
    while (c.isAt("<lbl>")) {
      c.tag("<lbl>", "value labels");
      const len = c.u32("value labels");
      const name = cstring(c.take(l.lblNameLen, "value labels"), dec);
      c.take(3, "value labels");
      c.need(len, "value labels");
      addTable(name, c, len);
      c.tag("</lbl>", "value labels");
    }
    c.tag("</value_labels>", "value labels");
    // The file must end with </stata_dta>: a cut closing tag is a truncated file (experiments/debug144-log.md I12).
    section(12, "</stata_dta>", "end of the file");
  } else if (release < 108) {
    // 104 and 105: n (2 bytes), the name, 1 byte, then n 2-byte values and n labels of 8 bytes; to the end of the file
    while (c.pos < bytes.length) {
      const n = c.u16("value labels");
      const name = cstring(c.take(l.lblNameLen, "value labels"), dec);
      c.take(1, "value labels");
      const vals: number[] = [];
      for (let i = 0; i < n; i++) vals.push(c.i16("value labels"));
      const list: DtaValueLabel[] = valueLabels.get(name) ?? [];
      for (let i = 0; i < n; i++) {
        const text = cstring(c.take(8, "value labels"), dec);
        if (text !== "") list.push({ value: vals[i]!, label: text });
      }
      valueLabels.set(name, list);
    }
  } else {
    // 108 to 115: the length, the name, 3 bytes, the table; to the end of the file
    while (c.pos < bytes.length) {
      const len = c.u32("value labels");
      const name = cstring(c.take(l.lblNameLen, "value labels"), dec);
      c.take(3, "value labels");
      c.need(len, "value labels");
      if (len === 0) continue;
      addTable(name, c, len);
    }
  }

  const variables: DtaVariable[] = names.map((name, i) => ({
    name, label: varLabels[i]!, format: formats[i]!, storage: kinds[i]!.storage, width: kinds[i]!.width,
    valueLabelName: lblNames[i]!,
  }));
  return { release, littleEndian: le, nvar, nobs, label, variables, columns, tags, valueLabels,
    encodingDeclared: release >= 118, warnings };
}
