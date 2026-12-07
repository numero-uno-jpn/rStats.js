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
