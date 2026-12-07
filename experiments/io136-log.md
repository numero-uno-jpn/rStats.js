# 1.36.0 (reading data files, Issue #586): the log of the experiments

The readers of `src/io/` came from rDataIO.js (`oracle/io/README.md`). This log records, in order, what was tried
against haven 2.5.5 and readxl 1.6.0 (the oracle image `rstats-oracle-amd64:4.6.2`, R 4.6.2) and what it showed, the
misses included. The R scripts call only the packages' public functions on files they write themselves (black box;
`scripts/r-experiment-check.mjs` allows haven, readxl and hms from 2026-12-07).

## 1. haven: from a numeric column's format to a class (probe 1, 2026-12-07)

`io136-probe1.R` / `.txt`: a double with a `format.spss` (or `format.sas`) attribute written with `write_sav`
(`write_xpt`) and read back.

- SPSS: DATE, ADATE, EDATE, JDATE and SDATE give `Date`, as `(x - 12219379200) / 86400` (seconds from 1582-10-14 to
  days from 1970-01-01) **without rounding**: 1.39e10 s gives 19451.6296..., 86399.5 s gives -141427.0000057870.
  DATETIME gives POSIXct `x - 12219379200` (seconds). TIME and DTIME give hms (the seconds unchanged). QYR, MOYR, WKYR,
  YMDHMS, WKDAY, MONTH, F, DOLLAR, PCT, COMMA, E and N stay numeric (YMDHMS is a date-time format in SPSS: haven
  leaves it as a number).
- SAS (transport V8): DATE, DATE9, MMDDYY10, DDMMYY10, YYMMDD10, E8601DA, B8601DA, WEEKDATE and **DATEAMPM** give
  `Date` as `x - 3653` (days from 1960-01-01 to days from 1970-01-01, unrounded); DATETIME20 and E8601DT give POSIXct
  `x - 315619200`; TIME8 and HHMM give hms. MONYY7, YEAR4, WORDDATE, JULIAN7, TOD, BEST12, COMMA10 and DOLLAR10 stay
  numeric. DATEAMPM is a date-time format in SAS (seconds); haven reads it as days: a candidate for the database of
  differences (rStats.js would read it as a date-time).
- `write_xpt(version = 5)` failed with "`name` must be 8 characters or fewer": the member name comes from the file
  name (`tempfile()`'s is longer). The later probes pass `name =`.
- R's Date, POSIXct (UTC) and hms written with `write_sav`, `write_xpt(version = 8)` and `write_sas` come back as the
  same classes and numbers; the formats written are DATE11 / DATETIME20 / TIME8 for SPSS and DATE / DATETIME / TIME
  for SAS.

Open: the whole list of SAS formats that haven reads as dates (with and without widths, lower case, the variants
such as MMDDYYS), DATEAMPM's class in a .sas7bdat, SPSS MTIME, and fractional days in SPSS dates.

## 2. haven: SAS formats, labels, user-missing values, as_factor, options (probes 2-6, 2026-12-07)

- Probe 2 (`io136-probe2`): of SAS's documented date, time and date-time formats, haven reads as Date only DATE,
  DDMMYY/MMDDYY/YYMMDD with their separator letters (B, C, D, N, P, S), E8601DA, B8601DA, IS8601DA, WEEKDATE and
  DATEAMPM; as POSIXct DATETIME, E8601DT, B8601DT, IS8601DT; as hms TIME, TIMEAMPM, HHMM, E8601TM, B8601TM, IS8601TM.
  The width and decimals do not matter; **a lower-case name is not recognised** (written by haven itself, read back
  as a number). The rest (DAY, MONYY, YEAR, WORDDATE, JULIAN, TOD, HOUR, DTDATE, E8601DZ, ...) stay numbers.
  Same in .xpt (V8) and .sas7bdat. SPSS MTIME stays a number; DATE keeps fractions of a day.
- Probe 3 (`io136-probe3`): user_na = FALSE makes user-missing values NA and keeps the labels (also of the missing
  values); user_na = TRUE keeps the values, with `na_values` / `na_range` (a range to Inf kept as Inf). as_factor:
  "default" levels are all values present and all labelled values, sorted by value, each its label when it has one,
  duplicated labels one level; "labels" the labels in the file's order (unlabelled values NA); "both" "[v] label".
  col_select keeps the file's order (c("c", "a") gives a, c); skip < 0 is 0, skip beyond the end gives 0 rows,
  n_max < 0, Inf and NA read all, n_max 2.5 reads 2, skip 1.5 is an error, an unknown column an error. Strings lose
  trailing blanks, keep leading ones; NA strings are written as "". **An .xpt whose last row is all blank strings
  comes back one row short** (haven reads the blank row as padding); tagged NA cannot be written to SAS files.
- Probes 4-5 (`io136-probe4`, `-5`): the SPSS format codes of the files haven writes (1 A, 2 AHEX, 3 COMMA, 4 DOLLAR,
  5 F, 6 IB, 7 PIBHEX, 8 P, 9 PIB, 10 PK, 11 RB, 12 RBHEX, 15 Z, 16 N, 17 E, 20 DATE, 21 TIME, 22 DATETIME, 23 ADATE,
  24 JDATE, 25 DTIME, 26 WKDAY, 27 MONTH, 28 MOYR, 29 QYR, 30 WKYR, 31 PCT, 32 DOT, 33-37 CCA-CCE, 38 EDATE,
  39 SDATE, 40 MTIME, 41 YMDHMS). haven writes F with its decimals always ("F8.0"), the others only when not 0.
- Probe 6 (`io136-probe6`): as_factor(levels = "values") gives the labelled values (in the labels' order) when
  every element of the data, a missing one included, has a label (so also for no data), else the values present,
  sorted. An all-NA column gives no levels. rStats.js follows this.

## 3. The comparison with haven (oracle/io-haven.R, test/io/haven.test.ts, 2026-12-07)

38 files written by haven (12 data sets: SAV byte-compressed, uncompressed and ZSAV, XPT V5 and V8, SAS7BDAT) and
haven's own iris.sav and iris.sas7bdat; 317 reads under the options (skip, n_max, col_select, user_na, encoding) and
as_factor in its four modes. What the first run found, in the readers that came from rDataIO.js:

- **SAS7BDAT's character set is byte 70 of the header**; the reader took byte 47 (0 in every real file, read as
  windows-1252), so the UTF-8 strings of haven's files were garbled. Its synthetic tests had the same offset; the
  test of the archived manual fixture keeps its byte 47 so that the fixture stays byte for byte.
- **SPSS very long strings** (wider than 255 bytes): a real file stores ceil(width / 252) segment variables, each with
  its own variable record (the first ones 255 wide, the last width - 252 x (n - 1)), each holding 255 bytes of the
  string, and the display record has an entry per segment. The reader took one record with 32 slots per 255 bytes
  (its synthetic test built the file that way) and failed on haven's file ("dictionary row width 142 disagrees with
  nominal case size 78"). The synthetic test now builds the real layout. haven reports the format as A + the width.
- XPT: haven writes Inf, -Inf and numbers too large for IBM floating point (1e300) as the largest IBM number and
  reads that back as Inf; rStats.js reads it the same way.
- R side: `attr(x, "label")` matched "labels" partially (the label came out as the label values): `exact = TRUE`.
- Kept as differences (the database of differences): .sas7bdat formats with their width (SAS's BEST12, haven's
  BEST); the SAS and SPSS formats that rStats.js reads as dates, times and date-times beyond haven's list (DATEAMPM a
  date-time, not a date; lower-case names; MONYY, YEAR, TOD, ...; SPSS QYR, MOYR, WKYR, YMDHMS, MTIME).

## 4. POR (oracle/io-por.mjs, oracle/io-por.R, 2026-12-07)

haven cannot write .por, so `oracle/io-por.mjs` writes five portable files from the format's records (numbers in
base 30 from the doubles' exact values, 16 fraction digits; numeric and string variables, user-missing values of
every kind (discrete, range, LO THRU, THRU HI), value labels, DATE/DATETIME/TIME formats, no rows, one row) and
haven's `read_por` reads them under four option sets (16 reads). rStats.js agreed on the first run: values (the
base-30 conversion included), labels, user-missing values, formats and as_factor.

## 5. readxl (oracle/io-xlsx.mjs, oracle/io-readxl.R, probes 7-8, 2026-12-07)

The image has no package that writes .xlsx, so `oracle/io-xlsx.mjs` writes ten workbooks (every kind of cell, date
and time formats, the 1904 date system, names to repair, empty rows and columns, several sheets, the type guess over
1500 rows, na, serials at the limits) and readxl 1.6.0 reads them, and its own five example workbooks, under the
options (156 reads). What readxl does (`io136-probe7`, `-8`, and the comparison):

- The cells read are the rectangle of the non-empty cells from the row after `skip` (leading and trailing empty rows
  and columns dropped), or exactly `range` (empty rows and columns kept; "Sheet!A1:B2" names the sheet). The first
  row gives the names: a number or a date as its text in the file (a date as its serial, "46363"), trimmed; the
  repair is vctrs' "unique" ("...3" for an empty name, "x...1", "x...3", "x...8" for a repeated one).
- The type guess looks at the first guess_max (min(1000, n_max)) data cells: logical < date < numeric < text, the
  most general found; error cells and cells in `na` do not count; an empty text not in `na` counts as text; no cell
  gives logical. `na` is compared with the cell's text as stored: a boolean as "1"/"0", a date as its serial, a
  number as written ("100000", not "1e5"); texts after the trim.
- A text of blanks is missing even with trim_ws = FALSE.
- Coercions, with a warning naming the cell ("in B2 / R2C2"), row by row: boolean to numeric 1/0; a date to numeric
  its serial ("got a date"); a text to numeric when C's strtod reads all of it ("1.5e3", " 2 ", "0x10", "Inf";
  "Coercing text to numeric ...: '1'"), else NA ("Expecting numeric ...: got 'TRUE'"); a number to date with a
  warning; a text or boolean to date NA; to logical: "TRUE"/"true"/"T"/"F"/"false" silently, other texts NA, and a
  number by **C's atoi of its text** (1e-7 is TRUE, 0.5 FALSE, 2^53 FALSE: the low 32 bits of the whole number).
  Text columns show numbers as stored, booleans as TRUE/FALSE, dates as their serial.
- Dates are POSIXct: (serial - 25569) x 86400 seconds, one day less before 60 (Excel's 29 February 1900, serial 60,
  is NA with "NA inserted for impossible 1900-02-29 datetime"), rounded to the millisecond; before serial -1 NA with
  "NA inserted for an unsupported date prior to 1900"; in the 1904 system (serial - 24107) x 86400.
- rStats.js gives each warning once (in the order of its first cell); R prints a repeated one per cell.

rStats.js agreed with all 156 reads after these rules, readxl's example workbooks (made by Excel) included.
cellranger's objects (cell_rows, cell_cols) have no counterpart; `range` takes A1 notation.

## 6. Covering arrays (fuzz1351-io-haven, fuzz1351-io-readxl, 2026-12-07)

The readers in the repository's comparison on covering arrays (briefs/check-1.35.1/arrays/fuzz1351-io-*.json,
experiments/fuzz1351-io-*.R, test/fixtures/fuzz1351/io.json, test/fuzz1351-io-*.test.ts): every pair of the levels of
the options and of the file read (an extra factor `dataset`: the files of test/fixtures/io/), two seeds; 497 reads by
haven, 561 by readxl; `dates` (no counterpart in R) and readXpt's `encoding` exempt. The coverage test has no
uncovered key, value or pair of /io. What the arrays found beyond sections 1-5:

- haven's as_factor of a character vector without labels: the levels in the order the values first occur; with
  `levels` on a vector without labels haven stops (D1376). `encoding = "windows-1252"` on a UTF-8 file: haven's iconv
  stops on the bytes the code page leaves undefined (D1376).
- readxl checks `skip` and `n_max` (whole numbers, 0 or more) only without `range`, then `guess_max`, whose default is
  min(1000, n_max) (so a bad n_max with a range fails as "`guess_max` must be a positive integer").
- readxl reads the names' row and n_max rows: the columns are those of the non-empty cells of the rows read (n_max 0
  with col_names TRUE: the columns of the names' row; without names: none), and empty rows left at the end by n_max
  are dropped.
- `na` applies to the names' row (a name in na becomes "...j").
- A text of blanks is the empty text whatever trim_ws: missing when "" is in na, else a text: NA in a text column,
  "got ''" in the others.
- readxl stops on n_max 0 with a "skip" column type (D1377); a list column keeps POSIXct cells, rStats.js's cells are
  numbers (D1377).
- The experiment's own errors on the way: the extra factor named `file` (a word r-experiment-check refuses), the keys
  that the maker sets itself must be `custom` (else the arrays leave out their levels without a value) and the maker
  must then set every level, the column names are passed in the input (the tests' reading of the options makes
  numbers of strings), and an XPT warning only for files of character columns.

## 7. Published SAS files (2026-12-07; downloaded to a scratch folder, not committed)

rDataIO.js's records (oracle/io/records/FIXTURE_PROVENANCE.md) name SAS 9.4 example files compressed with RLE and RDC
(github.com/Fred-Wu/anotherSAS7bdat, commit 31c69ef; the SHA-256 recorded there matched) and SAS Viya's example data
sets (support.sas.com/documentation/onlinedoc/viya/exampledatasets/). Their redistribution is not settled, so they
were read here only: haven 2.5.5's read_sas against readSas.

- example_rle (RLE, 120 x 8) and example_rdc (RDC, 120 x 8): every value, name and kind equal; the formats differ only
  as D1373 (YYMMDD10 against haven's YYMMDD).
- census (78 x 8, 64-bit): all equal.
- class: haven stops ("Invalid file, or file has unsupported features"); **readSas read garbage** (the strings shifted,
  the numbers near 1e-315): its header has 0x32 at byte 35, an alignment mark the reader had treated as 0x22.
  readSas now stops on any mark but 0x22 or 0x33 (test/io/io136.test.ts).
- crimestats: the download stopped short twice (curl: partial file); both readers refuse the truncated file.

## 8. The audit of the ReadStat port (2026-12-07; the condition 3 of records/PROVENANCE_AUDIT.md)

ReadStat cloned at the pinned commit 0fc1b47a6728ad9f195f535bf9192e0da20e6895 (MIT, readable under the clean-room
rules): the LICENSE blob 2e12343c and all 16 source blobs named in oracle/io/records/THIRD_PARTY_NOTICES.md exist at
that commit with exactly those hashes; none of the 16 files carries a copyright or license notice of its own (the
LICENSE's "except where otherwise noted" applies to none of them). The five ported files of src/io/ name ReadStat and
THIRD_PARTY_NOTICES.md at their top (sas7bdat.ts had it below the imports; moved up), and the repository's
THIRD_PARTY_NOTICES.md has the ReadStat section with the MIT text. No other file of src/io/ ports code.

## 9. Japanese text: UTF-8 and Shift_JIS (2026-12-07; the user's request, beyond R)

The user wants the readers fully usable with Japanese in UTF-8 and Shift_JIS ("上位互換"; decisions: automatic
choice with a warning, R's names of encodings, in 1.36.0). `src/io/encoding.ts`: R's and iconv's names (CP932, SJIS,
WINDOWS-31J, EUC-JP, latin1, ...) to TextDecoder's labels; a file that declares no encoding is read as windows-1252
(each byte one character), its strings' bytes had back, and decoded as UTF-8 when all are valid UTF-8, else Shift_JIS
(TextDecoder's shift_jis is Windows-31J, with the NEC and IBM extensions) when all are valid Shift_JIS, else left as
windows-1252 (with a warning).

`oracle/io-japanese.R` writes, with haven, files whose strings are CP932 bytes (iconv): SAV, ZSAV, SAS7BDAT, XPT V5
and V8, with hiragana, katakana, half-width katakana, a full-width space, ①②㈱№ and 髙﨑, Japanese variable and value
labels; haven reads them with encoding = "CP932" (read_xpt has none: iconv afterwards). rStats.js agrees with
"CP932" and its other names, with "auto", and by default for the transport files and for a .sas7bdat whose
character set code is 0. haven's files declare UTF-8 whatever their bytes: by default the declaration wins (as in
haven), now with a warning that points to "auto". The V5 transport reader read the labels byte by byte whatever the
encoding: they are decoded in the strings' encoding now. POR files hold the portable character set only (no
Japanese). XLSX is UTF-8 by its format (a Japanese sheet and texts were already compared).

## 10. CSV and TSV: base R's read.table family (2026-12-07; moved into 1.36.0 by the user)

`src/io/delim.ts` (readTable, readCsv, readCsv2, readDelim, readDelim2), written anew from R's documentation and
these probes (`io136-probe9`: read.table on text =, `io136-probe10`: on files); the quarantined readers of rDataIO.js
were not used. The oracle `oracle/io-delim.R` writes each text to a file byte for byte (writeChar) and reads it (text =
adds an empty last line when the text ends in a newline, which a file does not). What R does:

- The number of columns is the most fields in the header and the first five data lines (col.names longer counts too;
  with flush, col.names gives it). A header one field short makes the first column the row names. A later line with
  more fields wraps into further rows (fill), or is an error ("line N did not have K elements") without fill.
- In a separated file a quote opens anywhere in a field (ab"c"d is abcd); a doubled quote inside is one; a field may
  span lines. A quote left open within the first five lines (header included) loses all data with "incomplete final
  line found by readTableHeader"; later it takes the rest of the text into its field ("EOF within quoted string").
  A missing final newline warns only when the last line is among those five lines.
- type.convert: logical only for T, F, TRUE, FALSE (not true or True); integer only for signed digits without blanks
  within 32 bits (" 7" is a double); doubles with blanks around, hex, Inf/inf, exponents; more than 15 digits:
  numerals; "3i" is the complex 0+3i; an empty field, quoted or not, is NA in a number column and "" in a text one;
  na.strings matches quoted fields too; a column of NA only is logical.
- make.names: "my col" -> my.col, "1x" -> X1x, "" -> X, "if" -> if., duplicates .1; with check.names = FALSE R keeps
  duplicated names, which rStats.js's object of columns cannot (D1379: suffixed).
- The clean-room check refuses `quote` as an argument name (it is an R function): the oracle passes it by position.

68 cases agree.
