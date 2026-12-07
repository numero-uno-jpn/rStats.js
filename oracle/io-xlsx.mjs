// Writes the workbooks (.xlsx) of the comparison with readxl (oracle/io-readxl.R): the R image has no package that
// writes .xlsx, so these are made here, from the parts of an Office Open XML workbook as src/io/xlsx.ts reads them
// ([Content_Types].xml, the relationships, xl/workbook.xml, the worksheets, xl/sharedStrings.xml, xl/styles.xml) in
// a ZIP file (stored or deflated with Node's zlib).
//
//   node oracle/io-xlsx.mjs test/fixtures/io/xlsx
//
// A cell is given as a value: a number, a string (shared), { inline: "s" }, true/false, { error: "#DIV/0!" },
// { formula: "1+1", value: 2 } (a cached result; a string result with t="str"), { date: serial, fmt: id or code },
// or null (no cell). Written for rStats.js (no ported code).
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { deflateRawSync } from "node:zlib";


// ---- ZIP ----
const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(bytes) {
  let c = 0xffffffff;
  for (const b of bytes) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function zip(files, deflate = true) {
  const parts = [];
  const central = [];
  let offset = 0;
  for (const [name, text] of files) {
    const data = Buffer.from(text, "utf8");
    const comp = deflate ? deflateRawSync(data) : data;
    const nameBytes = Buffer.from(name, "utf8");
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(deflate ? 8 : 0, 8);
    local.writeUInt32LE(crc32(data), 14);
    local.writeUInt32LE(comp.length, 18);
    local.writeUInt32LE(data.length, 22);
    local.writeUInt16LE(nameBytes.length, 26);
    parts.push(local, nameBytes, comp);
    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0);
    cen.writeUInt16LE(20, 4);
    cen.writeUInt16LE(20, 6);
    cen.writeUInt16LE(0x0800, 8);
    cen.writeUInt16LE(deflate ? 8 : 0, 10);
    cen.writeUInt32LE(crc32(data), 16);
    cen.writeUInt32LE(comp.length, 20);
    cen.writeUInt32LE(data.length, 24);
    cen.writeUInt16LE(nameBytes.length, 28);
    cen.writeUInt32LE(offset, 42);
    central.push(cen, nameBytes);
    offset += 30 + nameBytes.length + comp.length;
  }
  const cd = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(cd.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, cd, end]);
}

// ---- workbook ----
const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const colName = (j) => {
  let s = "";
  for (let n = j + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
};

/** sheets: [{ name, rows: [[cell, ...], ...], merged?: ["A1:B1"] }]; options: { date1904, deflate } */
export function workbook(sheets, options = {}) {
  const shared = [];
  const sharedIndex = new Map();
  const si = (s) => {
    if (!sharedIndex.has(s)) {
      sharedIndex.set(s, shared.length);
      shared.push(s);
    }
    return sharedIndex.get(s);
  };
  // styles: 0 general, then one xf per number format used
  const customFmts = new Map();
  const xfs = [0];
  const xfFor = (fmt) => {
    let id = fmt;
    if (typeof fmt === "string") {
      if (!customFmts.has(fmt)) customFmts.set(fmt, 164 + customFmts.size);
      id = customFmts.get(fmt);
    }
    let k = xfs.indexOf(id);
    if (k < 0) {
      xfs.push(id);
      k = xfs.length - 1;
    }
    return k;
  };
  const sheetXml = sheets.map((sh) => {
    const rows = sh.rows.map((row, i) => {
      const cells = row.map((v, j) => {
        if (v === null || v === undefined) return "";
        const r = `${colName(j)}${i + 1}`;
        if (typeof v === "number") return `<c r="${r}"><v>${v}</v></c>`;
        if (typeof v === "string") return `<c r="${r}" t="s"><v>${si(v)}</v></c>`;
        if (typeof v === "boolean") return `<c r="${r}" t="b"><v>${v ? 1 : 0}</v></c>`;
        if ("inline" in v) return `<c r="${r}" t="inlineStr"><is><t xml:space="preserve">${esc(v.inline)}</t></is></c>`;
        if ("error" in v) return `<c r="${r}" t="e"><v>${esc(v.error)}</v></c>`;
        if ("formula" in v) {
          return typeof v.value === "string"
            ? `<c r="${r}" t="str"><f>${esc(v.formula)}</f><v>${esc(v.value)}</v></c>`
            : `<c r="${r}"><f>${esc(v.formula)}</f><v>${v.value}</v></c>`;
        }
        if ("date" in v) return `<c r="${r}" s="${xfFor(v.fmt ?? 14)}"><v>${v.date}</v></c>`;
        if ("styled" in v) return `<c r="${r}" s="${xfFor(v.fmt)}"><v>${v.styled}</v></c>`;
        if ("blankStyled" in v) return `<c r="${r}" s="${xfFor(v.blankStyled)}"/>`;
        throw new Error(`unknown cell ${JSON.stringify(v)}`);
      }).join("");
      return cells ? `<row r="${i + 1}">${cells}</row>` : "";
    }).join("");
    const merged = sh.merged?.length
      ? `<mergeCells count="${sh.merged.length}">${sh.merged.map((m) => `<mergeCell ref="${m}"/>`).join("")}</mergeCells>`
      : "";
    return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows}</sheetData>${merged}</worksheet>`;
  });
  const files = [];
  files.push(["[Content_Types].xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((_, k) => `<Override PartName="/xl/worksheets/sheet${k + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}<Override PartName="/xl/sharedStrings.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sharedStrings+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`]);
  files.push(["_rels/.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`]);
  files.push(["xl/workbook.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">${options.date1904 ? '<workbookPr date1904="1"/>' : ""}<sheets>${sheets.map((sh, k) => `<sheet name="${esc(sh.name)}" sheetId="${k + 1}" r:id="rId${k + 1}"/>`).join("")}</sheets></workbook>`]);
  files.push(["xl/_rels/workbook.xml.rels", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_, k) => `<Relationship Id="rId${k + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${k + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" Target="sharedStrings.xml"/><Relationship Id="rId${sheets.length + 2}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`]);
  sheetXml.forEach((x, k) => files.push([`xl/worksheets/sheet${k + 1}.xml`, x]));
  files.push(["xl/sharedStrings.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" count="${shared.length}" uniqueCount="${shared.length}">${shared.map((s) => `<si><t xml:space="preserve">${esc(s)}</t></si>`).join("")}</sst>`]);
  files.push(["xl/styles.xml", `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${customFmts.size ? `<numFmts count="${customFmts.size}">${[...customFmts].map(([code, id]) => `<numFmt numFmtId="${id}" formatCode="${esc(code)}"/>`).join("")}</numFmts>` : ""}<fonts count="1"><font/></fonts><fills count="1"><fill/></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0"/></cellStyleXfs><cellXfs count="${xfs.length}">${xfs.map((id) => `<xf numFmtId="${id}" applyNumberFormat="1"/>`).join("")}</cellXfs></styleSheet>`]);
  return zip(files, options.deflate ?? true);
}

// (run directly: the files; imported (scripts/demo-samples.mjs): the writer only)
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const out = process.argv[2] ?? "test/fixtures/io/xlsx";
  mkdirSync(out, { recursive: true });
  // ---- the workbooks ----
  const D = (date, fmt) => ({ date, fmt });
  const books = {
    // every kind of cell under a header
    "types.xlsx": [{ name: "types", rows: [
      ["num", "text", "bool", "date", "datetime", "time", "mixed", "blank", "err", "formula"],
      [1, "a", true, D(46363, 14), D(46363.5234375, 22), D(0.5, "h:mm"), 1, null, { error: "#DIV/0!" }, { formula: "1+1", value: 2 }],
      [2.5, " b ", false, D(1, 14), D(60, 22), D(1.75, "[h]:mm:ss"), "x", null, 3, { formula: "\"a\"&\"b\"", value: "ab" }],
      [-1e10, { inline: "inline" }, null, D(61, "yyyy-mm-dd"), D(0, 22), D(0.000011574, "h:mm:ss"), true, null, { error: "#N/A" }, { formula: "A2", value: 1 }],
      [null, "", true, null, D(2958465.99999, 22), null, D(46363, 14), null, null, null],
      [0, "NA", false, D(46000, "d-mmm-yy"), D(46000.25, "m/d/yy h:mm"), D(0.25, "hh:mm AM/PM"), null, null, 4, { formula: "1/3", value: 1 / 3 }],
    ] }],
    // the 1904 date system
    "date1904.xlsx": [{ name: "d", rows: [["d", "n"], [D(0, 14), 0], [D(44897, 14), 1], [D(1.5, 22), 2]] }],
    // headers: blank, duplicated, numbers, padded, a date
    "names.xlsx": [{ name: "names", rows: [
      ["x", null, "x", " y ", 12, D(46363, 14), "", "x"],
      [1, 2, 3, 4, 5, 6, 7, 8],
      [9, 10, 11, 12, 13, 14, 15, 16],
    ] }],
    // empty leading rows and columns, trailing empties, a gap row, merged cells
    "layout.xlsx": [{ name: "layout", rows: [
      [],
      [null, null],
      [null, "a", "b", null, "d"],
      [null, 1, "u", null, 4],
      [],
      [null, 2, "v", null, null],
      [null, null, null, null, { blankStyled: 14 }],
    ], merged: ["B3:C3"] }],
    // several sheets, sheet names with spaces and non-ASCII
    "sheets.xlsx": [
      { name: "first", rows: [["a"], [1]] },
      { name: "second sheet", rows: [["b", "c"], [2, "x"], [3, "y"]] },
      { name: "日本語", rows: [["名前", "値"], ["一", 1], ["二", 2]] },
      { name: "empty", rows: [] },
    ],
    // the type guess over many rows: a column that turns to text late, numbers stored as text, NA strings
    "guess.xlsx": [{ name: "g", rows: [
      ["late", "numtext", "nas", "logi", "allblank", "numlogi"],
      ...Array.from({ length: 1500 }, (_, i) => [
        i === 1200 ? "late text" : i, String(i), i % 3 === 0 ? "NA" : i % 3 === 1 ? "" : i, i % 2 === 0, null, i === 5 ? 1 : true,
      ]),
    ] }],
    // more of the type guess: booleans and dates, dates and numbers, numbers and booleans; numbers written as text
    "guess2.xlsx": [{ name: "g2", rows: [
      ["booldate", "datenum", "numbool", "numtext", "datebool", "errs", "spaces"],
      [true, D(46363, 14), 1, 1e21, D(1, 14), { error: "#VALUE!" }, "  "],
      [D(46363, 14), 1, false, "t", true, { error: "#REF!" }, " a"],
      [null, null, null, 1e-7, null, null, null],
      [false, D(2, 22), 2, 123456789012345680, D(3, 14), null, "b "],
      [null, null, null, 0.30000000000000004, null, null, null],
      [null, null, null, 1 / 3, null, null, null],
      [null, null, null, -0, null, null, null],
      [null, null, null, 1e15, null, null, null],
      [null, null, null, 100000, null, null, null],
      [null, null, null, 1234567.1, null, null, null],
      [null, null, null, 9007199254740993, null, null, null],
      [null, null, null, -2.5e-300, null, null, null],
      [null, null, null, 0.1, null, null, null],
    ] }],
    // na against numbers, booleans and dates; an empty string cell
    "na.xlsx": [{ name: "na", rows: [
      ["n", "b", "d", "t"],
      [0, true, D(46363, 14), "0"],
      [1.5, false, D(1, 14), "1.5"],
      [-1, true, D(46363, 14), "TRUE"],
      [1e5, false, null, ""],
    ] }],
    // serials around the limits of dates, and texts in typed columns
    "serials.xlsx": [{ name: "s", rows: [
      ["serial", "asdate", "text"],
      ...[-1, -2, -100, -693593, -693594, -1e6, 2958465, 2958466, 1e7, 0.5, 59.999999, 60.5, 61, -0.5].map((x, i) =>
        [x, D(x, 14), ["1", "1.5e3", " 2 ", "0x10", "Inf", "TRUE", "true", "T", "F", "false", "2026-12-07", "1,000", "", "NA"][i]]),
    ] }],
    // stored (not deflated) parts
    "stored.xlsx": [{ name: "s", rows: [["a", "b"], [1, "x"], [2, "y"]] }],
  };
  for (const [name, sheets] of Object.entries(books)) {
    const opts = name === "date1904.xlsx" ? { date1904: true } : name === "stored.xlsx" ? { deflate: false } : {};
    writeFileSync(join(out, name), workbook(sheets, opts));
  }
  console.log(`wrote ${Object.keys(books).length} workbooks to ${out}`);
}
