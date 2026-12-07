// Character encodings of the readers of /io: R's and iconv's names of encodings (CP932, SJIS, EUC-JP, latin1, ...) as
// the labels of TextDecoder, and the choice between UTF-8 and Shift_JIS for a file that does not declare its encoding
// (SAS transport files never do; SPSS and SAS files may not). R's readers have no such choice: haven's read_xpt
// has no encoding at all, and reads Shift_JIS strings as broken UTF-8.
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

const valid = (label: string, bytes: readonly Uint8Array[]): boolean => {
  const dec = new TextDecoder(label, { fatal: true });
  try {
    for (const b of bytes) dec.decode(b);
    return true;
  } catch {
    return false;
  }
};

/**
 * The encoding of strings whose bytes are given: UTF-8 when all of them are valid UTF-8 (so also when they are all
 * ASCII), else Shift_JIS when all are valid Shift_JIS, else windows-1252 (every byte is a character there)
 */
export function detectEncoding(bytes: readonly Uint8Array[]): "utf-8" | "shift_jis" | "windows-1252" {
  if (valid("utf-8", bytes)) return "utf-8";
  if (valid("shift_jis", bytes)) return "shift_jis";
  return "windows-1252";
}
