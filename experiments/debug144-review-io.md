# debug 1.44.x: review of the binary-file readers (/io)

Branch dev/debug-1.44.x, dist built from it (2026-12-12). Scripts: `~/.claude/jobs/e76da9c2/tmp/review-io/` (each run in a child process with a time limit and `--max-old-space-size=2048`). No R, no R/package/GPL source read.

What was run with nothing found: truncation at every offset and byte flips (0xff/0x00/0x7f/0x80 at every offset; every 3rd for sas7bdat) on basic/zsav/long/labels/one .sav, 5 .sas7bdat, 3 .por, 4 .xpt, 10 .dta (104 to 120), 3 .xlsx. All errors were the library's own (except I1), no hang or slow case. Inflate differential fuzz against zlib (24 000 cut/flipped streams): no wrong output, no engine error (it accepts 104 incomplete literal/length codes that zlib refuses, but the CRC-32/Adler-32 check catches the result). Inputs are not changed, there is no state between calls, and ArrayBuffer / offset views give the same result (115 fixtures).

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| I1 | src/io/spss-sav.ts:718 | A .sav cut right after the 176-byte header (no dictionary record) throws `TypeError: Binary format error record must be a positive safe integer.` (`record: dictionaryRecord` is 0) instead of MISSING_DICTIONARY_TERMINATOR | confirmed | medium |
| I2 | src/io/sas-xpt-v8.ts:276-281 | XPORT V8 ignores the observation count of the OBSV8 header and infers rows from the data length: a file cut at any 80-byte record boundary gives fewer rows (as few as 0), no error, no warning. The declared count is also not used to settle an "ambiguous" count | confirmed | high |
| I3 | src/io/stata-dta.ts:485, 522 | When a row takes 0 bytes (no variables; or only alias variables, 120/121), `c.need(0)` passes and the row loop runs `nobs` times: a 116-byte format-114 file with nobs 2^32-1 takes 13.7 s and returns nrow 4294967295; format 118 (u64 nobs 2^53-1) never returns | confirmed (alias case suspected) | high |
| I4 | src/io/xlsx.ts:442-446 (textRuns) | Phonetic runs (`<rPh>`, written by Japanese Excel) are joined into the shared string: 山田 + reading ヤマダ is read as "山田ヤマダ" | confirmed | high |
| I5 | src/io/xlsx.ts:444 (also tagContent :437) | A self-closing `<t/>` (empty run) is taken as an opening tag; the lazy match runs to the next `</t>` and returns markup as the value: `</r><r><rPr><b/></rPr><t>abc` | confirmed | high |
| I6 | src/io/xlsx.ts:852, 863, 569 | Row/cell/shared-string regexes are quadratic when closing tags are missing, and the unmatched rows are silently dropped: 32 000 unclosed `<row>` (1.4 MB XML) 13 s, 64 000 (2.8 MB) 52 s, result nrow 0 with no error; unclosed `<c>` 32 000: 6.4 s, nrow 0 | confirmed | high |
| I7 | src/io/readxl.ts:348 (no cap; xlsx.ts maxCells counts only parsed cells in the raw mode) | readXlsx builds the dense rectangle of the used range with no cell limit: a 2.4 KB .xlsx with cells XFD1 and A20000 (or A1048576) runs out of a 2 GB heap (process killed; a browser tab would crash). XFD1 + A600: 10 M cells, 156 MB | confirmed | high |
| I8 | src/io/spss-sav.ts:969, src/io/spss-por.ts:380 | Value labels are merged with `findIndex` per label: quadratic in the number of labels, times the number of variables the set is attached to. .sav: 20 000 labels 0.64 s, 80 000 (1.3 MB) 4.5 s; .por: 80 000 (0.6 MB) 7.3 s; the limit 1 000 000 labels allows ~10 min | confirmed | high |
| I9 | src/io/haven.ts:273 (isoDate), src/io/readxl.ts:148 (isoSeconds) | With `dates: "iso"`, a date beyond the JS Date range (about +-1e8 days) becomes the string "0NaN-NaN-NaN" / "0NaN-NaN-NaNTNaN:NaN:NaNZ". Seen in the fixture dta/haven/dates-v13.dta (v1 row 5 = 1579598142467) and an .xlsx date cell of 1e9 | confirmed | high |
| I10 | src/io/xlsx.ts:595 (dateFormatFor) | Built-in number formats 27-36 and 50-58 (the East Asian date formats of ECMA-376, used by Japanese/Chinese Excel) are not dates: a cell with `numFmtId="31"` or `"57"` and no `<numFmt>` is read as the number 46363. How often Excel writes them without a definition: suspected | confirmed (behaviour) | high |
| I11 | src/io/sas7bdat.ts:113 | An unknown character-set code in the header (byte 70) throws a plain TypeError, not a BinaryFormat error (`isBinaryFormatError` misses it) | confirmed | low |
| I12 | src/io/stata-dta.ts (no check of `</stata_dta>`) | Formats 117+: a file cut inside the closing `</stata_dta>` (last 12 bytes) is read without error | confirmed | low |
| I13 | src/io/spss-compression.ts:258, src/io/inflate.ts:113 | Output buffers are allocated from declared sizes before any data is decoded (ZSAV: up to 512 MiB from the trailer; inflate: the declared entry size, up to 128 MiB). Node allocates lazily and the read then fails with the library's error; on a memory-limited browser the allocation itself may throw a RangeError | suspected | low |

## Scripts and output

### I1
```js
const b = readFileSync("haven/labels.sav");   // also basic.sav, long.sav, empty0.sav, basic.zsav
readSav(b.slice(0, 176));
```
```
TypeError Binary format error record must be a positive safe integer.  at fn (dist/io.js:2:3222) | at new P | at W
```

### I2
```js
for (const f of ["haven/many-v8.xpt", "haven/basic-v8.xpt", "haven/long32-v8.xpt"]) {
  const b = read(f); const ok = [];
  for (let n = 80; n < b.length; n += 80) { try { ok.push(`${n}:${readXpt(b.slice(0, n)).nrow}`); } catch {} }
  console.log(f, b.length, "full", readXpt(b).nrow, "silently OK truncations:", ok.length, ok.slice(0, 4).join(" "));
}
// OBSV8 header record of basic-v8.xpt: "HEADER RECORD*******OBSV8   HEADER RECORD!!!!!!!              6              0  "
```
```
haven/many-v8.xpt 87440 full 2000 silently OK truncations: 25 1440:0 4880:80 8320:160 11760:240
haven/basic-v8.xpt 1920 full 6 silently OK truncations: 1 1600:0
haven/long32-v8.xpt 3120 full 3 silently OK truncations: 1 1200:0
```

### I3
```js
// format 114, nvar 0: header (109 bytes) + empty sort list + expansion terminator
const b = new Uint8Array(116); b[0] = 114; b[1] = 2; b[2] = 1; new DataView(b.buffer).setUint32(6, nobs, true);
readDta(b);
// format 118: synth/novars-118.dta with the u64 after "<N>" set to 2^53-1
```
```
nobs 100000000:  OK nrow 100000000 ncol 0 ms 205
nobs 4294967295: OK nrow 4294967295 ncol 0 ms 13733
118, nobs 9007199254740991: TIMEOUT after 60s
```

### I4, I5
```js
e.set("xl/sharedStrings.xml", '<sst ...><si><t>name</t></si><si><t>山田</t><rPh sb="0" eb="2"><t>ヤマダ</t></rPh><phoneticPr fontId="1"/></si></sst>');
readXlsx(zip(e)).data
e.set("xl/sharedStrings.xml", '<sst ...><si><t>name</t></si><si><r><t/></r><r><rPr><b/></rPr><t>abc</t></r></si></sst>');
// and an inline string <is><r><t xml:space="preserve"/></r><r><t>xyz</t></r></is>
```
```
{"name":["山田ヤマダ"]}
{"name":["</r><r><rPr><b/></rPr><t>abc"],"B":["</r><r><t>xyz"]}
```

### I6
```js
let s = head; for (let i = 1; i <= n; i++) s += `<row r="${i}"><c r="A${i}"><v>${i}</v></c>`;   // no </row>
e.set("xl/worksheets/sheet1.xml", s + "</sheetData></worksheet>"); readXlsx(zip(e));
```
```
n  2000: xml bytes   80847  ms    60
n  8000: xml bytes  332847  ms   828
n 32000: xml bytes 1406850  ms 13056
n 64000: xml bytes 2846850  ms 52260  nrow 0 {}
unclosed <c>, 32000: xml bytes 693079 ms 6359 nrow 0 {}
unclosed <si>, 32000: 5836 ms, then INVALID_SHARED_STRING_INDEX
```

### I7
```js
e.set("xl/worksheets/sheet1.xml", head + `<row r="1"><c r="XFD1"><v>1</v></c></row><row r="${rows}"><c r="A${rows}"><v>1</v></c></row></sheetData></worksheet>`);
readXlsx(zip(e));   // file 2420 bytes
```
```
rows 600:     OK nrow 599 ncol 16384 file bytes 2420 ms 404 rss MB 156
rows 20000:   FATAL ERROR: Ineffective mark-compacts near heap limit Allocation failed - JavaScript heap out of memory
rows 1048576: FATAL ERROR: ... JavaScript heap out of memory
```

### I8
```js
// .sav: basic.sav with a type-3 record of N labels (value i, label "A") + type-4 record for variable 1, inserted before 999
// .por: a dictionary built with basic.por's character table: 1 numeric variable X, a "D" record with N labels
```
```
sav N 20000: OK nrow 6 file bytes  320939 ms  641
sav N 80000: OK nrow 6 file bytes 1280939 ms 4469
por N 20000: OK file bytes 139600 ms  633
por N 80000: OK file bytes 612640 ms 7322
```

### I9
```js
const b = read("dta/haven/dates-v13.dta");
console.log("number:", readDta(b).data.v1[4], " iso:", readDta(b, { dates: "iso" }).data.v1[4]);
// .xlsx: date-formatted cells 1, -1, 0, 60, 2958465.99999999, 1e9, 1e12 with { dates: "iso" }
```
```
number: 1579598142467  iso: 0NaN-NaN-NaN
{"d":["1900-01-01T00:00:00Z","1899-12-30T00:00:00Z","1899-12-31T00:00:00Z",null,"9999-12-31T23:59:59.999Z","0NaN-NaN-NaNTNaN:NaN:NaNZ","0NaN-NaN-NaNTNaN:NaN:NaNZ"]}
```

### I10
```js
// cellXfs: 0 -> numFmtId 0, 1 -> 14, 2 -> 31, 3 -> 57 (no <numFmt> for 31 or 57); the value 46363 with s=1, 2, 3
```
```
{"id14":[1796601600],"id31":[46363],"id57":[46363]} [{"name":"id14","type":"date"},{"name":"id31","type":"numeric"},{"name":"id57","type":"numeric"}]
```

### I11
```js
const c = read("haven/basic.sas7bdat").slice(); c[70] = 1; readSas(c);
```
```
TypeError | SAS7BDAT: unsupported SAS character-set code 1; provide options.encoding.
```

### I12
```
truncation fuzz: dates-v13.dta (4742 bytes) OK at 4730..4741; japanese-v14.dta OK at 2714..2725; strls-118-lsf, strls-117-lsf, alias-120 likewise (the last 12 bytes)
```

Confirmed findings: 12
