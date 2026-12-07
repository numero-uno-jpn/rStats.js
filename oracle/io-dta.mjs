// Writes the Stata files (.dta) of the comparison with haven's read_dta (oracle/io-dta.R) that haven and foreign cannot
// write: the formats 104, 105, 111 (and 108, 110 with every storage type), 113 to 121 with the storage types haven does
// not use (byte, int, long, float), both byte orders, strLs (shared, empty, binary), the extended missing values and
// their labels, the left-aligned date formats, and Stata 18's alias variables (120, 121). From Stata's documentation of
// each format (help dta, dta_113 to dta_121) and, for 104 to 111, the layout src/io/stata-dta.ts reads.
//
//   node oracle/io-dta.mjs test/fixtures/io/dta/synth
//
// Each file's data are also written as <name>.json beside it (what the file holds, from Stata's meaning: the test
// compares readDta with it, and with what haven reads). Written for rStats.js (no ported code).
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const enc = new TextEncoder();

/** A growing buffer of bytes in one byte order */
class Out {
  constructor(le) {
    this.le = le;
    this.parts = [];
    this.length = 0;
  }
  bytes(b) {
    this.parts.push(Uint8Array.from(b));
    this.length += b.length;
    return this;
  }
  text(s) {
    return this.bytes(enc.encode(s));
  }
  num(n, size, kind = "u") {
    const b = new Uint8Array(size);
    const v = new DataView(b.buffer);
    if (kind === "f" && size === 4) v.setFloat32(0, n, this.le);
    else if (kind === "f") v.setFloat64(0, n, this.le);
    else if (size === 1) v.setUint8(0, n & 0xff);
    else if (size === 2) v.setUint16(0, n & 0xffff, this.le);
    else if (size === 4) v.setUint32(0, n >>> 0, this.le);
    else if (size === 8) v.setBigUint64(0, BigInt(n), this.le);
    else {
      // 3, 5 or 6 bytes: an unsigned integer
      let x = BigInt(n);
      for (let i = 0; i < size; i++) {
        b[this.le ? i : size - 1 - i] = Number(x & 0xffn);
        x >>= 8n;
      }
    }
    return this.bytes(b);
  }
  raw(hex) {
    // a hex string of a number's bytes, most significant first, written in the file's order
    const b = hex.match(/../g).map((h) => parseInt(h, 16));
    return this.bytes(this.le ? b.reverse() : b);
  }
  fixed(s, len, encoding = "utf8") {
    const b = new Uint8Array(len);
    const src = typeof s === "string" ? (encoding === "latin1" ? Uint8Array.from(Buffer.from(s, "latin1")) : enc.encode(s)) : s;
    if (src.length > len) throw new Error(`${JSON.stringify(s)} longer than ${len} bytes`);
    b.set(src);
    // the padding after the NUL: random bytes, as Stata's documentation allows (readers must ignore them)
    for (let i = src.length + 1; i < len; i++) b[i] = 0x2e;
    return this.bytes(b);
  }
  concat() {
    const out = new Uint8Array(this.length);
    let p = 0;
    for (const x of this.parts) {
      out.set(x, p);
      p += x.length;
    }
    return out;
  }
}

const TAGS = "abcdefghijklmnopqrstuvwxyz";

/** The layout of a format (the same table as src/io/stata-dta.ts) */
function layout(release) {
  return {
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

function typeCode(v, l) {
  const t = v.type;
  if (l.typeCodes === "117") {
    return { str: v.width, strL: 32768, alias: 65525, double: 65526, float: 65527, long: 65528, int: 65529, byte: 65530 }[t];
  }
  if (l.typeCodes === "111") return { str: v.width, double: 0xff, float: 0xfe, long: 0xfd, int: 0xfc, byte: 0xfb }[t];
  return { str: 0x7f + v.width, double: 0x64, float: 0x66, long: 0x6c, int: 0x69, byte: 0x62 }[t];
}

/** The bytes of a missing value of a numeric type: "." (null) or a letter */
function missing(type, tag, l) {
  const k = tag === null ? 0 : TAGS.indexOf(tag) + 1;
  if (!l.tagged && k > 0) throw new Error("no extended missing values before 113");
  switch (type) {
    case "byte": return [l.tagged ? 101 + k : 127];
    case "int": return l.tagged ? 32741 + k : 32767;
    case "long": return l.tagged ? 2147483621 + k : 2147483647;
    case "float": return (0x7f000000 + k * 0x800).toString(16).padStart(8, "0");
    case "double": return (0x7fe00000 + k * 0x100).toString(16).padStart(8, "0") + "00000000";
  }
  throw new Error(type);
}

/**
 * The bytes of a .dta file. `d`: { release, le, label, vars: [{ name, type: "byte" | "int" | "long" | "float" |
 * "double" | "str" | "strL" | "alias", width (str), format, label, lbl (value-label name) }], rows: [[value, ...]]
 * (a number, a string, null for ".", { tag: "a" } for .a, { binary: [bytes] } for a binary strL, { ref: [v, o] } for a
 * strL shared with an earlier one), valueLabels: { name: [[value or { tag }, label], ...] }, aliasBytes (for 120 and
 * 121: what an alias takes in a row; 0 unless a test says otherwise) }.
 */
export function dta(d) {
  const { release, le } = d;
  const l = layout(release);
  const o = new Out(le);
  const K = d.vars.length;
  const N = d.rows.length;
  const pos = {};
  if (l.xml) {
    o.text("<stata_dta><header><release>").text(String(release)).text("</release><byteorder>").text(le ? "LSF" : "MSF")
      .text("</byteorder><K>");
    o.num(K, release === 119 || release === 121 ? 4 : 2).text("</K><N>").num(N, release >= 118 ? 8 : 4).text("</N><label>");
    const lab = enc.encode(d.label ?? "");
    o.num(lab.length, release >= 118 ? 2 : 1).bytes(lab).text("</label><timestamp>").num(17, 1).text(" 8 Dec 2026 09:30")
      .text("</timestamp></header>");
    pos.map = o.length;
    o.text("<map>");
    for (let i = 0; i < 14; i++) o.num(0, 8); // filled in below
    o.text("</map>");
  } else {
    o.num(release, 1).num(le ? 2 : 1, 1).num(1, 1).num(0, 1).num(K, 2).num(N, 4);
    o.fixed(d.label ?? "", l.dataLabelLen, "latin1");
    if (l.timestampLen) o.fixed(" 8 Dec 2026 09:30", l.timestampLen);
  }
  const sec = (key, tag) => {
    pos[key] = o.length;
    if (l.xml) o.text(tag);
  };
  const end = (tag) => {
    if (l.xml) o.text(tag);
  };
  const strEnc = l.xml && release >= 118 ? "utf8" : d.latin1 ? "latin1" : "utf8";
  sec("types", "<variable_types>");
  for (const v of d.vars) o.num(typeCode(v, l), l.xml ? 2 : 1);
  end("</variable_types>");
  sec("varnames", "<varnames>");
  for (const v of d.vars) o.fixed(v.name, l.nameLen, strEnc);
  end("</varnames>");
  sec("sortlist", "<sortlist>");
  for (let i = 0; i <= K; i++) o.num(0, release === 119 || release === 121 ? 4 : 2);
  end("</sortlist>");
  sec("formats", "<formats>");
  for (const v of d.vars) o.fixed(v.format ?? (v.type === "str" || v.type === "strL" ? "%9s" : "%9.0g"), l.formatLen);
  end("</formats>");
  sec("lblnames", "<value_label_names>");
  for (const v of d.vars) o.fixed(v.lbl ?? "", l.lblNameLen, strEnc);
  end("</value_label_names>");
  sec("varlabels", "<variable_labels>");
  for (const v of d.vars) o.fixed(v.label ?? "", l.varLabelLen, strEnc);
  end("</variable_labels>");
  // characteristics: one, to be skipped (its contents hold the closing tag, as Stata's documentation warns)
  if (l.xml) {
    sec("chars", "<characteristics>");
    const content = new Out(le).fixed("_dta", l.nameLen).fixed("note1", l.nameLen).text("</characteristics> inside\0").concat();
    o.text("<ch>").num(content.length, 4).bytes(content).text("</ch>").text("</characteristics>");
  } else if (l.expansionLenLen) {
    const content = enc.encode("_dta\0note1\0an expansion field\0");
    o.num(1, 1).num(content.length, l.expansionLenLen).bytes(content);
    o.num(0, 1).num(0, l.expansionLenLen);
  }
  // data, and the strLs they refer to
  const gso = [];
  sec("data", "<data>");
  d.rows.forEach((row, j) => {
    d.vars.forEach((v, i) => {
      const x = row[i];
      switch (v.type) {
        case "str": {
          const b = enc.encode(x);
          if (b.length > v.width) throw new Error(`${x} longer than str${v.width}`);
          const f = new Uint8Array(v.width);
          f.set(b);
          for (let k = b.length + 1; k < v.width; k++) f[k] = 0x78; // junk after the NUL
          o.bytes(f);
          break;
        }
        case "strL": {
          let vv = 0;
          let oo = 0;
          if (x && typeof x === "object" && x.ref) [vv, oo] = x.ref;
          else if (x !== "") {
            vv = i + 1;
            oo = j + 1;
            gso.push({ v: vv, o: oo, x });
          }
          o.num(vv, l.strlV).num(oo, l.strlO);
          break;
        }
        case "alias":
          for (let k = 0; k < (d.aliasBytes ?? 0); k++) o.num(0, 1);
          break;
        default:
          if (x === null || (typeof x === "object" && x.tag)) {
            const m = missing(v.type, x === null ? null : x.tag, l);
            if (Array.isArray(m)) o.bytes(m);
            else if (typeof m === "number") o.num(m, v.type === "int" ? 2 : 4);
            else o.raw(m);
          } else if (v.type === "float" || v.type === "double") o.num(x, v.type === "float" ? 4 : 8, "f");
          else o.num(x, { byte: 1, int: 2, long: 4 }[v.type]);
      }
    });
  });
  end("</data>");
  sec("strls", "<strls>");
  for (const g of gso) {
    const binary = typeof g.x === "object" && g.x.binary;
    const content = binary ? Uint8Array.from(g.x.binary) : Uint8Array.from([...enc.encode(g.x), 0]);
    o.text("GSO").num(g.v, 4).num(g.o, release === 117 ? 4 : 8).num(binary ? 129 : 130, 1).num(content.length, 4).bytes(content);
  }
  end("</strls>");
  sec("vallabs", "<value_labels>");
  for (const [name, entries] of Object.entries(d.valueLabels ?? {})) {
    if (release < 108) {
      o.num(entries.length, 2).fixed(name, l.lblNameLen).num(0, 1);
      for (const [v] of entries) o.num(v, 2);
      for (const [, t] of entries) o.fixed(t, 8);
      continue;
    }
    const sorted = entries.map(([v, t]) => [typeof v === "object" ? 2147483621 + TAGS.indexOf(v.tag) + 1 : v, t])
      .sort((a, b) => a[0] - b[0]);
    const txt = [];
    const off = [];
    for (const [, t] of sorted) {
      off.push(txt.length);
      txt.push(...enc.encode(t), 0);
    }
    const table = new Out(le);
    table.num(sorted.length, 4).num(txt.length, 4);
    for (const x of off) table.num(x, 4);
    for (const [v] of sorted) table.num(v, 4);
    table.bytes(txt);
    const t = table.concat();
    if (l.xml) o.text("<lbl>");
    o.num(t.length, 4).fixed(name, l.lblNameLen, strEnc).bytes([0, 0, 0]).bytes(t);
    if (l.xml) o.text("</lbl>");
  }
  end("</value_labels>");
  if (l.xml) {
    pos.end = o.length;
    o.text("</stata_dta>");
    pos.eof = o.length;
  }
  const out = o.concat();
  if (l.xml) {
    const v = new DataView(out.buffer);
    const list = [0, pos.map, pos.types, pos.varnames, pos.sortlist, pos.formats, pos.lblnames, pos.varlabels, pos.chars,
      pos.data, pos.strls, pos.vallabs, pos.end, pos.eof];
    // (d.zeroMap: entries written as 0, as Stata 13 to 18 do for <variable_labels> in some files)
    list.forEach((p, i) => v.setBigUint64(pos.map + 5 + 8 * i, BigInt((d.zeroMap ?? []).includes(i) ? 0 : p), le));
  }
  return out;
}

// ---- the data sets ----

/** The numeric types with values at their limits, ".", and (113 on) extended missing values and their labels */
function numbers(release) {
  const tagged = release >= 113;
  const t = (x) => (tagged ? { tag: x } : null);
  const vars = [
    { name: "b", type: "byte", label: "A byte", lbl: "yesno" },
    { name: "i", type: "int", format: "%8.0g" },
    { name: "l", type: "long", format: "%12.0g" },
    { name: "f", type: "float" },
    { name: "d", type: "double", format: "%10.0g" },
    { name: "s", type: "str", width: 6, format: "%-6s" },
  ];
  const maxB = tagged ? 100 : 126;
  const maxI = tagged ? 32740 : 32766;
  const maxL = tagged ? 2147483620 : 2147483646;
  const rows = [
    [1, -32767, -2147483647, 1.5, Math.PI, "first"],
    [2, maxI, maxL, -1.7014117331926443e38, -1.7976931348623157e308, "second"],
    [maxB, 0, 0, 0.1, Number.MAX_VALUE / 2, "s"],
    [-127, null, null, null, null, ""],
    [null, t("a"), t("b"), t("z"), t("y"), "  lead"],
    [t("a"), t("z"), t("z"), t("a"), t("a"), "trl  "],
    [t("z"), 7, 7, 7, 7, "x"],
  ];
  const valueLabels = { yesno: [[1, "Yes"], [2, "No"], [100, "Hundred"]] };
  if (tagged) valueLabels.yesno.push([{ tag: "a" }, "Refused"], [{ tag: "z" }, "Unknown"]);
  if (release < 108) valueLabels.yesno = [[1, "Yes"], [2, "No"], [100, "Hundred"]];
  return { vars, rows, valueLabels };
}

/** Dates in every date format, left-aligned ones included */
function dates(release) {
  const fmts = release < 105 ? ["%d", "%-d", "%9.0g"] : release < 113 ? ["%d", "%-d", "%dD_m_Y", "%9.0g"]
    : ["%td", "%-td", "%d", "%tdD_m_Y", "%tc", "%-tc", "%tC", "%-tC", "%tm", "%tq", "%tw", "%th", "%ty", "%tb"];
  const vars = fmts.map((f, i) => ({ name: `v${i + 1}`, type: "double", format: f.slice(0, layout(release).formatLen - 1) }));
  const vals = [0, -1, 23716, 1579598146120, 1830297600000, 1830297627000, -3653, 1, null];
  return { vars, rows: vals.map((x) => fmts.map(() => x)) };
}

/**
 * strLs: own, shared (an earlier row's), empty ((0,0)), long, Japanese from 118 on (haven does not convert the strLs of
 * 117 from windows-1252, as it does its other strings), trailing blanks; binary ones are in binary-* (haven refuses them)
 */
function strls(release) {
  const vars = [{ name: "id", type: "byte" }, { name: "t", type: "strL", label: "Long text" }, { name: "u", type: "strL" }];
  const long = "x".repeat(3000);
  const rows = [
    [1, "first", long],
    [2, { ref: [2, 1] }, ""],
    [3, "", { ref: [3, 1] }],
    [4, "four", release >= 118 ? "日本語のテキスト" : "text"],
    [5, { ref: [3, 4] }, "  trailing  "],
  ];
  return { vars, rows };
}

const RELEASES = [104, 105, 108, 110, 111, 113, 114, 115, 117, 118, 119, 120, 121];

/** Every synthetic file: [name, the data set] */
export function synthetic() {
  const files = [];
  for (const release of RELEASES) {
    for (const le of [true, false]) {
      const o = le ? "lsf" : "msf";
      files.push([`numbers-${release}-${o}.dta`, { release, le, label: `Numbers ${release}`, ...numbers(release) }]);
      files.push([`dates-${release}-${o}.dta`, { release, le, label: "", ...dates(release) }]);
      if (release >= 117) files.push([`strls-${release}-${o}.dta`, { release, le, label: "strL", ...strls(release) }]);
    }
  }
  // binary strLs (GSO type 129): bytes as they are, NULs included
  for (const release of [117, 118, 119]) {
    files.push([`binary-${release}.dta`, { release, le: release !== 118, label: "", vars: [{ name: "id", type: "byte" }, { name: "t", type: "strL" }],
      rows: [[1, { binary: [0x61, 0x62, 0x00, 0x63] }], [2, { binary: [] }], [3, { ref: [2, 1] }], [4, "text"]] }]);
  }
  // no rows; no variables
  for (const release of [110, 117, 118]) {
    files.push([`empty-${release}.dta`, { release, le: true, ...numbers(release), rows: [] }]);
    files.push([`novars-${release}.dta`, { release, le: true, vars: [], rows: [[], []] }]);
  }
  // Stata 18's alias variables (an alias takes nothing in a row)
  for (const release of [120, 121]) {
    files.push([`alias-${release}.dta`, { release, le: true, label: "alias",
      vars: [{ name: "id", type: "long" }, { name: "linked", type: "alias", format: "%9.0g" }, { name: "s", type: "str", width: 3 }],
      rows: [[1, null, "a"], [2, null, "bb"], [3, null, "ccc"]] }]);
  }
  // a value-label table that no variable uses, and a variable whose table is missing
  files.push(["labels-118.dta", { release: 118, le: true, vars: [{ name: "x", type: "int", lbl: "missing_table" },
    { name: "y", type: "int", lbl: "used" }], rows: [[1, 1], [2, 2]],
    valueLabels: { unused: [[1, "One"]], used: [[2, "Two"], [1, "One"], [-5, "Minus five"]] } }]);
  // Latin-1 strings in an old file (haven reads them as windows-1252)
  files.push(["latin1-114.dta", { release: 114, le: true, latin1: true, label: "Café",
    vars: [{ name: "s", type: "str", width: 8, label: "été" }], rows: [["abc"], ["xyz"]] }]);
  return files;
}

/** What a data set holds, as JSON (numbers, strings, null; tags as { tag }; a binary strL as its text up to a NUL) */
function expected(d) {
  return {
    release: d.release, label: d.label ?? "", names: d.vars.map((v) => v.name), formats: d.vars.map((v) => v.format ?? null),
    labels: d.vars.map((v) => v.label ?? ""), types: d.vars.map((v) => v.type),
    rows: d.rows.map((r) => r.map((x, i) => {
      if (x && typeof x === "object" && x.binary) return String.fromCharCode(...x.binary);
      if (x && typeof x === "object" && x.ref) {
        const [v, o] = x.ref;
        const y = d.rows[o - 1][v - 1];
        return y && typeof y === "object" && y.binary ? String.fromCharCode(...y.binary) : y;
      }
      if (d.vars[i].type === "float" && typeof x === "number") return Math.fround(x);
      return x;
    })),
    valueLabels: d.valueLabels ?? {}, lbl: d.vars.map((v) => v.lbl ?? ""),
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const dir = process.argv[2] ?? "test/fixtures/io/dta/synth";
  mkdirSync(dir, { recursive: true });
  const files = synthetic();
  for (const [name, d] of files) {
    writeFileSync(join(dir, name), dta(d));
    writeFileSync(join(dir, name.replace(/\.dta$/, ".json")), JSON.stringify(expected(d)));
  }
  console.log(`${files.length} files in ${dir}`);
}
