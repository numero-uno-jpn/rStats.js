# rDataIO.js

Browser-compatible TypeScript readers for statistical and spreadsheet binary data. This repository is a private, temporary development workspace for eventual integration into [rStats.js](https://github.com/numero-uno-jpn/rStats.js).

## Active scope

The active package entry point (`src/index.ts`) exports the binary readers and their format-specific low-level helpers:

| Format | API | Current scope |
|---|---|---|
| SAS7BDAT | `readSas7bdat()` | Header/page/dictionary/row reader; RLE/RDC; 32-/64-bit and endian coverage; haven public-API oracle |
| SAS transport V5 | `readXptV5()` | Single member; IBM hexadecimal numeric values |
| SAS transport V8 | `readXptV8()` | Single member; long names/labels and extended metadata |
| SPSS SAV / ZSAV | `readSpssSav()` | Dictionary, labels, missing values, uncompressed/row/zlib data; preserves original variable-name case; VAX D limited to uncompressed little-endian SAV |
| SPSS Portable | `readSpssPor()` | Separate legacy portable-format reader |
| Excel XLSX | `readXlsx()` | Selected worksheet, relationships, shared/inline strings, styles/date serials, bounded ZIP/deflate |

All readers accept in-memory `ArrayBuffer` or typed-array views and return a column-oriented result with `names`, `columns`, `nrow`, and `ncol`, plus format metadata where applicable. No Node-only file API is required at runtime.

## Text input is temporarily excluded

The original CSV/delimited, whitespace-table, line, and token readers have unresolved historical provenance: the initial PR description stated that the implementation was informed in part by a legacy ReactiveStat CSV corpus whose origin and reuse rights have not been established. The affected source, initial tests, and initial text specification have therefore been moved to `quarantine/legacy-text-input/` as non-compilable `.txt` records. They are not imported by the package entry point and are not included in the active test suite.

The quarantine is not an implementation reference. Text/CSV/TSV APIs will return only after a fresh implementation, specification, and test suite have been independently developed from registered public documentation and standards. The original Git history is preserved; no history rewrite was performed.

## Quick start

```ts
import {
  readSas7bdat,
  readXptV5,
  readXptV8,
  readSpssSav,
  readSpssPor,
  readXlsx
} from "./src/index.js";

const sas = readSas7bdat(new Uint8Array(sasBytes));
const xpt5 = readXptV5(new Uint8Array(xpt5Bytes), { rowCount: 100 });
const xpt8 = readXptV8(new Uint8Array(xpt8Bytes), { rowCount: 100 });
const sav = await readSpssSav(new Uint8Array(savBytes));
const por = readSpssPor(new Uint8Array(porBytes));
const workbook = await readXlsx(new Uint8Array(xlsxBytes), { sheet: 1 });
```

The XPORT readers may require an explicit `rowCount` when trailing 80-byte record padding makes the observation count ambiguous. SAV and XLSX readers are asynchronous because they may decompress data.

## Important limitations

- Vendor-produced real-file validation is still incomplete. The current oracle uses documented R/public APIs and an externally hosted university instructional sample; none is claimed as vendor-certified evidence. The historical manual ZIP is unavailable; its SAS7BDAT payload was recreated byte-for-byte from the recorded SHA, while POR and VAX D equivalents are newly generated and loaded via the browser File API.
- SAS7BDAT passes a haven 2.6.0 public-API round-trip oracle (4 rows × 3 columns) and a SAS Software GitHub-distributed sample (15 rows × 3 columns; 64-bit little-endian, uncompressed; SHA-256 pinned). The latter is a SAS-distributed sample, not certification of every SAS release or compression mode. Uncommon page variants, legacy encodings, and special missing values remain open.
- SPSS SAV/ZSAV pass haven public-API comparisons; an external Curtin University SPSS tutorial sample (10 rows × 7 columns) also passes. Its SPSS version is unknown and it is not an IBM-certified conformance fixture. IBM's official documentation says its sample files are installed with the product; no public binary download was found. VAX D remains limited to uncompressed, little-endian SAV.
- SPSS POR passes an independent PSPP 2.0.0 public-CLI writer/reader comparison: CI generated an 820-byte, 4-row × 4-column POR fixture and `readSpssPor()` matched the PSPP → SAV → haven public-API round trip. IBM SPSS-produced and external archival POR files remain unverified; this is not vendor certification.
- XLSX passes a readxl public-API sample workbook comparison (71 rows × 2 columns) and the Microsoft-distributed Financial Sample workbook (700 rows × 16 columns). The latter is fetched only at test time with its SHA-256 pinned; it is not a certification against a particular Excel version. Broader OOXML cases remain open.
- Stata DTA is not implemented. Do not guess version-specific layouts without the complete official programmer specification.

## Development

Requires Node.js 22 or later.

```sh
npm install
npm run typecheck
npm test
npm run build
```

Latest exact-head consolidated validation: run #163 (`47649675052`), workflow_dispatch, passed on `work/post-merge-por-dta-audit` at exact tested HEAD `86f48147e83966b0c7278f4087e315f69f8ec461`. All 41 primary workflow steps passed; TypeScript typecheck, 12 Vitest files / 180 tests, browser build, all nine archived checksum manifests, and all configured public-API black-box comparisons passed, including the new PSPP POR oracle. Subsequent commits on the work branch are documentation-only. This is case-specific evidence for the fixtures listed in the workflow, not universal format certification.


## Structured parser errors

The package exports `BinaryFormatSyntaxError` and `BinaryFormatRangeError`, which remain instances of native `SyntaxError` and `RangeError` respectively while exposing machine-readable format/code/location fields. Use `isBinaryFormatError(error)` to narrow caught values. Structured malformed-input diagnostics have been adopted across SAS7BDAT, XPORT V5/V8, SPSS SAV/ZSAV/POR, and XLSX, with exact offsets where they can be mapped to the original input. Some runtime, caller-option, and lower-level cursor failures remain native errors; not every exception is normalized.


## Advanced binary helpers

The entry point also exports the shared `BinaryReader`, structured error classes/type guard, IBM hexadecimal floating-point decoder (`decodeIbmHexFloat`), SAS RLE/RDC decompression helpers, and SPSS SAV/ZSAV row/block decompression helpers. Their option and result types are exported alongside the functions. These are lower-level format primitives; most applications should begin with the corresponding `read*` function.


## Pending external validation

The manual format-oracle workflow now also passes a PSPP-generated POR file. This verifies the reader against a separate writer for one authored synthetic fixture; it does not verify IBM SPSS-produced or external archival POR files. The complete official Stata DTA programmer specification remains unavailable.

## Actions-efficient validation

The expensive manual workflow is named **Full validation and statistical format black-box oracle**. It is manual-only and batches dependency installation, TypeScript typecheck, all Vitest tests, archived oracle checksum verification, browser build, and external format comparisons. Latest successful run: #163 (`47649675052`) on exact tested HEAD `86f48147e83966b0c7278f4087e315f69f8ec461`; all 41 primary steps passed.

## Provenance audit

See [PROVENANCE_AUDIT.md](PROVENANCE_AUDIT.md) for the active source-file inventory, retained pre-squash Git history findings, the exact five MIT-adapted modules, the binary-only replacements for the old text entry point/types, and the remaining release exclusions. It is an evidence map, not blanket clean-room or legal certification.
