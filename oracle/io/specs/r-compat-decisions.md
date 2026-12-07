# R text-import compatibility decisions

Status: provisional design note, based only on approved public documentation and black-box observations. This file is not an implementation recipe copied from R source.

## Evidence base

- Public documentation: SOURCE_REGISTER.md IDs R-DOC-001 (read.table/read.csv) and R-DOC-002 (scan).
- Oracle runtime: R 4.3.3 (2024-02-29), Ubuntu 24.04.5 LTS, x86_64, C.UTF-8, Etc/UTC.
- Valid experiments: runs 47468506171, 47468756650, and 47469221260. Raw output and checksums are archived in this directory.
- Invalid experiments: 47468680215 and 47469098098; their newline escapes were malformed and their outputs are excluded.

The current official R-devel manual page showed utils 4.6.0 at access time, whereas the black-box runtime was R 4.3.3. Treat the manual as the documented contract and the experiment outputs as observations for R 4.3.3; do not assume the two versions are identical.

## Behavior decisions for the supported subset

| Topic | Public contract / observation | rDataIO decision |
|---|---|---|
| Default missing token | R-DOC-001/R-DOC-002; R 4.3.3 oracle runs 47468506171 and 47469221260 | Change default `naStrings` to [`"NA"`]. Do not globally treat empty character fields as missing. |
| Empty character fields | R-DOC-002 §49–50; R 4.3.3 oracle run 47468506171 | Character columns preserve empty strings unless the configured missing-token list explicitly includes `""`. |
| Blank records | R-DOC-001; archived R 4.3.3 result `base-reader-compat-round9.txt` (Step 064; R workflow run `47472811212`, success) | Treat a single empty field as a blank record under `skipEmptyLines=true`, even when it was quoted; retain it when skipping is disabled. Rows containing delimiters remain records. |
| Blank numeric/logical fields | R-DOC-001/R-DOC-002; R 4.3.3 oracle run 47469221260 | Empty fields and padded fields become `null` in explicit numeric/integer/logical columns. In automatic inference, decide the column class from nonblank/nonmissing values first, then apply class-specific blank handling. An all-blank/all-NA column is represented as null values (logical-like inference; DataFrame does not retain a primitive column-type tag). |
| Whitespace | R-DOC-001/R-DOC-002; R 4.3.3 oracle runs 47468506171 and 47468756650 | `trimFields` trims unquoted fields during parsing only. Missing-token matching for character values is exact after that optional parse-time trim; do not call `.trim()` unconditionally. Numeric/logical parsing may trim surrounding whitespace. |
| Padded cells | R-DOC-001/R-DOC-002; R 4.3.3 oracle run 47468506171 | Treat padding as an empty field and apply the same class-specific rules as other empty fields; do not force all padded cells to null. |
| Logical tokens | R-DOC-001 `tryLogical`; R 4.3.3 oracle runs 47469221260 and 47470282931 | Accept all four case-insensitively. |
| Numeric special values | R-DOC-001/R-DOC-008; R 4.3.3 oracle runs 47469221260 and 47470282931 | Support signed `Inf`/`Infinity`, `NaN`, and exponent notation in numeric columns. Preserve JavaScript numeric values `Infinity` and `NaN`. |
| Integer range | R-DOC-001 explicit `colClasses`; R 4.3.3 oracle runs 47469221260 and 47470282931 | Require a signed decimal integer token (optional sign followed by digits only) and signed 32-bit range; reject decimal/scientific notation and overflow with a column/row-specific TypeError. |
| Skipped columns | R-DOC-001/R-DOC-002; R 4.3.3 oracle run 47468506171 | Support `"NULL"` as an alias for `"skip"` for compatibility while retaining the lower-case spelling. |
| Row names | R-DOC-001; R 4.3.3 oracle runs 47468506171 and 47470762493 | Keep the current conservative rule that every data row must have exactly one extra field before auto extraction; document this stricter ambiguity guard. |
| Column-class vector | R-DOC-001; R 4.3.3 oracle run 47470282931 | Support scalar class values, positional-array recycling, and named maps keyed by repaired/unique column names. Unspecified named-map columns remain `auto`; unknown names are rejected. Duplicate header names remain disambiguated by the DataFrame object model. Record this as an intentional API difference, not exact R parity. |

## Header names and row-name/class interactions

| Topic | Public contract / observation | rDataIO decision |
|---|---|---|
| Header name repair | R-DOC-004; R 4.3.3 oracle runs 47470762493 and 47470991018 | Add `checkNames?: boolean`, default `true`. Implement Unicode letters, ASCII digits, dot/underscore, prefix/reserved-word repair, and uniqueness. Locale-specific letter tables beyond Unicode letter categories may differ. |
| Name collisions | R-DOC-004; R 4.3.3 oracle run 47470991018 | Preserve already-syntactic names where possible, then suffix repaired collisions; add exact oracle-backed tests. |
| `check.names=FALSE` | R-DOC-001; R 4.3.3 oracle run 47470762493 | Preserve non-syntactic names, but still suffix duplicates because the current `columns` record cannot represent duplicate keys. Document this deliberate limitation. |
| Automatic row names | R-DOC-001; R 4.3.3 oracle run 47470762493 | Auto-detect when the first data record has exactly one more field than the header. After extraction, pad subsequent short rows. |
| `colClasses` with row names | R-DOC-001; R 4.3.3 oracle run 47470762493 | If row names are extracted and a positional class vector has exactly one extra entry, ignore the first class entry and apply the remainder to data columns. Row names remain strings. Named maps are supported by repaired/unique header name; duplicate header names remain disambiguated. |

## Explicitly unsupported in this phase

- Complex, raw, factor, Date, POSIXct, and arbitrary S3/S4 classes.
- Exact duplicate header names are not losslessly preserved even when `checkNames=false`; they are suffixed to fit the string-keyed columns object.
- Locale-specific R name repair beyond Unicode letter categories, named-map behavior for duplicate source names, and silent handling of unknown named-map keys are not replicated.
- Full R data.frame semantics, factor levels, row.names attributes, and all file/connection options.
- Locale-dependent parsing beyond the documented and tested UTF-8 / Shift_JIS input paths.

These exclusions must remain visible in README/API documentation. Do not imply full `read.table` parity.

## Implementation sequence

1. Add tests derived from the archived black-box outputs and the public API contract, not from the quarantined ReactiveStat corpus.
2. Change the missing-token defaults and column conversion algorithm so type inference precedes class-specific blank handling.
3. Align trim/missing-token matching with `trimFields` and quoted-field preservation.
4. Add `T/F`, special numeric values, 32-bit integer range validation, and `"NULL"` skip alias.
5. Update API docs, tests, and this decision table; run typecheck, tests, build, and archived-output checksum verification.


## Scan-specific numeric contract

- R-DOC-002 documents that `scan(what = numeric())` accepts decimal and hexadecimal numeric constants, including optional decimal/binary exponents, and that values too large or small for double precision overflow to `Inf` or underflow to zero. R-DOC-007 documents the hexadecimal `0x`/ `0X` prefix and optional `p`/ `P` binary exponent.
- The supported `scan()` numeric subset now includes hexadecimal mantissas and optional binary exponents, in addition to decimal/scientific notation, `Inf`/`Infinity`, and `NaN`. Complex values and the `L` suffix remain unsupported.
- R-DOC-002 says out-of-range integer scan values become `NA_integer_`, but the archived R 4.3.3 black-box result `base-reader-compat-round9.txt` records that `scan(what = integer())` throws on `2147483648`. The project chooses the observed R 4.3.3 behavior and keeps a TypeError; the documentation/runtime discrepancy remains explicit. This is specific to `scan()`. Explicit integer conversion in delimited DataFrames also remains strict, backed by separate R 4.3.3 observations.
- These are documented API-surface distinctions, not a claim of complete R parsing parity.

- The current `scan()` implementation is intentionally scalar and in-memory. It does not implement list-valued `what`, `n`/`nmax`/`nlines`, `skip`, `flush`, `fill`, `multi.line`, `skipNul`, `quiet`, `allowEscapes`, file/connection inputs, complex/raw values, or C-style escapes. These are explicit scope gaps, not claimed R compatibility.


## Delimited numeric inference update

- R-DOC-001 states that `read.table` uses `type.convert` when `colClasses` is not supplied. R-DOC-008 documents that `type.convert` converts other numeric vectors containing decimal or hexadecimal constants (as described by R-DOC-007) to numeric.
- The delimited reader previously recognized decimal/scientific forms, `Inf`/`Infinity`, and `NaN`, but not hexadecimal constants. It now recognizes hexadecimal mantissas with optional binary `p`/`P` exponents during automatic inference and explicit numeric conversion.
- This does not add complex values, hexadecimal `L` suffixes, or R's full numeric-constant grammar. Explicit integer columns continue to require signed decimal digits.

- For `sep = "\\n"`, the scan reader skips blank physical lines by default, matching R-DOC-002's `blank.lines.skip = TRUE`. The project exposes `blankLinesSkip: false` to retain empty physical records in this newline-separated mode; comment-only lines remain ignored. This option is not a complete implementation of every R scan blank-line interaction.
