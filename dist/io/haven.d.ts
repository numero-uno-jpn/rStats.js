import { type DataFrame } from "../models/modelFrame.js";
/**
 * The bytes of a file: an ArrayBuffer, or a typed array or DataView over one (a Node Buffer, the result of a
 * browser File's `arrayBuffer()` wrapped in a Uint8Array).
 *
 * @category Data files
 */
export type FileBytes = ArrayBuffer | ArrayBufferView;
/**
 * What a column holds: numbers, strings, or numbers that are dates (days since 1970-01-01, R's Date), date-times
 * (seconds since 1970-01-01 00:00 UTC, R's POSIXct) or times of day or durations (seconds, hms).
 *
 * @category Data files
 */
export type FileVariableType = "numeric" | "character" | "date" | "datetime" | "time";
/**
 * A column of a file read by {@link readSav}, {@link readPor}, {@link readSas}, {@link readXpt} or {@link readDta}:
 * what haven keeps in the column's attributes.
 *
 * @category Data files
 */
export interface FileVariable {
    /** The column's name */
    readonly name: string;
    /** The variable label (haven's attribute `label`); null when the file has none */
    readonly label: string | null;
    /** What the column holds (with `dates: "iso"`, dates, date-times and times are strings, the type says which) */
    readonly type: FileVariableType;
    /** The display format as haven writes it (`format.sas`, `format.spss`: "DATE9", "F8.2", "A20"); null without */
    readonly format: string | null;
    /**
     * The value labels in the file's order (haven's `labels`): the value and its label. Absent when the column has
     * none. A label may name a value the data do not contain. The values of a date, date-time or time column are in the
     * data's form (converted with them).
     */
    readonly valueLabels?: readonly {
        /**
         * The value (a number, or a string for a character column); null for a label of one of Stata's extended missing
         * values, whose letter is `tag`
         */
        readonly value: number | string | null;
        /** For a label of one of Stata's extended missing values `.a` to `.z` (haven's `tagged_na`): its letter */
        readonly tag?: string;
        /** Its label */
        readonly label: string;
    }[];
    /**
     * Stata's extended missing values (`.a` to `.z`; haven's `tagged_na`): one entry per row of `data`, the letter of
     * the row's missing value, or null (a value, or the plain missing value `.`). The rows are null in `data`. Absent
     * when the column has none in the rows read.
     */
    readonly missingTags?: readonly (string | null)[];
    /**
     * SPSS's user-defined missing values: discrete values (haven's `na_values`) and a range (`na_range`, inclusive).
     * Absent when the column has none. With `userNa: false` (the default) the values themselves are null in the data;
     * with `userNa: true` they are kept. The discrete values of a date, date-time or time column are in the data's form
     * (converted with them); a range stays in numbers.
     */
    readonly userMissing?: {
        /** The discrete missing values (none when the column has only a range) */
        readonly values: readonly (number | string)[];
        /** The range of missing values, both ends included (-Infinity or Infinity for LO and HI) */
        readonly range?: readonly [number, number];
    };
}
/**
 * The result of {@link readSav}, {@link readPor}, {@link readSas}, {@link readXpt} and {@link readDta}.
 *
 * @category Data files
 */
export interface DataFileResult {
    /**
     * The data: one array per column, in the file's order (or the order of `colSelect`'s selection kept in the file's
     * order, as haven does). Numbers, strings, and `null` for a missing value.
     */
    readonly data: DataFrame;
    /** One entry per column of `data`, in the same order */
    readonly variables: readonly FileVariable[];
    /** The file's label (the data set label of SAS, the file label of SPSS); null when empty */
    readonly label: string | null;
    /** The number of rows of `data` */
    readonly nrow: number;
    /**
     * The character encoding the strings were read in (TextDecoder's name: "utf-8", "shift_jis", "windows-1252", ...):
     * the one given, the one the file declares, or the one found for a file that declares none; null for a portable
     * file (its characters are the portable set)
     */
    readonly encoding: string | null;
    /** Warnings about the reading (an ambiguous end of a transport file, an encoding found); empty when none */
    readonly warnings: readonly string[];
}
/**
 * Options of {@link readSav}, {@link readPor}, {@link readSas}, {@link readXpt} and {@link readDta}: haven's
 * `col_select`, `skip`, `n_max`, and the conversion of dates.
 *
 * @category Data files
 */
export interface ReadDataFileOptions {
    /**
     * The columns to read, by name (haven's `col_select` with names). The columns come in the file's order, as haven
     * gives them. An unknown name is an error.
     */
    colSelect?: readonly string[];
    /** The number of rows to skip at the start (haven's `skip`; a negative number is 0, as in haven). Default 0 */
    skip?: number;
    /** The most rows to read (haven's `n_max`; a negative number or Infinity reads all, as in haven). Default all */
    nMax?: number;
    /**
     * How dates, date-times and times are given: `"number"` (the default; days since 1970-01-01, seconds since
     * 1970-01-01 UTC, seconds, as R holds Date, POSIXct and hms) or `"iso"` (strings "2026-12-07",
     * "2026-12-07T12:34:56Z", "12:34:56"; a fraction of a second when there is one)
     */
    dates?: "number" | "iso";
}
/**
 * Options of {@link readSav} and {@link readPor}: those of every reader, and haven's `user_na`.
 *
 * @category Data files
 */
export interface ReadSpssOptions extends ReadDataFileOptions {
    /**
     * Keep the values that are user-defined missing values (haven's `user_na = TRUE`); by default (`false`) they are
     * null, as in haven. Either way the missing values are listed in the column's `userMissing`.
     */
    userNa?: boolean;
}
/**
 * Options of {@link readSav}: those of {@link readPor}, and the character encoding.
 *
 * @category Data files
 */
export interface ReadSavOptions extends ReadSpssOptions {
    /**
     * The character encoding of the strings (haven's `encoding`): R's and iconv's names ("UTF-8", "CP932", "SJIS",
     * "EUC-JP", "latin1") or TextDecoder's ("shift_jis", "windows-1252", ...), or `"auto"`: UTF-8, Shift_JIS or EUC-JP,
     * the one the strings' bytes fit (a few broken bytes, such as a string cut in the middle of a character, are read
     * as U+FFFD with a warning; windows-1252 when none fits), whatever the file declares. By default the encoding the
     * file declares, else as `"auto"` (haven: windows-1252); one that only says "ASCII" (old SPSS wrote this for every
     * encoding) is read as windows-1252 unless its strings are plainly UTF-8 or Japanese, with a warning; a file that declares UTF-8 with strings that are not (as
     * R writes Shift_JIS strings) is read as `"auto"` too, with a warning. Not in R: the automatic choice.
     */
    encoding?: string;
}
/**
 * Options of {@link readSas} and {@link readXpt}: those of every reader, and the character encoding.
 *
 * @category Data files
 */
export interface ReadSasOptions extends ReadDataFileOptions {
    /**
     * The character encoding of the strings (haven's `encoding` of read_sas; read_xpt has none): R's and iconv's names
     * ("UTF-8", "CP932", "SJIS", "EUC-JP", "latin1") or TextDecoder's, or `"auto"`: UTF-8, Shift_JIS or EUC-JP, the one
     * the strings' bytes fit (a few broken bytes are read as U+FFFD with a warning; windows-1252 when none fits). By
     * default the encoding a .sas7bdat file declares, else (a transport file declares none) as `"auto"`; a file that
     * declares UTF-8 with strings that are not is read as `"auto"` too, with a warning. Not in R: the automatic choice
     * (haven reads a transport file's Shift_JIS strings as broken UTF-8).
     */
    encoding?: string;
}
/**
 * Reads a SAS data set (`.sas7bdat`), as haven's `read_sas` does (without a format catalog): the data, the variable
 * labels, the formats, and dates (by the column's format) as days since 1970-01-01, date-times as seconds since 1970
 * UTC and times as seconds. Character columns lose their trailing blanks; a numeric missing value, special ones
 * (.A to .Z, ._) included, is null. Compressed data sets (RLE and RDC) are read. Equivalent to `haven::read_sas()`
 * in R.
 *
 * @param bytes - the file's bytes
 * @category Data files
 * @example
 * ```js
 * // (not run: it needs a file) in a browser, a File from an <input type="file">; in Node, readFileSync(path)
 * const bytes = new Uint8Array(await file.arrayBuffer());
 * const { data, variables } = readSas(bytes);
 * ```
 * @param options SAS data-set settings, including character encoding and date-time conversion.
 */
export declare function readSas(bytes: FileBytes, options?: ReadSasOptions): DataFileResult;
/**
 * Reads a SAS transport file (`.xpt`, version 5 or 8, told apart by its header), as haven's `read_xpt` does: the
 * first member's data, labels and formats, with dates, date-times and times converted as in {@link readSas}.
 *
 * When the file ends in blanks that could be either padding or rows whose values are all blank strings, they are
 * read as padding, as haven reads them, and a warning says so. Equivalent to `haven::read_xpt()` in R.
 *
 * @param bytes - the file's bytes
 * @category Data files
 * @param options SAS transport-file reading settings, including encoding and variable-label handling.
 */
export declare function readXpt(bytes: FileBytes, options?: ReadSasOptions): DataFileResult;
/**
 * Reads an SPSS data file (`.sav`, or `.zsav` with its compressed blocks), as haven's `read_sav` does: the data,
 * variable labels, value labels (in the file's order), user-defined missing values and formats; dates (DATE, ADATE,
 * EDATE, JDATE, SDATE, QYR, MOYR, WKYR) as days since 1970-01-01 (with the fraction of a day the number has, as
 * haven), date-times (DATETIME, YMDHMS) as seconds since 1970 UTC, times (TIME, DTIME, MTIME) as seconds.
 *
 * User-defined missing values are null unless `userNa` is true (haven's `user_na`). The value labels stay beside
 * the data, as in haven; {@link asFactor} turns labelled columns into factors. Equivalent to `haven::read_sav()` in
 * R.
 *
 * @param bytes - the file's bytes
 * @category Data files
 * @example
 * ```js
 * // (not run: it needs a file)
 * import { readFileSync } from "node:fs";
 * const survey = readSav(readFileSync("survey.sav"));
 * const { data, levels } = asFactor(survey);
 * ```
 * @param options SPSS data-file settings, including user-defined missing-value handling.
 */
export declare function readSav(bytes: FileBytes, options?: ReadSavOptions): DataFileResult;
/**
 * Reads an SPSS portable file (`.por`), as haven's `read_por` does; the rest as {@link readSav}. Equivalent to
 * `haven::read_por()` in R.
 *
 * @param bytes - the file's bytes
 * @category Data files
 * @param options SPSS portable-file settings, including user-defined missing-value handling.
 */
export declare function readPor(bytes: FileBytes, options?: ReadSpssOptions): DataFileResult;
/**
 * Options of {@link readDta}: those of every reader, and the character encoding.
 *
 * @category Data files
 */
export interface ReadDtaOptions extends ReadDataFileOptions {
    /**
     * The character encoding of the strings (haven's `encoding`): R's and iconv's names ("UTF-8", "CP932", "SJIS",
     * "EUC-JP", "latin1") or TextDecoder's ("shift_jis", "windows-1252", ...), or `"auto"`: UTF-8, Shift_JIS or EUC-JP,
     * the one the strings' bytes fit (windows-1252 when none fits). By default UTF-8 for a file of format 118 or later
     * (Stata 14 on: they are UTF-8), else as `"auto"`: the formats before 118 do not say their encoding, and Japanese
     * Stata wrote Shift_JIS (haven reads them as windows-1252: give `encoding: "windows-1252"` for haven's reading). A
     * file of 118 or later whose strings are not UTF-8 is read as `"auto"` too, with a warning. Not in R: the
     * automatic choice.
     */
    encoding?: string;
}
/**
 * Reads a Stata data file (`.dta`, the formats of Stata 4 to Stata 19: 104 to 121), as haven's `read_dta` does: the
 * data, the variable labels, the value labels (in the file's order), the display formats; dates (%td) as days since
 * 1970-01-01, date-times (%tc, and %tC with its leap seconds taken out) as seconds since 1970 UTC. Stata's
 * extended missing values `.a` to `.z` are null in the data, their letters in the column's `missingTags` (haven's
 * `tagged_na`); their labels are kept with the others, and {@link asFactor} turns them into levels as haven does.
 * Long strings (strL) are read; strings keep their trailing blanks, which Stata keeps (haven drops them; the labels
 * lose theirs, as in haven).
 *
 * The formats before 118 do not say their encoding: the strings are read as UTF-8, Shift_JIS or EUC-JP, the one
 * their bytes fit (with a warning for Shift_JIS and EUC-JP), unless `encoding` says it. Format 120 and 121 (Stata 18's
 * alias variables) are read beyond haven; an alias's values are in another frame and are read as missing, with a
 * warning. Formats 102 and 103 (Stata 1 to 3) are not read. Equivalent to `haven::read_dta()` in R.
 *
 * @param bytes - the file's bytes
 * @category Data files
 * @example
 * ```js
 * // (not run: it needs a file)
 * import { readFileSync } from "node:fs";
 * const auto = readDta(readFileSync("auto.dta"));
 * auto.data.price;                 // the prices
 * asFactor(auto).levels.foreign;   // ["Domestic", "Foreign"]
 * ```
 * @param options Stata file-reading settings, including character encoding and handling of extended missing values.
 */
export declare function readDta(bytes: FileBytes, options?: ReadDtaOptions): DataFileResult;
/**
 * Options of {@link asFactor}.
 *
 * @category Data files
 */
export interface AsFactorOptions {
    /** The columns to turn into factors; by default every column with value labels (as haven's as_factor on a data frame) */
    columns?: readonly string[];
    /**
     * The levels (haven's `levels`): `"default"` (the labels, and the values that have none; ordered by value),
     * `"labels"` (only the labels, in the file's order; a value without a label is missing), `"values"` (the values
     * present in the data, sorted), `"both"` ("[value] label", ordered by value)
     */
    levels?: "default" | "labels" | "values" | "both";
}
/**
 * The result of {@link asFactor}: the data with the factors as columns of strings, and their levels in the form
 * that the models take (`lm(formula, data, { levels })`).
 *
 * @category Data files
 */
export interface AsFactorResult {
    /** The data, the chosen columns replaced by the text of their levels (null for a missing value) */
    readonly data: DataFrame;
    /** The levels of each factor made, in order */
    readonly levels: Record<string, string[]>;
}
/**
 * Turns labelled columns into factors, as haven's `as_factor` does: the column of strings and its levels. Each
 * value is replaced by its label (`levels: "default"`, the default; values without a label stay as their text), by
 * its label alone (`"labels"`), by its text (`"values"`) or by both (`"both"`). The levels are ordered by value
 * (`"labels"`: in the file's order) and include the labels of values that the data do not contain; labels given
 * to more than one value are one level. Numbers are written as R's as.character writes them. The labels of Stata's
 * extended missing values (`.a` to `.z`, from {@link readDta}) are levels too, after those of the values, as in
 * haven. Equivalent to `haven::as_factor()` in R.
 *
 * @param file - a result of {@link readSav}, {@link readPor}, {@link readSas}, {@link readXpt} or {@link readDta}
 * @category Data files
 * @example
 * ```ts
 * // what readSav gives for a column of codes 1 and 2 labelled "male" and "female" (written out here)
 * const file = {
 *   data: { sex: [1, 2, 2, null] }, label: null, nrow: 4, encoding: "utf-8", warnings: [],
 *   variables: [{ name: "sex", label: "Sex", type: "numeric", format: "F1.0",
 *     valueLabels: [{ value: 1, label: "male" }, { value: 2, label: "female" }] }],
 * };
 * const f = asFactor(file);
 * f.data.sex;     // ["male", "female", "female", null]
 * f.levels.sex;   // ["male", "female"]
 * asFactor(file, { levels: "both" }).levels.sex;   // ["[1] male", "[2] female"]
 * ```
 * @param options Settings for converting labelled values to factor levels.
 */
export declare function asFactor(file: DataFileResult, options?: AsFactorOptions): AsFactorResult;
