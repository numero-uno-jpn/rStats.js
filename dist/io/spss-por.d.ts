/**
 * Standalone SPSS Portable reader. Selected format grammar and portable
 * translation tables are adapted from MIT-licensed ReadStat components; see
 * THIRD_PARTY_NOTICES.md for the pinned upstream files and required notice.
 */
import type { BinaryBufferInput } from "./binary.js";
import type { ImportMetadata, ImportResult } from "./types.js";
export interface ReadSpssPorOptions {
    /** Keep the values that are user-defined missing values (haven's user_na = TRUE); by default they are null. */
    keepUserMissing?: boolean;
    /** Maximum rows accepted. Defaults to 10 million. */
    maxRows?: number;
    /** Maximum columns accepted. Defaults to 100,000. */
    maxColumns?: number;
    /** Maximum encoded string byte length. Defaults to 20,000 bytes. */
    maxStringLength?: number;
    /** Maximum input file size in bytes. Defaults to 512 MiB. */
    maxDataBytes?: number;
    /** Maximum allocated cells. Defaults to 10 million. */
    maxCells?: number;
}
export interface SpssPorVariableMetadata {
    readonly name: string;
    readonly label: string;
    readonly type: "numeric" | "string";
    readonly width: number;
    readonly printFormat: {
        readonly type: number;
        readonly width: number;
        readonly decimals: number;
    };
    readonly writeFormat: {
        readonly type: number;
        readonly width: number;
        readonly decimals: number;
    };
    readonly userMissing: {
        readonly kind: "discrete" | "range";
        readonly values: readonly (number | string)[];
    } | null;
    readonly valueLabels: Readonly<Record<string, string>>;
    /** The value labels in the file's order, with numeric values as numbers */
    readonly valueLabelList: readonly {
        readonly value: number | string;
        readonly label: string;
    }[];
}
export interface SpssPorMetadata extends ImportMetadata {
    readonly format: "SPSS POR";
    readonly formatVersion: number;
    readonly fileLabel: string;
    readonly creationDate: string;
    readonly creationTime: string;
    readonly caseWeight: string | null;
    readonly base30Precision: number;
    readonly notes: readonly string[];
    readonly variables: readonly SpssPorVariableMetadata[];
}
export interface SpssPorDataFrame extends ImportResult<SpssPorMetadata> {
    readonly metadata: SpssPorMetadata;
}
/** Read an SPSS Portable (.por) file. This is an independent parser, not a SAV wrapper. */
export declare function readSpssPor(inputValue: BinaryBufferInput, options?: ReadSpssPorOptions): SpssPorDataFrame;
