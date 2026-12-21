# 1.37.0 (reading Stata .dta): the log of the experiments

The reader `src/io/stata-dta.ts` and `readDta` (src/io/haven.ts). Sources: StataCorp's programmer documentation of the
formats, Stata's online help `dta` (118), `dta_113`, `dta_114`, `dta_115`, `dta_117`, `dta_119`, `dta_120`, `dta_121`
and `datetime` (https://www.stata.com/help.cgi?..., read 2026-12-08; rDataIO.js had stopped because it found only
the overview PDF); for 104 to 112, which Stata no longer documents, ReadStat's DTA reader at the pinned commit
0fc1b47a (MIT; `readstat_dta.c` 0f35aaa7, `readstat_dta.h` 61e2bf81, `readstat_dta_read.c` 5fdb3489, the blob hashes
of SOURCE_REGISTER's READSTAT-DTA-*). This log records, in order, what was tried against haven 2.5.5 (and foreign
0.8.92 as a writer) in the oracle image `rstats-oracle-amd64:4.6.2`, and what it showed, the misses included. The R
scripts call only the packages' public functions (black box; foreign, which is GPL, is only called).

## 1. What haven and foreign write (probe 1, 2026-12-08)

`dta137-probe1.R` / `.txt`. The first run failed: haven refuses the column name `int` ("reserved word") and foreign
refuses an empty string ("not valid in Stata's documented format"); renamed and rerun.

- `write_dta(version =)`: 8 and 9 write format 113, 10 and 11 write 114, 12 writes 115, 13 writes 117, 14 writes 118,
  **15 writes 119** (with two variables: haven writes 119 whatever the count). So 113 to 119 can be compared with
  files R writes. `write.dta(version =)` of foreign: 6 writes 108, 7 writes 110 (8: 113, 10: 114).
- haven writes every numeric column as double (probe 2, 8): byte, int, long and float come only from the test's writer.
- Dates: %td gives Date (days - 3653), %tc POSIXct (ms / 1000 - 315619200, the milliseconds kept).
- Tagged NA: `labelled(c(1, 2, tagged_na("a"), tagged_na("z"), NA))` comes back with the tags; the labels attribute
  keeps `Refused = NA(a)`. as_factor: default `Yes,No,Refused,NA,NA` (levels Yes, No, Refused), both `[NA] Refused`,
  values gives NA for the tags.
- foreign's files: haven gives each variable the label foreign writes (the variable's name); the factor of the
  version 6 file (108) comes back **without its value labels**, those of version 7 (110) with them (see 5).

## 2. Blanks, as_factor's order, formats, encodings, options (probe 2)

`dta137-probe2.R` / `.txt`. First run: haven refuses one-letter names (`s`, `x`: "must have valid Stata variable
names"); renamed.

- **Trailing blanks**: haven writes "trail  " to the file and reads back "trail" (all three versions). Stata's
  documentation: "Leading and trailing blanks are significant." rStats.js keeps them (a difference).
- as_factor with tagged NA labels (the labels in the file are sorted by value, the tags last, .a before .b): default
  and both put the values (sorted) first, then the labelled tags **in the order they first occur in the data**, then
  the labelled tags absent from the data (probe 3 confirms); labels gives the labels' order; values gives NA for
  every tag. A label shared by a value and a tag is one level in default, two ("[1] Same", "[NA] Same") in both.
- **Date formats**: Date for `%td`, `%d`, `%tdD_m_Y`, `%tdCCYY-NN-DD`; POSIXct for `%tc`, `%tC`, `%tcHH:MM`; numbers
  for `%tw %tm %tq %th %ty %tb`, and also for **`%-td` and `%-tc`** (left-aligned: the same formats in Stata) and
  `%TD`. **`%tC` gives the same numbers as `%tc`**: haven does not take out the leap seconds. Stata's `help datetime`:
  "%tC ... milliseconds since 01jan1960 00:00:00.000, adjusted for leap seconds", with the example 1,579,598,146,120
  (%tC) = 1,579,598,122,120 (%tc), 24 s in 2010: the leap seconds inserted since 1972. rStats.js takes them out (a
  difference; 27 leap seconds, the last 2016-12-31).
- In version 8 a format longer than 11 bytes is cut ("%tCDDmonCCYY"): the 12-byte field of 113.
- **Encodings before 118**: haven writes UTF-8 bytes in every version; it reads 113 to 117 as windows-1252 by default
  ("cafÃ©"), as UTF-8 with `encoding = "UTF-8"`. 118: UTF-8. rStats.js's automatic choice reads them as UTF-8.
- Long strings: version 8 and 12 refuse strings over 244 bytes; 13 on write strL beyond 2045 bytes.
- The options behave as in read_sav (io136 probe 3): skip -1 is 0, n_max -1, Inf and NA read all, n_max 2.5 reads 2,
  skip 1.5 is an error, an unknown column in col_select an error. 0 rows read; 0 columns: haven writes the file but
  cannot read it back ("Unable to read from file"); rStats.js reads it.

## 3. as_factor's order of tagged NA levels (probe 3)

`dta137-probe3.R` / `.txt`: tags only in the labels come after the values in the labels' order; a tag in the data
before the others; an unlabelled tag in the data is NA and not a level; with every element labelled, `values` gives
only the values. These rules are now in asFactor (test/io/dta.test.ts repeats the probes' cases).

## 4. The test's writer and haven (oracle/io-dta.R, 2026-12-08)

oracle/io-dta.mjs writes every format from 104 to 121 in both byte orders from Stata's documentation (and the layout
of 104 to 111), with each file's contents beside it: readDta matched all of them at the first run except where the
writer was wrong (a "maximum" double written as 2^1023, which is the code of `.`: the maximum is 2^1023 - 2^970).
haven's reading of them:

- haven refuses 120 and 121 ("Invalid file, or file has unsupported features" / "This version of the file format is
  not supported"), files without variables, and **every file with a binary strL** (GSO type 129). Probe 4
  (`dta137-probe4.R`) took the strL file apart: plain, empty, shared, long, Japanese and two strL columns read; binary
  ones (with or without a NUL) are refused. Stata's format allows them ("the string AS-IS"): rStats.js reads them as
  they are, NULs included (ReadStat's newer reader cuts them at the first NUL because its API carries C strings).
- **Format 119's strL references**: Stata's dta_119: "a 3-byte integer followed by a 5-byte integer". haven 2.5.5
  writes them as 2 + 6 bytes (as in 118) and reads them that way: its own 119 file with strLs gave (v,o) = (65537, 0)
  to rStats.js, and it misreads the synthetic 119 files written as Stata documents. rStats.js follows Stata and, when
  a 119 file's first reference is found only as 2 + 6 bytes, reads the file that way with a warning.
- **Value labels of 104 to 108**: haven 2.5.5 does not read them. The LSF file of 105 fails ("Unable to allocate
  memory": the table's 2-byte count read as a 4-byte length), the MSF one reads without labels; 108 (synthetic and
  foreign's) without labels. rStats.js reads foreign's 108 labels as foreign wrote them (lo, hi).
- haven does not convert the strLs of 117 from windows-1252 as it does the other strings (a Japanese strL came back
  as UTF-8 while the str# columns were converted); the synthetic 117 strL file keeps to ASCII.
- haven keeps the trailing blanks of strLs, but not those of str#.
- haven cannot read its own Japanese files of version 8 to 13 by default ("Unable to convert string to the requested
  encoding": UTF-8 bytes that windows-1252 does not map).

## 5. Files Stata wrote (probe 5, 2026-12-08)

`dta137-probe5.R` / `.txt`: Stata Press's example datasets for Stata 7 to 19 (https://www.stata-press.com/data/r7/
to r19/: auto, nlsw88, sp500, census, lifeexp; formats 110, 113, 114, 117 and 118; r5 and r6 are not there), downloaded
to a temporary folder (not kept: StataCorp's files), read by haven and compared with readDta by a scratch script.
The first comparison found two things:

- **The map of files Stata 13 to 18 wrote has 0 for `<variable_labels>`** (r13 to r16 auto, nlsw88, r18 sp500 and
  census; the other entries are right). readDta took every section's position from the map and stopped. ReadStat reads
  the descriptors one after another and uses the map only for the data, the strLs and the value labels. readDta now
  reads the sections in order and takes a map entry only where the section's tag is not where the previous one
  ended (and the sort list's length from the number of variables); a test writes such maps (`zeroMap`).
- Stata pads some labels with a trailing blank ("Turn Circle (ft.) " in auto.dta); haven drops it (its ReadStat trims
  every string, which is also why the data's trailing blanks go, section 2). readDta now drops the trailing blanks of
  the labels (variable, value and data-set labels) as haven does, and keeps those of the data, as Stata does.

Then all 22 files gave the same names, values, labels, formats and value labels as haven.

The comparison (test/io/dtaHaven.test.ts) allows for each of these; test/io/dta.test.ts checks rStats.js against the
writer's contents (Stata's meaning).
