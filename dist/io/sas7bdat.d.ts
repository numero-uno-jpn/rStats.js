/**
 * SAS7BDAT reader. The page/subheader state machine and the format constants are adapted from MIT-licensed ReadStat
 * (commit 0fc1b47: src/sas/readstat_sas7bdat_read.c, readstat_sas.c, readstat_sas.h); see THIRD_PARTY_NOTICES.md
 * (ReadStat) for the pinned upstream files and the required notice.
 */
import type { BinaryBufferInput } from "./binary.js";
import type { ImportMetadata, ImportResult } from "./types.js";
/**
 * SAS7BDAT reader. The page/subheader state machine is adapted from the
 * MIT-licensed ReadStat reader; see THIRD_PARTY_NOTICES.md for the pinned
 * upstream files and required notice.
 */
export interface ReadSas7bdatOptions {
    /** Source character encoding. Defaults to the file's declared encoding or UTF-8. */
    encoding?: string;
    /** Maximum rows accepted. Defaults to 10 million. */
    maxRows?: number;
    /** Maximum columns accepted. Defaults to 100,000 (also the reader hard limit). */
    maxColumns?: number;
    /** Maximum pages accepted. Defaults to 1 million. */
    maxPages?: number;
    /** Maximum page size in bytes. Defaults to 16 MiB; must be at least 1 KiB. */
    maxPageSize?: number;
    /** Maximum input/data size in bytes. Defaults to 512 MiB. */
    maxDataBytes?: number;
}
export interface Sas7bdatVariableMetadata {
    readonly name: string;
    readonly label: string;
    readonly type: "numeric" | "string";
    readonly width: number;
    readonly format: string;
    readonly informat: string;
}
export interface Sas7bdatMetadata extends ImportMetadata {
    readonly format: "SAS7BDAT";
    readonly tableName: string;
    readonly fileLabel: string;
    readonly encoding: string;
    /** Whether the file declares its encoding (its character set code is not 0) */
    readonly encodingDeclared: boolean;
    /** Whether the file declares UTF-8 (whatever encoding it was read in) */
    readonly declaresUtf8: boolean;
    readonly byteOrder: "little" | "big";
    readonly bitness: 32 | 64;
    readonly compression: "none" | "RLE" | "RDC";
    readonly declaredRows: number;
    readonly deletedRows: number;
    readonly variables: readonly Sas7bdatVariableMetadata[];
}
export interface Sas7bdatDataFrame extends ImportResult<Sas7bdatMetadata> {
    readonly metadata: Sas7bdatMetadata;
}
/** Read a SAS7BDAT data set from an ArrayBuffer or typed-array view. */
export declare function readSas7bdat(input: BinaryBufferInput, options?: ReadSas7bdatOptions): Sas7bdatDataFrame;
