# io (third reading of 1.49.2)

| id | file:line | what | status | severity | age |
|---|---|---|---|---|---|
| IO1 | spss-por.ts:50 (and 59-61) | `readPor`: "?" missing from the portable character table, all characters after it one place off: ? : # @ ' = " in data, labels, value labels are read as other characters, no warning | confirmed | high | older |
| IO2 | xlsx.ts:654-657 | `readXlsx`: "_x" (blank as wide as x) in a number format not removed: `#,##0.00\ _D_M`, `_P_t_s`, `_m_k` are taken for dates; 1234.5 becomes -2102500800, no warning | confirmed | high | older |
| IO3 | haven.ts:463 (metadata.encoding, spss-sav.ts:1203) | `readSav`: file declaring "UTF-8" (upper case) with strings not UTF-8: documented automatic reading and warning never happen; U+FFFD, no warning. Also `encoding` is "UTF-8"/"CP932", not TextDecoder's name | confirmed | medium | older |
| IO4 | spss-sav.ts:193-195, 1204 | `readSav`: character code 2 or 3 (7/8-bit ASCII, says nothing of the code page) counts as a declaration of windows-1252: Shift_JIS garbled, no warning | confirmed | medium | older |
| IO5 | sas7bdat.ts:403, spss-sav.ts:497, 834 | names compared case-folded while still raw bytes (encoding automatic): Shift_JIS names differing in a second byte A-Z/a-z ("ア", "ヂ") are "duplicate": the file is refused | confirmed | medium | older; the 1.49.2 change does not cure it |
| IO6 | sas7bdat.ts:403, haven.ts:505 | `readSas`: declared UTF-8 with other names: the duplicate-name error comes before the documented fallback | confirmed | low | older |
| IO7 | sas-xpt-v8.ts:259-264 | `readXpt` V8 with LABELV9 section: its five numbers read as 1 byte each; they are 2 bytes: file refused | file refused: confirmed; layout: suspected | medium | older |
| IO8 | xlsx.ts:859 | `readXlsx`, `excelSheets`: a workbook with a chart sheet cannot be read at all | confirmed | medium | older |
| IO9 | readxl.ts:198 | `readXlsx` range `'John''s'!A1:A3`: the doubled apostrophe is not undone: "no sheet named" | confirmed | low | older |
| IO10 | xlsx.ts:757 | `_x000D_` escapes undone for shared and inline strings, not for formula texts (t="str") | confirmed | low | sibling missed in 1.49.2 |
| IO11 | delim.ts:267, 332, 385 | `allowEscapes`: \x2A gives "x2A", \040 gives NUL + "40" (octal and hexadecimal escapes) | confirmed | low | older |
| IO12 | spss-sav.ts:1080, spss-por.ts:278, xpt v5/v8 maxCells, xlsx.ts:896 | more than 10 million cells is an error, with no option of the public functions to raise it; nMax and colSelect do not help | confirmed (sav) / read (others) | medium | older |
| IO13 | xlsx.ts:654-660 | formats of date elements only in brackets ([hh], [mm], [ss]) or weekday only (aaa, aaaa) give the serial number | confirmed output; expectation suspected | low | older |
| IO14 | delim.ts:366 | `size,n\n5",1\n6",2` : two inch marks swallow a row break (2 rows become 1), no warning; the "never closed" repair works only for an odd number | confirmed output; R probably the same | low | older |

## Evidence
Scripts are in this folder; they build the files by hand (por.mjs, sav.mjs, xpt.mjs, dta.mjs, sas.mjs, xl.mjs).
- **IO1** (t1.mjs, t14.mjs). A .por file holds a 256-place translation table; the published places are 146 `_`, 147 `>`, 148 `?`, 149 `` ` ``, 150 `:`, 151 `#`, 152 `@`, 153 `'`, 154 `=`, 155 `"`, 156 `≤`. The string in line 50 has no `?` and is 91 characters, so it ends at 154 though line 58 goes on at 156: place 155 is empty, and line 61 then puts `` ` `` at 149, over the `:`. No byte can be decoded to `?` or `:`. Outputs: label "Male or female?" -> "Male or female`"; "yes: always" -> "yes# always"; "don't know" -> "don=t know"; "a@b.c" -> "a'b.c"; `"` -> U+FFFD. Cure: put `?` between `>` and `` ` ``. (Whether haven has the same fault: unknown.)
- **IO2** (t2.mjs). Cell 1234.5 with `_-* #,##0.00\ _D_M_-;...` (the German comma style before the euro): type "date", value -2102500800. In a number format `_` followed by a character leaves a blank of that character's width (ECMA-376, 18.8.31); it is no date part. `_€_-` and `_)` are right only because the character is no date letter. Same for `*x` (fill). Cure: also remove `/[_*]./g`.
- **IO3** (t7.mjs). Shift_JIS strings, info record 20 = "UTF-8" (as SPSS and haven write it): S = ["\ufffd...", ...], warnings []. With "utf-8", or code page 65001 and no record 20: "東京", "大阪" and the two warnings the documentation promises. `brokenUtf8` compares with "utf-8" exactly.
- **IO4** (t6.mjs). Machine record's code 2, no record 20, Shift_JIS: "東京" -> "“Œ‹ž", warnings []; without the machine record it is read rightly with a warning. The public description of the format (PSPP) says old SPSS always wrote 2 whatever the encoding. The option's text: "else as auto".
- **IO5** (t6, t7, t12). "ア" is 83 41, "ヂ" 83 61: folding A-Z makes them equal. readSas with code 0, or encoding "auto": "empty or duplicate variable names"; with code 138 the file reads. readSav with long names "アあ", "ヂい": "duplicate variable name" (undeclared, or "auto"); declared 932 reads.
- **IO6** (t12). Code 20 (UTF-8), names "あい", "売上" in Shift_JIS: both become the same U+FFFD text, error; the fallback in haven.ts is never reached.
- **IO7** (t9.mjs, "v9 label"). "long-label descriptor has invalid variable index". Reasons for 2 bytes: LABELV8 uses 2 for the same first three fields, labels may have 256 bytes, variables may be more than 255; no such file of SAS at hand.
- **IO8** (t3.mjs). "relationship for worksheet Chart1 is not a worksheet relationship", also with `sheet: "S"`, whose own part is sound.
- **IO9, IO10** (t3.mjs). Excel doubles an apostrophe in a quoted sheet name. `<v>` of a cell is ST_Xstring as `<t>` is: "a_x000D_b" stays for t="str", "a\rb" for the two others.
- **IO11** (t13.mjs). R's help of scan: octal and hexadecimal representations like \040 and \x2A are interpreted.
- **IO12** (t8.mjs). 100000 rows x 101 numeric columns, a 10 MB file: "cell count exceeds limit 10000000", also with nMax 5 and one column.

## Read and tested without a fault
Read completely: all 19 files of lib/src/io and the diff.
- delim: digits, 1e-320, 1e400, 2^31, -0, hexadecimal, signs, decimal comma, thousands marks (text), full-width digits, NA codes, quoting, CRLF/CR/LF, breaks in quotes, ragged/long/blank rows, row names, repeated names, colClasses, nrows, skip, comments, header only, BOM; UTF-8, Shift_JIS (second byte 5C), EUC-JP, UTF-16, windows-1252.
- xlsx: 1900 and 1904 systems, serials 1, 59, 60, 61, leap day 2024, rounding at midnight, 9999-12-31, numbers as stored, rich text and phonetics, rows/cells without r, repeated names, colNames with skipped columns, na, nMax, skip, builtin date ids.
- sav: little/big endian, uncompressed/compressed/zsav (3 blocks, stored and deflated), missing values (discrete, LO, HI, range + value, strings), 600-byte strings, long names, records 21/22, dates before 1900, times, userNa, asFactor.
- por: numbers, all kinds of missing values, dates. xpt V5/V8: 20008 random numbers bit for bit, 3-byte numbers, special missing values, two members, Shift_JIS, long labels, 0 rows.
- dta 114, 115, 117, 118, 119, both byte orders: limits of every type, .a-.z, strL, %td/%tc/%tC (Stata's own leap-second example), labels. sas7bdat 32/64 bit, both byte orders, data and mixed pages, RLE, 4-byte numbers, .A.
- Changes of 1.49.2: date labels and missing values, leading blanks, range + value (por), next member (xpt), row numbers, `_x000D_`, names repaired, "CP932": right in every case tried but IO5 and IO10.

There is no writing function in the library, so "write then read back" was done with my own writers. My sas7bdat writer follows the reader's layout, so it checks consistency, not the layout itself.

## Not reached
RDC compression, deleted and moved rows (sas7bdat); dta 104-113, 120, 121; IBM and VAX numbers in sav; ZIP64, data descriptors; allowEscapes with typed columns; comparison with R itself.

(t14.mjs also prints "~->|": place 143 is the broken bar in the published table; my writer put "~" there. No fault.)
