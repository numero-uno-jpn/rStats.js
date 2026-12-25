import type { DataFrame } from "../models/modelFrame.js";
import type { FileBytes } from "./haven.js";
/**
 * The type of a column of {@link readXlsx} (readxl's col_types): `"guess"` (from the cells), `"logical"`,
 * `"numeric"`, `"date"` (date-times, seconds since 1970-01-01 UTC), `"text"`, `"list"` (each cell as it is) or
 * `"skip"` (left out).
 *
 * @category Data files
 */
export type XlsxColType = "guess" | "logical" | "numeric" | "date" | "text" | "list" | "skip";
/**
 * Options of {@link readXlsx}: readxl's arguments of read_excel.
 *
 * @category Data files
 */
export interface ReadXlsxOptions {
    /** The sheet: its name, or its position from 1 (readxl's `sheet`). Default the first, or the one `range` names */
    sheet?: string | number;
    /**
     * The cells to read, in A1 notation (readxl's `range`): "B3:E6", "Sheet2!A1:C10". It overrides `skip` and `nMax`;
     * the rows and columns are read as given, empty ones included.
     */
    range?: string;
    /**
     * `true` (the default): the first row holds the names; `false`: no names, the columns are "...1", "...2", ...;
     * an array of strings: the names (one per column; with `colTypes` per column, also one per column not skipped).
     * Duplicate or empty names given are repaired as the header's are
     */
    colNames?: boolean | readonly string[];
    /** The type of every column, or one per column (readxl's `col_types`). Default "guess" */
    colTypes?: XlsxColType | readonly XlsxColType[];
    /** The texts that are missing values (readxl's `na`), compared with the cell's text as stored. Default [""] */
    na?: readonly string[];
    /** Drop the blanks around texts and names (readxl's `trim_ws`). Default true */
    trimWs?: boolean;
    /** The rows to skip before the names (readxl's `skip`); empty rows after them are skipped too. Default 0 */
    skip?: number;
    /** The most data rows to read (readxl's `n_max`). Default all */
    nMax?: number;
    /** The data rows the guess of the types looks at (readxl's `guess_max`). Default the smaller of 1000 and `nMax` */
    guessMax?: number;
    /** Date-times as numbers (`"number"`, the default: seconds since 1970-01-01 UTC) or strings (`"iso"`) */
    dates?: "number" | "iso";
}
/**
 * A column of {@link readXlsx}: its name and the type it was read as.
 *
 * @category Data files
 */
export interface XlsxColumn {
    /** The column's name (repaired as readxl repairs it) */
    readonly name: string;
    /** "logical" (true/false), "numeric", "date" (seconds since 1970-01-01 UTC, or ISO strings), "text", "list" */
    readonly type: "logical" | "numeric" | "date" | "text" | "list";
}
/**
 * The result of {@link readXlsx}.
 *
 * @category Data files
 */
export interface ReadXlsxResult {
    /** The data: one array per column (numbers, strings, booleans; null for a missing value) */
    readonly data: DataFrame;
    /** The columns, in the order of `data` */
    readonly columns: readonly XlsxColumn[];
    /** The number of rows of `data` */
    readonly nrow: number;
    /** The name of the sheet read */
    readonly sheet: string;
    /** readxl's warnings: each cell coerced to its column's type, with its address ("Expecting numeric in B2 / R2C2: got 'a'") */
    readonly warnings: readonly string[];
}
/**
 * The names of the sheets of an Excel workbook (`.xlsx`), in order, as readxl's `excel_sheets` gives them (chart sheets
 * included, which {@link readXlsx} cannot read: they have no cells).
 * Equivalent to `readxl::excel_sheets()` in R.
 *
 * @param bytes - the file's bytes
 * @category Data files
 */
export declare function excelSheets(bytes: FileBytes): string[];
/**
 * Reads a sheet of an Excel workbook (`.xlsx`), as readxl's `read_excel` does: the names from the first row
 * (repaired as readxl repairs them: "...3" for an empty name, "x...1", "x...3" for a repeated one), the type of each
 * column guessed from its first `guessMax` cells (logical, date, numeric, text, the most general found), and each
 * cell coerced to its column's type with readxl's warning when it does not fit. Leading empty rows and columns and
 * trailing ones are left out (unless `range` gives the cells). Dates are date-times: seconds since 1970-01-01 UTC
 * (readxl's POSIXct), in the workbook's date system (1900 or 1904).
 *
 * Not read: the older `.xls` format, formulas (their last computed values are read), cell formatting. Equivalent to
 * `readxl::read_excel()` in R. (readxl's `read_xlsx` is the same for .xlsx files.)
 *
 * @param bytes - the file's bytes
 * @category Data files
 * @example
 * ```js
 * // (not run: it needs a file)
 * const sheet = readXlsx(bytes, { sheet: "data", na: ["", "NA"] });
 * sheet.data;     // { id: [1, 2, 3], group: ["a", "b", "a"], ... }
 * sheet.columns;  // [{ name: "id", type: "numeric" }, ...]
 * ```
 * @param options Workbook-reading settings such as sheet or cell range, missing-value strings, and the number of rows used to guess column types.
 */
export declare function readXlsx(bytes: FileBytes, options?: ReadXlsxOptions): ReadXlsxResult;
