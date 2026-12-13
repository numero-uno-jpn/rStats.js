# Review 1.44.3: delimited text (readTable, readCsv, readCsv2, readDelim, readDelim2, makeNames)

Branch dev/review-1.44.3, built `dist/io.js`. Scripts in `~/.claude/jobs/e76da9c2/tmp/review3/` (t1–t11.mjs, r1–r10.R,
enc.mjs = a CP932/EUC/GBK/Big5/EUC-KR encoder built by reversing TextDecoder). R: rstats-oracle-amd64:4.6.2, C.UTF-8,
files written with writeBin where line endings matter. No repository file changed but this one.

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| C1 | src/io/delim.ts:278-297 | CRLF and CR inside a quoted field are kept as "\r\n" / "\r"; R gives "\n" | confirmed | high |
| C2 | src/io/delim.ts:254 | blanks after a closing quote are dropped (`"x" ,1` -> "x"); R keeps "x " (strip.white = FALSE); the comment and io136-log say R drops them | confirmed | high |
| C3 | src/io/delim.ts:418-421 (used at 457) | a leading blank (" 1", "\t1" in TSV) makes an integer column numeric; R: integer (only a trailing blank makes it numeric) | confirmed | high |
| C4 | src/io/delim.ts:366-367 | makeNames does not prepend X when the name starts with an invalid character: "#", "+", "(円)", "　氏名" (U+3000), "😀a" give ".", ".", ".円.", ".氏名", ".a"; R gives "X.", "X.", "X.円.", "X.氏名", "X.a" | confirmed | high |
| C5 | src/io/encoding.ts:21 | encoding "UTF-16" is read as UTF-16LE whatever the BOM: a big-endian file with FE FF comes back as garbage with no warning; R's fileEncoding = "UTF-16" reads it | confirmed | high |
| C6 | src/io/delim.ts:171-183 | UTF-16 LE/BE with a BOM (Excel's "Unicode text") under encoding "auto": garbage (the BOM becomes the name "ÿþ", NULs in values) with only the generic windows-1252 warning; the BOM alone identifies the encoding | confirmed | medium |
| C7 | src/io/delim.ts:182, encoding.ts:134 | bytes valid in both Shift_JIS and EUC-JP and read as EUC-JP warn "it is neither valid UTF-8 nor valid Shift_JIS", which is false | confirmed | medium |
| C8 | src/io/encoding.ts:124-140 | ISO-2022-JP bytes (all 7-bit) are taken as UTF-8: escape sequences kept in the values, no warning | confirmed | medium |
| C9 | src/io/delim.ts:701 | strict error "line N did not have k elements" counts the header (and blank lines): R says line 2 where this says line 3 | confirmed | medium |
| C10 | src/io/delim.ts:254-256 | `/[ \t]+$/` on a quoted field (always) or an unquoted one (stripWhite) is quadratic in a run of blanks: 20 000 blanks 0.6 s, 80 000 blanks 9.6 s (10^6 would take ~25 min) | confirmed | low |
| C11 | src/io/encoding.ts:138 | a short UTF-8 file with one broken byte is read whole as windows-1252 (Japanese garbled) when it has fewer than 4 other non-ASCII characters; the TSDoc says "a few broken bytes are read as U+FFFD" (there is a warning) | confirmed | low |
| C12 | src/io/delim.ts:398 | parseDouble's `trim()` also removes U+3000 and other Unicode blanks: "　1　" makes the column numeric (R: character); not in the TSDoc (and the column is numeric, not integer, as C3) | confirmed | low |
| C13 | src/io/delim.ts:457 | "-0" in an integer column is -0 (R: 0L) | confirmed | low |

Checked and agreeing with R (not findings): true/True stay character; " NA" and " TRUE" stay character; na.strings
"-" leaves "NA" text; Inf/inf/Infinity/nan; numerals no.loss/warn.loss; readCsv2 "1.5" character, "1.234,5"
character; quotes in mid-field (`x"y,z"w` -> "xy,zw"); `1, "a,b"` -> " a,b"; doubled quotes; whitespace-only line
in CSV -> NA row; colClasses on quoted numbers (R errors, here NA with the documented warning); 1e5; leading zeros;
0x1A numeric; header only; blank.lines.skip = FALSE; skip + nrows; row.names; trailing separator; comments;
make.names on duplicates (a.1, a, a -> a.1, a, a.2), reserved words, "...", "..1", NFD "が" -> "か.". Factor
level order by code point is the documented difference. 10^5 rows 0.3 s, a 10 MB string 0.8 s, a 10^6-character
field 0.03 s, 10^6 doubled quotes 0.01 s. Inputs are not changed; no state between calls.

## Details of the confirmed findings

**C1** (t2.mjs; R r2.R with a file)
```
readCsv('a,b\r\n1,"x\r\ny"\r\n2,z\r\n').data.b   -> [ 'x\r\ny', 'z' ]
readCsv('a,b\r1,"x\ry"\r2,z\r').data.b           -> [ 'x\ry', 'z' ]
R read.csv(file): $ b: chr "x\ny" "z"   (both files)
```

**C2** (t3.mjs, r3.R)
```
readCsv('a,b\n"x" ,1\n"y" \n"z"  ,2\n').data.a   -> [ 'x', 'y', 'z' ]
readCsv('a\n"x" \n"y"\t\n').data.a                -> [ 'x', 'y' ]
R: $ a: chr "x " "y " "z  "        R: $ a: chr "x " "y\t"
```

**C3** (t1.mjs, t2.mjs, t6.mjs; r1.R, r2.R, r6.R)
```
readCsv('a,b\n 1, TRUE\n 2,FALSE\n')      a: numeric [1, 2]     R: int 1 2
readDelim('a\tb\n 1\t x\n')                a: numeric [1]        R: int 1
readCsv('a,b,c,d\n1 ,+5,-0, T\n2,6,1,F\n') a: numeric (R: num, agrees: trailing blank)
readCsv('a,b\n"1",x\n" 2",y\n')           a: numeric [1, 2]     R: int 1 2
```

**C4** (t10.mjs, r10.R; names as a header of readCsv, R's make.names)
```
input : "#"  "+"  "."  ".."  "a#"  "😀a"  "é"  "①"   "１２"   "x²"  ".１"   "_"   "　a"   "..."  "..1"
lib   : "."  "..2" "..3" ".." "a." ".a"  "é"  "X①"  "X１２" "x²"  "X.１" "X_"  ".a.1" "..." "..1"
R     : "X." "X." "."  ".."  "a."  "X.a"  "é"  "X."  "１２"  "x."  ".１"  "X_"  "X.a"  "..." "..1"
```
The X rule (an invalid first character) is locale-independent; ①, １２, ², .１ depend on the locale's character
classes (glibc C.UTF-8 here) and may be left as a known difference.

**C5** (t9.mjs, r9.R)
```
readDelim(<FE FF + UTF-16BE "名前\tx\n山田\t1\n">, { encoding: "UTF-16" })
  -> columns: [ '.ൔ䵒.砀.煜ふ...' (logical) ], encoding 'utf-16le', warnings: [ 'incomplete final line found by readTableHeader' ]
R read.delim(fileEncoding = "UTF-16"), BE and LE file: $ 名前: chr "山田"  $ x: int 1
```

**C6** (t9.mjs)
```
readDelim(<FF FE + UTF-16LE "名前\tx\n山田\t1\n">)
  -> { 'ÿþ': [ '\x00x\x00', '\x001\x00', '' ] }, encoding 'windows-1252',
     warnings: [ 'the text is not UTF-8, Shift_JIS or EUC-JP (...); it was read as windows-1252', 'incomplete final line ...' ]
(same for FE FF / big-endian; with encoding "UTF-16LE" it reads correctly)
```

**C7** (t11.mjs)
```
readCsv(new Uint8Array([0x61,0x0a,0xa4,0xa2,0x0a]))
  -> euc-jp [ 'あ' ], warning 'the text was read as EUC-JP (it is neither valid UTF-8 nor valid Shift_JIS)'
TextDecoder("shift_jis", { fatal: true }).decode([0xa4,0xa2]) -> '､｢' (valid Shift_JIS)
```

**C8** (t9.mjs)
```
readCsv(bytes of 'a,b\n\x1b$B;3ED\x1b(B,1\n')     (ISO-2022-JP "山田")
  -> { a: [ '\x1B$B;3ED\x1B(B' ], b: [ 1 ] }, encoding 'utf-8', warnings: []
```

**C9** (t3.mjs, r3.R)
```
readCsv('a,b,c\n1,2,3\n4,5\n', { fill: false, strict: true })   -> ERR line 3 did not have 3 elements
readCsv('a,b,c\n\n1,2,3\n4,5\n', { fill: false, strict: true }) -> ERR line 3 did not have 3 elements
R read.csv(file, fill = FALSE), both: ERR line 2 did not have 3 elements
```

**C10** (t7.mjs)
```
n blanks   quoted `"<n blanks>x"`   stripWhite `x<n blanks>y`   no blanks
20000      599 ms                   599 ms                      0.9 ms
40000      2393 ms                  2386 ms                     1.6 ms
80000      9583 ms                  9563 ms                     3.0 ms
```

**C11** (t11.mjs)
```
readCsv(<UTF-8 "a\nあい\n1" + 0xFF + "\n">)
  -> windows-1252 [ 'ã\x81‚ã\x81„', '1ÿ' ], warning 'the text is not UTF-8, Shift_JIS or EUC-JP (too many bytes invalid in each) ...'
```

**C12** (t8.mjs, r9.R)
```
readCsv("a,b,c,d\n１２３,－５,３．１４,　1　\n4,5,6,2\n")
  -> a, b, c character (full-width digits/signs kept as text); d numeric [1, 2]
R read.csv(text = "a,b\n　1　,x\n2,y\n"): $ a: chr "　1　" "2"
```

**C13** (t6.mjs, t11.mjs, r6.R)
```
readCsv("a\n-0\n1\n").data.a[0]  -> -0 (Object.is(-0) true), type integer      R: int 0 1
```

## Japanese and other-language files

All cases on bytes (Uint8Array); where it applies also on a JS string (t8.mjs, t9.mjs).

| case | result | verdict |
|---|---|---|
| CP932 NEC specials ①㈱㌔Ⅰ, IBM extensions 髙﨑 | read correctly, encoding shift_jis, warning "read as Shift_JIS" | OK |
| 0x5C as second byte (表 ソ 能 予, inside and outside quotes; with allowEscapes, auto and CP932) | read correctly (tokenizing runs on the decoded text) | OK |
| byte 0x5C alone; 0x8160, 0x817C, 0x815F | "\\", "～" (FF5E), "－" (FF0D), "＼"; R with fileEncoding CP932 gives the same | OK (¥ is read as backslash, as R) |
| Shift_JIS with 2000 ASCII lines before the first Japanese | shift_jis (whole text examined) | OK |
| short ambiguous SJIS ("ﾃｽ" = C3 BD) | read as UTF-8 "ý" with the documented warning suggesting CP932 | OK (documented) |
| half-width katakana with ﾞ ﾟ, SJIS and UTF-8 | kept as written (no NFKC) | OK |
| full-width digits/signs (１２３, －５, ３．１４) | character, as R; not mentioned in the TSDoc | note |
| U+3000 around a number | trimmed, column numeric (C12) | finding |
| full-width comma "，" | data, not a separator | OK |
| 😀, 𠮷, ZWJ family, 葛 + VS17, string and bytes | kept intact | OK |
| 😀 as a column name | "." (R "X.", C4) | finding |
| NFC "が" against NFD "が" | names "が" and "か." (as R); two factor levels that look the same (no normalisation, as R; not in the TSDoc) | note |
| UTF-8 BOM bytes (Excel "CSV UTF-8"), BOM in a JS string | dropped, names correct | OK |
| UTF-16 LE/BE with BOM, auto | garbage with a generic warning (C6) | finding |
| UTF-16 given as "UTF-16" on a BE file | garbage, no warning (C5) | finding |
| EUC-JP (long, short) | read correctly with a warning; the short one's warning is wrong (C7) | finding (warning) |
| ISO-2022-JP | escape sequences kept, no warning (C8) | finding |
| windows-1252 (é ü ß €; one or two accented letters) | read correctly as windows-1252, with the warning; `encoding: "latin1"` reads it without a warning | OK |
| readCsv2 "1.234,5", "1 234,5" | character (as R) | OK |
| GBK | read as EUC-JP: mojibake ("兆各", "臼奨") with the warning "read as EUC-JP" | low: the warning names the wrong encoding and does not say it may not be Japanese |
| Big5 | read as Shift_JIS: half-width kana mojibake ("ｦWｺﾙ") with the warning "read as Shift_JIS" | low: same |
| EUC-KR | read as EUC-JP: mojibake ("戚硯") with the warning | low: same |
| GBK with `encoding: "GBK"` | read correctly | OK |

Confirmed findings: 13 (C1–C13).
