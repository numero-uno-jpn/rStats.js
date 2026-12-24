// Character encodings of the readers of /io: R's and iconv's names of encodings (CP932, SJIS, EUC-JP, latin1, ...) as
// the labels of TextDecoder, and the choice among UTF-8, Shift_JIS and EUC-JP for text that does not declare its
// encoding (a CSV file; SAS transport files never do; SPSS and SAS files may not), robust to a few broken bytes (read
// as U+FFFD, with a warning). R's readers have no such choice: read.csv reads the locale's encoding, haven's read_xpt
// has no encoding at all and reads Shift_JIS strings as broken UTF-8.
//
// The strings of such a file are first read as windows-1252, which maps each byte to one character and back, so that
// their bytes can be had again and decoded as the encoding chosen.
//
// Written for rStats.js (no ported code), from the WHATWG Encoding Standard's labels and R's documentation of iconv.

/** R's and iconv's names (upper case, without "-" and "_") mapped to TextDecoder's labels */
const ALIASES: Record<string, string> = {
  UTF8: "utf-8", UTF8BOM: "utf-8",
  CP932: "shift_jis", MS932: "shift_jis", WINDOWS31J: "shift_jis", SJIS: "shift_jis", SHIFTJIS: "shift_jis",
  XSJIS: "shift_jis", CSSHIFTJIS: "shift_jis", MSKANJI: "shift_jis", IBM943: "shift_jis",
  CP936: "gbk", MS936: "gbk", WINDOWS936: "gbk", CP949: "euc-kr", MS949: "euc-kr", CP950: "big5", MS950: "big5",
  CP874: "windows-874", CP65001: "utf-8",
  EUCJP: "euc-jp", EUCJPMS: "euc-jp", CSEUCPKDFMTJAPANESE: "euc-jp", CP51932: "euc-jp", CP20932: "euc-jp",
  ISO2022JP: "iso-2022-jp", CSISO2022JP: "iso-2022-jp",
  LATIN1: "windows-1252", ISO88591: "windows-1252", CP1252: "windows-1252", WINDOWS1252: "windows-1252",
  WLATIN1: "windows-1252",
  UTF16LE: "utf-16le", UTF16BE: "utf-16be", UTF16: "utf-16le",
};

/**
 * The TextDecoder label of an encoding given by name: R's and iconv's names ("CP932", "SJIS", "EUC-JP", "latin1",
 * "UTF-8"), else the name itself if TextDecoder knows it. An unknown name is a RangeError.
 */
export function encodingLabel(name: string, fn: string): string {
  if (typeof name !== "string") throw new TypeError(`${fn}: encoding must be a string`);
  const key = name.toUpperCase().replace(/[-_\s]/g, "");
  const label = ALIASES[key] ?? name;
  try {
    return new TextDecoder(label).encoding;
  } catch {
    throw new RangeError(`${fn}: unknown encoding ${JSON.stringify(name)} (for Japanese: "UTF-8", "CP932" (Shift_JIS), "EUC-JP")`);
  }
}

/** The byte of each character that windows-1252 gives (every byte decodes to one character, and back) */
let back: Map<string, number> | undefined;
function backMap(): Map<string, number> {
  if (!back) {
    back = new Map();
    const dec = new TextDecoder("windows-1252");
    for (let b = 0; b < 256; b++) back.set(dec.decode(new Uint8Array([b])), b);
  }
  return back;
}

/**
 * The bytes of a string read as windows-1252 (or byte by byte as Latin-1, as some header fields are); null when a
 * character is neither
 */
export function bytesOf(s: string): Uint8Array | null {
  const m = backMap();
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) {
    const ch = s[i]!;
    const b = m.get(ch) ?? (ch.charCodeAt(0) < 256 ? ch.charCodeAt(0) : undefined);
    if (b === undefined) return null;
    out[i] = b;
  }
  return out;
}

/** Characters that mark Japanese text: kana, CJK ideographs, CJK and full-width punctuation and forms */
const JAPANESE = /[\u3000-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff01-\uff5e]/g;
/** Half-width katakana (Shift_JIS's single bytes 0xA1-0xDF) */
const HALF_KANA = /[\uff61-\uff9f]/g;
const count = (t: string, re: RegExp): number => t.match(re)?.length ?? 0;

/** How bytes read in one encoding: the bytes that are not valid in it (each read as U+FFFD), and what they read as */
interface Profile {
  readonly label: "utf-8" | "shift_jis" | "euc-jp";
  /** The invalid sequences (a U+FFFD that the bytes themselves hold, EF BF BD in UTF-8, is not one) */
  readonly invalid: number;
  /** The characters beyond ASCII, U+FFFD aside */
  readonly wide: number;
  /** Of them, kana, kanji and full-width forms */
  readonly japanese: number;
  /** Of them, half-width katakana */
  readonly halfKana: number;
}
function profile(label: Profile["label"], bytes: readonly Uint8Array[]): Profile {
  const dec = new TextDecoder(label);
  let invalid = 0;
  let wide = 0;
  let japanese = 0;
  let halfKana = 0;
  for (const b of bytes) {
    const t = dec.decode(b);
    const bad = count(t, /\ufffd/g) - (label === "utf-8" ? literalFffd(b) : 0);
    invalid += bad;
    wide += count(t, /[^\x00-\x7f\ufffd]/g);
    japanese += count(t, JAPANESE);
    halfKana += count(t, HALF_KANA);
  }
  return { label, invalid, wide, japanese, halfKana };
}
/** The U+FFFD characters written in UTF-8 bytes (EF BF BD) */
function literalFffd(b: Uint8Array): number {
  let n = 0;
  for (let i = 0; i + 2 < b.length; i++) if (b[i] === 0xef && b[i + 1] === 0xbf && b[i + 2] === 0xbd) n++;
  return n;
}

/** The encoding chosen for bytes that do not say theirs */
export interface EncodingChoice {
  /** TextDecoder's name of the encoding chosen */
  readonly encoding: "utf-8" | "shift_jis" | "euc-jp" | "windows-1252";
  /** The sequences that are not valid in it (read as U+FFFD); 0 for windows-1252, where every byte is a character */
  readonly invalid: number;
  /** Valid UTF-8 without Japanese that is also valid Shift_JIS of Japanese (short half-width katakana): it may be either */
  readonly ambiguous: boolean;
}

/**
 * The encoding of strings whose bytes are given, Japanese in mind. Valid UTF-8 (so also plain ASCII) is UTF-8; else
 * valid Shift_JIS or valid EUC-JP (the one with more kana and kanji when both are valid; Shift_JIS on a tie); else the
 * one of the three with the fewest invalid sequences, when they are few (at most a fifth of the characters beyond
 * ASCII): a file with a broken byte or two is still read in its encoding, the broken bytes as U+FFFD; else
 * windows-1252 (every byte is a character there: a Latin-1 file).
 */
export function chooseEncoding(bytes: readonly Uint8Array[]): EncodingChoice {
  const utf8 = profile("utf-8", bytes);
  const sjis = profile("shift_jis", bytes);
  if (utf8.invalid === 0) {
    // (half-width katakana in Shift_JIS can be valid UTF-8: "ﾃｽ" is C3 BD, "ý"; only a short run of them is, since they
    // must alternate a byte C2-DF and a byte A1-BF: a longer text of Latin letters, "éééé", is surely UTF-8)
    const ambiguous = utf8.wide > 0 && utf8.wide <= 10 && utf8.japanese === 0 && sjis.invalid === 0 && sjis.japanese + sjis.halfKana >= 0.9 * sjis.wide;
    return { encoding: "utf-8", invalid: 0, ambiguous };
  }
  const euc = profile("euc-jp", bytes);
  if (sjis.invalid === 0 && euc.invalid === 0) return { encoding: euc.japanese > sjis.japanese ? "euc-jp" : "shift_jis", invalid: 0, ambiguous: false };
  if (sjis.invalid === 0) return { encoding: "shift_jis", invalid: 0, ambiguous: false };
  if (euc.invalid === 0) return { encoding: "euc-jp", invalid: 0, ambiguous: false };
  const best = [utf8, sjis, euc].reduce((a, b) => (b.invalid < a.invalid ? b : a));
  // (a short UTF-8 file with a broken byte or two and few other characters beyond ASCII: still UTF-8 when those few are
  // Japanese there, as the documentation says, rather than windows-1252 for the whole text; Latin-1 bytes never make
  // Japanese in UTF-8; 1.44.3)
  if (best.invalid <= 0.2 * (best.invalid + best.wide) || (best.label === "utf-8" && best.japanese > 0 && best.invalid <= 2)) return { encoding: best.label, invalid: best.invalid, ambiguous: false };
  return { encoding: "windows-1252", invalid: 0, ambiguous: false };
}

/**
 * Whether strings that a file calls ASCII of 7 or 8 bits (no code page) are surely not windows-1252, the reading of such
 * a file: valid UTF-8, or valid Shift_JIS or EUC-JP whose Japanese characters mostly stand in runs of two or more. Latin
 * text can be valid Shift_JIS too, but a letter with an accent (or a curly apostrophe) then makes one character with the
 * letter after it ("Müller", "it’s"), and the runs of French ("éléments") begin with bytes of E0 to FC, not with the
 * bytes 81 to 9F of kana and common kanji
 */
export function surelyNotLatin(bytes: readonly Uint8Array[]): boolean {
  const { encoding, invalid } = chooseEncoding(bytes);
  if (encoding === "windows-1252" || invalid > 0) return false;
  if (encoding === "utf-8") return true;
  let japanese = 0, inRuns = 0, common = 0;
  const dec = new TextDecoder(encoding);
  for (const b of bytes) {
    for (const run of dec.decode(b).match(new RegExp(`(?:${JAPANESE.source})+`, "g")) ?? []) {
      japanese += run.length;
      if (run.length > 1) inRuns += run.length;
    }
    for (let i = 0; i < b.length; i++) {
      const lead = b[i]!;
      if (lead < 0x81 || (encoding === "shift_jis" && lead >= 0xa0 && lead <= 0xdf)) continue;
      if (lead <= 0x9f || encoding === "euc-jp") common++;
      i++;
    }
  }
  return inRuns > japanese / 2 && common > japanese / 2;
}

/** The sequences of the bytes that are not valid in the encoding (TextDecoder's name): each is read as U+FFFD */
export function invalidSequences(label: string, bytes: readonly Uint8Array[]): number {
  if (label !== "utf-8" && label !== "shift_jis" && label !== "euc-jp") {
    const dec = new TextDecoder(label);
    return bytes.reduce((n, b) => n + count(dec.decode(b), /\ufffd/g), 0);
  }
  return profile(label, bytes).invalid;
}

/** The name of an encoding in a message ("UTF-8", "Shift_JIS", "EUC-JP", else TextDecoder's) */
export const encodingName = (label: string): string =>
  ({ "utf-8": "UTF-8", shift_jis: "Shift_JIS", "euc-jp": "EUC-JP", "windows-1252": "windows-1252" })[label] ?? label;
