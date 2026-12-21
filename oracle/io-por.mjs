// Writes the SPSS portable files (.por) of the comparison with haven's read_por (oracle/io-por.R): haven cannot write
// .por, so these are made here, from the records of the format as src/io/spss-por.ts reads them (oracle/io/specs/
// spss-por.md): the 200-byte vanity header, the 256-byte character table, "SPSSPORT", the version, date and time,
// then tagged records (4 the variable count, 5 the precision, 7 a variable, 8/9/A/B missing values, C a label, D value
// labels, F the data, Z the end), with numbers in base 30 and every line 80 characters long.
//
//   node oracle/io-por.mjs test/fixtures/io/por
//
// Written for rStats.js (no ported code).
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";


// The portable character set: position 64 + i holds the i-th character of this string (the positions that
// src/io/spss-por.ts reads); the table written maps each position to the byte used for it, here the position itself
// except CR and LF, which would break the lines
const PORTABLE = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz .<(+|&[]!$*);^-/|,%_>`:#@'=\"";
const table = new Uint8Array(256);
for (let i = 0; i < 256; i++) table[i] = i;
table[10] = 1;
table[13] = 2;
const byteOf = new Map();
for (let i = 0; i < PORTABLE.length; i++) if (!byteOf.has(PORTABLE[i])) byteOf.set(PORTABLE[i], table[64 + i]);

function enc(text) {
  return Array.from(text, (ch) => {
    const b = byteOf.get(ch);
    if (b === undefined) throw new Error(`not a portable character: ${JSON.stringify(ch)}`);
    return b;
  });
}

const DIGITS = "0123456789ABCDEFGHIJKLMNOPQRST";

/** A number in base 30 as the format writes it: sign, digits, "." and up to `frac` digits of the fraction, "/" */
function base30(v, frac = 16) {
  if (v === null) return "*.";
  if (!Number.isFinite(v)) throw new Error("not finite");
  const neg = v < 0;
  // |v| exactly as m / 2^k (m, k whole): from the bits of the double
  const dv = new DataView(new ArrayBuffer(8));
  dv.setFloat64(0, Math.abs(v));
  const bits = dv.getBigUint64(0);
  const expo = Number((bits >> 52n) & 0x7ffn);
  let m = bits & ((1n << 52n) - 1n);
  let e = expo - 1075;
  if (expo === 0) e = -1074;
  else m |= 1n << 52n;
  let num = m;
  let den = 1n;
  if (e >= 0) num <<= BigInt(e);
  else den <<= BigInt(-e);
  let int = num / den;
  num %= den;
  let s = int === 0n ? "0" : "";
  while (int > 0n) {
    s = DIGITS[Number(int % 30n)] + s;
    int /= 30n;
  }
  if (num > 0n) {
    let f = "";
    for (let i = 0; i < frac && num > 0n; i++) {
      num *= 30n;
      f += DIGITS[Number(num / den)];
      num %= den;
    }
    s += "." + f;
  }
  return (neg ? "-" : "") + s;
}

/** A file from its records; the text is folded into 80-character lines */
function por(records) {
  const vanity = new Uint8Array(200).fill(0x20);
  vanity.set(new TextEncoder().encode("ASCII SPSS PORT FILE"), 0);
  const body = [...enc("SPSSPORT"), ...enc("A"), ...records];
  const all = [...vanity, ...table, ...body];
  const lines = [];
  for (let i = 0; i < all.length; i += 80) {
    const line = all.slice(i, i + 80);
    lines.push(...line, 13, 10);
  }
  return new Uint8Array(lines);
}

const num = (v) => enc(base30(v) + (v === null ? "" : "/"));
const str = (s) => enc(base30(s.length) + "/" + s);
const tag = (t) => enc(t);

/** The records of a data set: variables { name, width (0 numeric), fmt [type, width, dec], label, missing, labels } */
export function dataset(vars, rows) {
  const r = [];
  r.push(...str("20261207"), ...str("120000"));
  r.push(...tag("1"), ...str("rStats.js io136"));
  r.push(...tag("4"), ...num(vars.length));
  r.push(...tag("5"), ...num(11));
  for (const v of vars) {
    const [ft, fw, fd] = v.fmt ?? (v.width ? [1, v.width, 0] : [5, 8, 2]);
    r.push(...tag("7"), ...num(v.width), ...str(v.name), ...num(ft), ...num(fw), ...num(fd), ...num(ft), ...num(fw), ...num(fd));
    if (v.missing) {
      const m = v.missing;
      const val = (x) => (v.width ? str(x) : num(x));
      if (m.values) for (const x of m.values) r.push(...tag("8"), ...val(x));
      if (m.range) r.push(...tag("B"), ...val(m.range[0]), ...val(m.range[1]));
      if (m.lo !== undefined) r.push(...tag("9"), ...val(m.lo));
      if (m.hi !== undefined) r.push(...tag("A"), ...val(m.hi));
    }
    if (v.label) r.push(...tag("C"), ...str(v.label));
  }
  for (const v of vars) {
    if (!v.labels) continue;
    r.push(...tag("D"), ...num(1), ...str(v.name), ...num(v.labels.length));
    for (const [value, label] of v.labels) r.push(...(v.width ? str(value) : num(value)), ...str(label));
  }
  r.push(...tag("F"));
  for (const row of rows) {
    vars.forEach((v, j) => {
      const x = row[j];
      if (v.width) r.push(...str(x));
      else r.push(...num(x));
    });
  }
  r.push(...tag("Z"));
  return por(r);
}

// (run directly: the files; imported (scripts/demo-samples.mjs): the writer only)
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = process.argv[2] ?? "test/fixtures/io/por";
  mkdirSync(out, { recursive: true });
  const SPSS_EPOCH = 12219379200;
  const day = (iso) => Date.parse(iso + "T00:00:00Z") / 1000 + SPSS_EPOCH;

  const files = {
    "basic.por": dataset([
      { name: "id", width: 0, fmt: [5, 8, 0] },
      { name: "x", width: 0, label: "A number" },
      { name: "s", width: 10, label: "Some text" },
      { name: "d", width: 0, fmt: [20, 11, 0] },
      { name: "t", width: 0, fmt: [22, 20, 0] },
      { name: "h", width: 0, fmt: [21, 8, 0] },
    ], [
      [1, 0.1, "a", day("2026-12-07"), day("2026-12-07") + 45296.5, 45296.5],
      [2, -1234.5678, "  lead", day("1960-01-01"), day("1970-01-01"), 0],
      [3, 1e15, "trail  ", day("1582-10-15"), day("2000-02-29") + 1, 86399],
      [4, null, "", null, null, null],
      [5, 1 / 3, "x y", day("2100-02-28"), day("1959-12-31") + 86399, 3600 * 30],
    ]),
    "labels.por": dataset([
      { name: "yn", width: 0, label: "Answer", missing: { values: [8, 9] }, labels: [[1, "Yes"], [2, "No"], [9, "Refused"]] },
      { name: "rng", width: 0, missing: { range: [97, 99] }, labels: [[1, "Low"], [98, "DK"]] },
      { name: "lo", width: 0, missing: { lo: -2 }, labels: [[-1, "Neg"]] },
      { name: "hi", width: 0, missing: { hi: 100 } },
      { name: "st", width: 4, missing: { values: ["x", "zz"] }, labels: [["a", "Alpha"], ["x", "Missing"]] },
      { name: "un", width: 0, labels: [[3, "c"], [1, "a"], [2, "same"], [4, "same"], [70, "unused"], [2.5, "half"]] },
    ], [
      [1, 1, -5, 1, "a", 3],
      [2, 50, -1, 99, "b", 1],
      [8, 97, 0, 100, "x", 2],
      [9, 98, -2, 101, "", 5],
      [null, 99, 2, null, "zz", 2.5],
      [3, -1, -100, 1000, "a", null],
    ]),
    "empty.por": dataset([{ name: "a", width: 0 }, { name: "b", width: 3 }], []),
    "one.por": dataset([{ name: "a", width: 0 }, { name: "b", width: 3 }], [[1.5, "one"]]),
    "numbers.por": dataset([{ name: "v", width: 0 }],
      [0.1, 0.2, 0.3, 1e-10, 123456789.123, 2 ** 52 + 1, -0.5, 1e100, 7e-300, Math.PI, Math.E, 1 / 7].map((x) => [x])),
  };
  for (const [name, bytes] of Object.entries(files)) writeFileSync(join(out, name), bytes);
  console.log(`wrote ${Object.keys(files).length} files to ${out}`);
}
