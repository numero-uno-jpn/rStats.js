import type { ImportMetadata, ImportResult } from "./types.js";
import type { BinaryBufferInput } from "./binary.js";
/** A cell as the sheet holds it, for the readxl layer (src/io/readxl.ts) */
export type XlsxRawCell = {
    readonly kind: "number";
    readonly value: number;
    readonly raw: string;
} | {
    readonly kind: "date";
    readonly value: number;
    readonly raw: string;
} | {
    readonly kind: "text";
    readonly value: string;
    readonly raw: string;
} | {
    readonly kind: "bool";
    readonly value: boolean;
    readonly raw: string;
} | {
    readonly kind: "error";
    readonly value: string;
    readonly raw: string;
};
/** The cells of one sheet (row number from 1 to the columns from 0 to their cells) and the workbook's sheets */
export interface XlsxCells {
    readonly sheetNames: readonly string[];
    readonly sheetName: string;
    readonly dateSystem: "1900" | "1904";
    readonly cells: ReadonlyMap<number, ReadonlyMap<number, XlsxRawCell>>;
}
export interface ReadXlsxOptions {
    /** Worksheet name or one-based worksheet index. Defaults to the first sheet. */
    sheet?: string | number;
    /** Use the first nonempty worksheet row as column names. Defaults to true. */
    header?: boolean;
    /** Convert cells with recognized date/time number formats to ISO-like strings. Defaults to "iso". */
    dates?: "iso" | "serial";
    /** Maximum worksheet rows accepted. Defaults to 1,048,576; Excel's hard limit is enforced. */
    maxRows?: number;
    /** Maximum parsed cells. Defaults to 10 million. */
    maxCells?: number;
    /** Maximum worksheet columns accepted. Defaults to 16,384; Excel's hard limit is enforced. */
    maxColumns?: number;
    /** Maximum ZIP entries. Defaults to 10,000. */
    maxZipEntries?: number;
    /** Maximum uncompressed size of one ZIP entry. Defaults to 128 MiB. */
    maxEntrySize?: number;
    /** Maximum total uncompressed ZIP size. Defaults to 512 MiB. */
    maxTotalUncompressedSize?: number;
}
export interface XlsxMetadata extends ImportMetadata {
    readonly format: "XLSX";
    readonly sheetName: string;
    readonly sheetPath: string;
    readonly dateSystem: "1900" | "1904";
    readonly sharedStringCount: number;
    readonly sheetCount: number;
    readonly mergedRanges: readonly string[];
}
export interface XlsxDataFrame extends ImportResult<XlsxMetadata> {
    readonly metadata: XlsxMetadata;
}
/**
 * The cells of one sheet of a workbook, typed (the readxl layer's input), or with `sheet: null` only the sheets'
 * names. The limits of {@link ReadXlsxOptions} apply.
 */
export declare function readXlsxCells(inputValue: BinaryBufferInput, options?: Omit<ReadXlsxOptions, "sheet"> & {
    sheet?: string | number | null;
}): XlsxCells;
/**
 * Read a single worksheet from an unencrypted XLSX workbook.
 *
 * ZIP methods 0 (stored) and 8 (deflate) are supported. Deflate uses the
 * the synchronous inflate of src/io/inflate.ts; no ZIP or XML runtime dependency
 * is required.
 */
export declare function readXlsx(inputValue: BinaryBufferInput, options?: ReadXlsxOptions): XlsxDataFrame;
