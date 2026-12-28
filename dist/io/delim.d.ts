import type { DataFrame } from "../models/modelFrame.js";
import type { FileBytes } from "./haven.js";
/**
 * The class of a column of {@link readTable} (R's colClasses): "logical", "integer", "numeric" (doubles), "complex"
 * (kept as its text), "character", "factor" (strings with levels), or "NULL" (the column left out); null: convert by
 * the values (type.convert).
 *
 * @category Data files
 */
export type TableColClass = "logical" | "integer" | "numeric" | "double" | "complex" | "character" | "factor" | "NULL" | null;
/**
 * Options of {@link readTable} and its forms {@link readCsv}, {@link readCsv2}, {@link readDelim}, {@link readDelim2}:
 * R's arguments of read.table under camelCase names, and the encoding of bytes.
 *
 * @category Data files
 */
export interface ReadTableOptions {
    /** The first line holds the names (R's `header`); readTable's default false, readCsv's and readDelim's true */
    header?: boolean;
    /** The separator (R's `sep`): one character, or "" for runs of white space (readTable's default) */
    sep?: string;
    /** The quoting characters (R's `quote`): readTable's default "\"'", readCsv's "\""; "" for none */
    quote?: string;
    /** The decimal mark (R's `dec`): "." (readCsv2 and readDelim2: ",") */
    dec?: string;
    /** Numbers with more digits than a double holds (R's `numerals`): "allow.loss" (default), "warn.loss", "no.loss" (kept as text) */
    numerals?: "allow.loss" | "warn.loss" | "no.loss";
    /**
     * The row names (R's `row.names`): a column given by its position from 1 or its name, or the names themselves; null
     * for none (numbered). By default a first column without a name in the header gives them
     */
    rowNames?: number | string | readonly string[] | null;
    /** The column names (R's `col.names`); by default the header's, else "V1", "V2", ... */
    colNames?: readonly string[];
    /** The texts that are missing values (R's `na.strings`); default ["NA"] */
    naStrings?: readonly string[];
    /** The class of every column, or one per column, or by column name (R's `colClasses`); default by the values */
    colClasses?: TableColClass | readonly TableColClass[] | Readonly<Record<string, TableColClass>>;
    /** The most rows to read (R's `nrows`); a negative number reads all */
    nrows?: number;
    /** The lines to skip before reading (R's `skip`) */
    skip?: number;
    /** Repair the names as make.names does, unique (R's `check.names`); default true */
    checkNames?: boolean;
    /** Fill short rows with missing values (R's `fill`); readTable's default false, readCsv's and readDelim's true */
    fill?: boolean;
    /** Drop the blanks around unquoted fields (R's `strip.white`); default false */
    stripWhite?: boolean;
    /** Skip blank lines (R's `blank.lines.skip`); default true */
    blankLinesSkip?: boolean;
    /** The comment character (R's `comment.char`): readTable's default "#", readCsv's and readDelim's ""; "" for none */
    commentChar?: string;
    /** Read C-style escapes such as \t and \n in the fields (R's `allowEscapes`); default false */
    allowEscapes?: boolean;
    /** Ignore the fields after the last column (R's `flush`); default false */
    flush?: boolean;
    /** Text columns as factors (R's `stringsAsFactors`); default false */
    stringsAsFactors?: boolean;
    /** "TRUE"/"FALSE"/"T"/"F" columns as logical (R's `tryLogical`, R 4.3); default true */
    tryLogical?: boolean;
    /**
     * The encoding of bytes given (R's `fileEncoding`): R's and iconv's names ("UTF-8", "CP932", "SJIS", "EUC-JP",
     * "latin1") or TextDecoder's, or "auto" (the default): UTF-8, Shift_JIS or EUC-JP, the one the bytes fit (a few
     * broken bytes are read as U+FFFD, with a warning); windows-1252 when none fits. Not used for a string
     */
    encoding?: string;
    /**
     * Read broken text as R does (default false). By default, beyond R, broken text is read as far as it goes, with a
     * warning naming the lines: a quote that is never closed is a character (R loses the data after it), a short line
     * is filled (R stops without `fill`), a longer line or a longer first line adds columns named V and their position (R
     * wraps it into the next row, or stops), a value not of its column's `colClasses` is missing, and missing or
     * repeated row names are "NA" and made unique (R stops). Text that R reads without such trouble is read the same
     * either way.
     */
    strict?: boolean;
}
/**
 * A column of {@link readTable}: its name and the class it was read as.
 *
 * @category Data files
 */
export interface TableColumn {
    /** The column's name */
    readonly name: string;
    /** "logical", "integer", "numeric", "complex" (its text), "character" or "factor" */
    readonly type: "logical" | "integer" | "numeric" | "complex" | "character" | "factor";
}
/**
 * The result of {@link readTable} and its forms.
 *
 * @category Data files
 */
export interface ReadTableResult {
    /** The data: one array per column (numbers, strings, booleans; null for a missing value) */
    readonly data: DataFrame;
    /** The columns, in the order of `data` */
    readonly columns: readonly TableColumn[];
    /** The levels of the factor columns (stringsAsFactors or colClasses "factor"), in the form the models take */
    readonly levels: Record<string, string[]>;
    /** The row names when the file or rowNames gives them, else null */
    readonly rowNames: readonly string[] | null;
    /** The number of rows */
    readonly nrow: number;
    /** The encoding of bytes given ("utf-8", "shift_jis", ...); null for a string */
    readonly encoding: string | null;
    /** R's warnings (and one when bytes were read as Shift_JIS automatically) */
    readonly warnings: readonly string[];
}
export declare function makeNames(names: readonly string[], unique?: boolean): string[];
/**
 * Reads a table of delimited text, as R's `read.table` does (by default whitespace-separated, no header, quotes " and
 * ', comments after #). The input is the text, or the bytes of a file (UTF-8 or Shift_JIS, found automatically, or as
 * `encoding` says; a byte-order mark is dropped). Each column is converted as R's type.convert does: logical (T, F,
 * TRUE, FALSE), integer, double, complex (kept as its text), else character (or a factor with stringsAsFactors).
 * Equivalent to R's `read.table()`.
 *
 * Beyond R, for Japanese files: blanks around a number may be full-width (U+3000), and a column whose values are all
 * numbers once full-width digits, signs, point and comma are read as ASCII (１２３, －５, ３．１４) is numeric, with a
 * warning (R keeps both as text). Names and texts that look the same but differ in their Unicode form (NFD, as macOS
 * writes, against NFC) stay apart, as in R, with a warning. Bytes with a UTF-16 byte-order mark (Excel's "Unicode
 * text") and ISO-2022-JP are found too; Chinese and Korean encodings are not guessed (give `encoding`).
 *
 * @param input - the text, or the bytes of a file
 * @category Data files
 * @example
 * ```ts
 * const t = readTable("x y\n1 a\n2 b\n", { header: true });
 * t.data;      // { x: [1, 2], y: ["a", "b"] }
 * t.columns;   // [{ name: "x", type: "integer" }, { name: "y", type: "character" }]
 * ```
 * @param options Parsing settings for separators, headers, quoting, missing values, column names, and character encoding.
 */
export declare function readTable(input: string | FileBytes, options?: ReadTableOptions): ReadTableResult;
/**
 * Reads comma-separated values (CSV), as R's `read.csv` does: {@link readTable} with a header, "," between the
 * fields, quotes ", rows filled, no comments. Equivalent to R's `read.csv()`.
 *
 * @param input - the text, or the bytes of a file (UTF-8 or Shift_JIS, found automatically)
 * @category Data files
 * @example
 * ```ts
 * const t = readCsv("id,group,score\n1,a,3.5\n2,b,NA\n");
 * t.data;   // { id: [1, 2], group: ["a", "b"], score: [3.5, null] }
 * ```
 * @param options CSV parsing settings, including missing values, column types, and character encoding.
 */
export declare function readCsv(input: string | FileBytes, options?: ReadTableOptions): ReadTableResult;
/**
 * Reads semicolon-separated values with a decimal comma, as R's `read.csv2` does. Equivalent to R's `read.csv2()`.
 *
 * @param input - the text, or the bytes of a file (UTF-8 or Shift_JIS, found automatically)
 * @category Data files
 * @param options Semicolon-separated parsing settings, including decimal-comma handling and character encoding.
 */
export declare function readCsv2(input: string | FileBytes, options?: ReadTableOptions): ReadTableResult;
/**
 * Reads tab-separated values (TSV), as R's `read.delim` does. Equivalent to R's `read.delim()`.
 *
 * @param input - the text, or the bytes of a file (UTF-8 or Shift_JIS, found automatically)
 * @category Data files
 * @param options Tab-separated parsing settings, including headers, missing values, and character encoding.
 */
export declare function readDelim(input: string | FileBytes, options?: ReadTableOptions): ReadTableResult;
/**
 * Reads tab-separated values with a decimal comma, as R's `read.delim2` does. Equivalent to R's `read.delim2()`.
 *
 * @param input - the text, or the bytes of a file (UTF-8 or Shift_JIS, found automatically)
 * @category Data files
 * @param options Tab-separated parsing settings with decimal-comma handling and character encoding.
 */
export declare function readDelim2(input: string | FileBytes, options?: ReadTableOptions): ReadTableResult;
