# Review of lib/src/io/ (scripts in this folder; node v24.19.0)

| id | file:line | summary | status | severity |
|----|-----------|---------|--------|----------|
| IO1 | sas-xpt-v5.ts:252, sas-xpt-v8.ts:298 | readXpt on a transport file with 2+ members returns the later members' headers and data as extra rows of the first | confirmed | high |
| IO2 | spss-sav.ts:850,595,973,556; spss-por.ts:74,241 | string user-missing values and value labels lose leading blanks (data keep them): wrong cells become null, labels do not match | confirmed | high |
| IO3 | xlsx.ts:906 | rows without the r attribute are numbered 1,3,5,…: blank rows inserted between the data rows | confirmed | medium |
| IO4 | xlsx.ts:471 (textRuns) | OOXML `_xHHHH_` escapes (Excel writes CR as `_x000D_`) returned literally | confirmed | medium |
| IO5 | readxl.ts:280,365 | duplicate names in `colNames` array: one column silently lost | confirmed | medium |
| IO6 | spss-sav.ts:1060-1066 | a file declaring encoding "CP932" cannot be read (TypeError) | confirmed | medium |
| IO7 | spss-sav.ts:421-422 | a multiple-response set with a non-ASCII (Japanese) variable name makes the whole file unreadable | confirmed | medium |
| IO8 | sas7bdat.ts:402 | with auto encoding, two different Japanese names are reported "duplicate" | confirmed | medium |
| IO9 | spss-sav.ts:334-335 | variable-set names must start with "$", else the whole file is rejected; SPSS set names (PSPP format notes, from memory) do not | suspected | medium |
| IO10 | haven.ts spssColumns / dtaColumns | on date columns, valueLabels values and userMissing values/range stay in SPSS seconds / Stata days while data are days since 1970: asFactor/userMissing cannot match | suspected (code read only) | low |
| IO11 | readxl.ts:277 | colNames with one name per non-skipped column (colTypes "skip") throws; readxl's help, as I recall, allows it | suspected | low |

## Confirmed

### IO1 (high)
Call: `b = fixtures/io/haven/basic-v5.xpt; readXpt(Buffer.concat([b, b.subarray(240)]), {encoding:"windows-1252"})` (a second member appended; script p2.mjs, p7.mjs).
Output: nrow 42 (one member: 6), `int: [1,-2,0,123456789,null,7, 3.69e-40, 1269.14, 1.02e-20, …]`, warnings `[]`. Same for basic-v8 although its OBSV8 header declares 6 observations. Without `encoding` only an unrelated "not UTF-8" warning. (sasfmt-v5 doubled: AMBIGUOUS_ROW_COUNT error instead.)
Expected: 6 rows: the doc comment says "the first member's data" (as haven).
Cause: `const data = input.subarray(dataStart)` runs to the end of the file; no search for the next `HEADER RECORD*******MEMBER` record. In v8 the declared count is only used as a lower bound when ambiguousRows is "fewest" (which readXpt passes).

### IO2 (high)
Call: lead.sav (mk.py): string width 2, data " 1"," 9","9"; declared missing " 9"; labels " 1"="one"," 2"="two". `readSav(f)`.
Output: `data.CODE = [" 1"," 9",null]`, userMissing `["9"]`, labels values "1","2"; asFactor levels `[" 1"," 9","one","two"]`.
Expected: `[" 1", null, "9"]`, userMissing [" 9"], labels " 1"/" 2" so asFactor levels ["one","two","9"]. The declared value is the bytes " 9"; "9" was never declared missing.
readPor gives the same for lead.por (mkpor.py): `[" 1"," 9",null]`.
Cause: `trimField` (and POR's `trim`) strips leading blanks from missing values and label keys, while `trimEndField` keeps them in data.

### IO3 (medium)
Call: nor.xlsx (mkx.py): three `<row>` elements without r (header x,y; 1,2; 3,4). `readXlsx(f)`.
Output: nrow 4, `x: [null,1,null,3]`. Expected nrow 2, `x: [1,3]`: r is optional; a row without it follows the previous one.
Cause: `maxRow + 2` with maxRow being the last 1-based row number (right only for the first row, maxRow = -1); should be previous + 1.

### IO4 (medium)
Call: shared string `<t>line1_x000D_\nline2</t>`; `readXlsx`. Output `"line1_x000D_\nline2"`. Expected `"line1\r\nline2"` (ECMA-376 ST_Xstring escape). No entry in differences-from-r.md.
Cause: textRuns / decodeXml decode only XML entities.

### IO5 (medium)
Call: sheet with one row 1,2; `readXlsx(f, {colNames:["a","a"]})`. Output `data {"a":[2]}`, columns lists "a" twice, no warning. Expected repaired names (a...1, a...2) or an error: column 1 is gone.
Cause: `names = [...colNames]` skips repairNames; `data[names[j]]` overwritten.

### IO6 (medium)
Call: cp932.sav (mk.py): record 7/20 "CP932", value "あ". `readSav(f)`.
Output: `TypeError SPSS SAV: unsupported character encoding CP932.` Expected `["あ"]` (the library itself accepts "CP932" as options.encoding; it is iconv's usual name).
Cause: the declared name goes straight to `new TextDecoder`, not through encodingLabel's aliases. By reading only, the same holds for code pages 437/850 mapped to "ibm437"/"ibm850" that TextDecoder lacks. Also a corrupted name gives a plain TypeError rather than a BinaryFormat error.

### IO7 (medium)
Call: mr.sav: variable 問1, info record 7/7 `$m=C 1 m 問1\n`, encoding UTF-8. `readSav(f)`.
Output: `BinaryFormatSyntaxError: invalid multiple-response set variable name.` Expected the data (readSav does not even return these sets).
Cause: members must match `/^[a-z@][a-z0-9#$_\.]*$/` (ASCII only).

### IO8 (medium)
Call: basic.sas7bdat with column names "int","dbl" patched to "お","ず" (UTF-8, same length; p3.mjs). `readSas(c,{encoding:"auto"})`.
Output: `SAS7BDAT: empty or duplicate variable names.`; with `encoding:"UTF-8"` it reads `お, ず, …`. Expected the same columns. Also applies by default to files that declare no encoding (and Shift_JIS pairs such as だ/も, by the same arithmetic, not run).
Cause: the auto pass reads names as windows-1252, then compares `toLowerCase()`: UTF-8 bytes 8A/9A become Š/š and fold together.

## Coverage
Read in full: delim, encoding, haven, spss-sav (from line 1), spss-por (from line 40), readxl (from line 30), xlsx (from line 60), stata-dta (from line 60), sas7bdat (from line 40), sas-compression (both decoders), spss-compression, sas-xpt-v5 and v8 (from line 70), ibm-hex-float, inflate, binary, civil-date, types, errors. The skipped head lines are imports and type declarations.
Ran: readTable family, readSav, readPor, readXpt, readSas, readXlsx, asFactor, readDta (fuzz only); inflateRaw/Zlib against node zlib (13,146 cases, 0 wrong); random truncation/corruption of all fixtures (156,156 reads: no hang over 1 s, no crash or odd error other than IO6's TypeError).
No fault found in: inflate, civil-date, ibm-hex-float, sas-compression (read only), stata-dta (read only plus fuzz), delim/encoding (the cases tried).
Not covered: comparison of values with R/haven/readxl; SAS compressed and 32/64-bit big-endian layouts beyond reading; SAS RLE/RDC against SAS-made streams; VAX/IBM SAV; strL and format 119/121 behaviour by running; excelSheets.

Confirmed findings: high 2, medium 6, low 0.
