# Archived R black-box observations

All outputs in this directory are raw stdout from the independently authored public-API probe script. They contain only R version/platform/locale/session metadata, call expressions, warnings/errors, and returned values. No function bodies or implementation source were requested or inspected.

## Runtime

- R: 4.3.3 (2024-02-29)
- OS: Ubuntu 24.04.5 LTS, x86_64
- Locale: C.UTF-8 / LC_NUMERIC=C
- Time zone: Etc/UTC

## Valid runs

| Batch | Script commit | Workflow run | Output | SHA-256 |
|---|---|---:|---|---|
| Baseline | `25c732e103d2b746ae6f2f7415328792f4ed3ed1` | `47468506171` | `base-reader-compat.txt` | `667a3aa893427e381e7861a36c028d5f70f35ff54c2ac1f7b8ebcb16411f1734` |
| Empty/padded fields | `043fdc9b63288cae2412e3f621448cb599711d09` | `47468756650` | `base-reader-compat-round2.txt` | `67d42480b390ce4664c1c0f0730bb21d91fff5da9e41fa620bf80edee4c20dd8` |
| Type inference/conversion | `e2d1fb85af7928a3bca09515a0ba324e48d281c7` | `47469221260` | `base-reader-compat-round3.txt` | `1da7dd741dca1f44da40346219f2ce6483203ea1329420e190bdee5fa8f8f608` |
| Integer syntax and class vector | `4195866ffd8b8596a577440489624800853274ec` | `47470282931` | `base-reader-compat-round4.txt` | `10588f8ca9bd9de1d0426abd4545c0d0e82042c52b889dc2f65f090f0d37e588` |
| Header/name and row-name interactions | `643b8d829a6fbf1a1e4398d0b30231672fb92e60` | `47470762493` | `base-reader-compat-round5.txt` | `64fd1afaea60a0a8cc7ebe43827999b7e20c0d8da984f48be1479c617a0ce937` |
| make.names and Unicode headers | `b10a5f12f08022450cae37ef0c369dc7f07a1214` | `47470991018` | `base-reader-compat-round6.txt` | `f524b6e90871a4cd6cf152b3b60d8c3a7c5d8533da0253c010f8022d7a851ed3` |
| read.delim/read.csv2 wrappers | `cd4e97403b9f232e69bb91e2e0aca6d941054302` | `47471966391` | `base-reader-compat-round7.txt` | `7c4212264a059ffeffdbdd26f44ce732837611eda993b4e1420817826680e416` |
| read.delim2 wrapper | `cb587a39cf9b1167bab736cfbf85e167a35c7bc3` | `47472314996` | `base-reader-compat-round8.txt` | `eb2c03497a429818ad5fc98d6bb44ac2b52d3e997a210bb573b7cdd884965e9d` |
| scan/readLines behavior | `15ddd0d5cd63e36b3259021366a2bf57ab645f0c` | `47472811212` | `base-reader-compat-round9.txt` | `10d96de3f6ed0aaf1d75ca5dd9578f331722fa0522e6792e384f2192758eb78f` |

CI verifies these checksums. The baseline raw output is also byte-for-byte compared with a fresh oracle run by the R workflow.

## Preliminary observations

- Empty character cells are empty strings unless `""` is explicitly in `na.strings`.
- Short-row padding yields an empty string for an explicitly character column and a typed missing value for an integer column.
- Character-field `na.strings` matching respects `strip.white`: unquoted fields are stripped only when enabled; quoted whitespace is retained.
- Decimal comma with semicolon separator, row-name auto-detection, comment handling, and quoted whitespace behavior were observed in the raw outputs.

Additional observations from batch 3: automatic inference yields numeric plus missing for blank cells in numeric columns, character plus empty string for blank cells in character columns, and logical missing values for all-blank/all-NA columns. Explicit logical conversion accepts T/F as well as TRUE/FALSE. Explicit numeric conversion accepts Inf, -Infinity, NaN, and scientific notation. An out-of-range integer raised an error in this runtime.

Batch 4 observations: explicit integer conversion rejected `1.0` and `1e3`, accepted `+1` and `-2`, and rejected values beyond signed 32-bit range. Explicit logical conversion rejected numeric `0` and `1`. Automatic inference recognized `T`/`F` as logical and `Inf`/`-Infinity`/`NaN` as numeric. R recycles a shorter unnamed `colClasses` vector; rDataIO deliberately does not, and this difference is recorded in `specs/r-compat-decisions.md`.

Batch 5 observations: default `check.names=TRUE` performs syntactic name repair (for example, spaces become dots, a leading digit receives `X`, empty names become `X`, and duplicates receive suffixes); `check.names=FALSE` preserves non-syntactic names and duplicates. R auto-detects row names from the first data record's width, then treats the first field as a row name in later short rows and pads the remaining data columns. A `colClasses` vector includes an entry for the row-name field. R also supports named `colClasses` mappings.

Batch 6 observations: public `make.names(..., unique=TRUE)` preserved a pre-existing syntactic name when it collided with a repaired name, while resolving collisions between two repaired names in input order. Under C.UTF-8, Japanese header names remained valid. Reserved words such as `if`, `TRUE`, `NA`, and `NA_real_` received trailing dots. These rules are documented in R-DOC-004.

Batch 7 observations: `read.delim` uses tab separation and double-quote quoting by default; a single-quoted value remains literal text. `read.csv2` uses semicolon separation and decimal comma by default, while preserving commas inside quoted character fields. These are wrapper defaults; the lower-level generic readers remain configurable.

Batch 8 observations: `read.delim2` defaults to tab separation and decimal comma, while retaining double-quote handling for quoted character fields.

Batch 9 observations: `scan` defaults to numeric/double values and `NA` tokens; explicit logical mode accepts T/F/TRUE/FALSE; explicit integer mode errors on an out-of-range token; character mode preserves empty fields unless configured as NA; comments are stripped outside quotes; default whitespace excludes form feed and vertical tab. `readLines` supports a maximum line count and `skipNul=TRUE`; the textConnection probe did not emit an incomplete-final-line warning.

These observations are version- and option-specific. They are not implementation instructions. The behavior specification must be independently authored from the documented contract and these observed results.

## Discarded runs

- Run `47468680215` / script commit `73e27e3d38eb4a2320765d893cc47ac0e1ac54a1`: newly added strings contained literal backslash-n sequences; output was invalid.
- Run `47469098098` / script commit `ce5fdd01b993b67b119d4011033777c5f355252c`: a later probe batch repeated the same escaping error; output is invalid and excluded. Corrected in `e2d1fb85af7928a3bca09515a0ba324e48d281c7` and rerun as `47469221260`.
