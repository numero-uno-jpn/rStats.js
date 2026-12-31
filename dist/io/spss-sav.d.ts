import type { BinaryBufferInput } from "./binary.js";
import type { ImportMetadata, ImportResult } from "./types.js";
export interface SpssSavVariableSetMetadata {
    readonly name: string;
    readonly variables: readonly string[];
}
export interface SpssSavMultipleResponseSetMetadata {
    readonly name: string;
    readonly kind: "multiple-category" | "multiple-dichotomy";
    readonly categoryLabels: "variable-labels" | "counted-values" | null;
    readonly labelSource: "value-label" | "variable-label" | null;
    readonly countedValue: string | null;
    readonly label: string | null;
    readonly variables: readonly string[];
}
export interface SpssSavVariableDisplayMetadata {
    readonly measure: "unknown" | "nominal" | "ordinal" | "scale";
    readonly width: number | null;
    readonly alignment: "left" | "right" | "center";
}
export interface SpssSavVariableMetadata {
    readonly name: string;
    readonly shortName: string;
    readonly label: string;
    readonly type: "numeric" | "string";
    readonly width: number;
    readonly segments: number;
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
        readonly values: readonly (number | string | null)[];
    } | null;
    readonly valueLabels: Readonly<Record<string, string>>;
    /** The value labels in the file's order, with numeric values as numbers (the labels of system-missing left out) */
    readonly valueLabelList: readonly {
        readonly value: number | string;
        readonly label: string;
    }[];
    readonly display: SpssSavVariableDisplayMetadata | null;
}
export interface SpssSavMetadata extends ImportMetadata {
    readonly format: "SPSS SAV";
    readonly extraProductInfo: string | null;
    readonly dataFileAttributes: string | null;
    readonly variableAttributes: readonly string[];
    readonly variableSets: readonly SpssSavVariableSetMetadata[];
    readonly multipleResponseSets: readonly SpssSavMultipleResponseSetMetadata[];
    readonly formatVersion: "2" | "3";
    readonly fileLabel: string;
    readonly creationDate: string;
    readonly creationTime: string;
    readonly compression: "none" | "rows" | "zsav";
    readonly byteOrder: "little" | "big";
    readonly encoding: string;
    /** Whether the file declares its encoding (a character encoding record or a known code page) */
    readonly encodingDeclared: boolean;
    /** Whether the file declares UTF-8 (whatever encoding it was read in) */
    readonly declaresUtf8: boolean;
    /**
     * Whether the file only says "7-bit ASCII" or "8-bit ASCII" (codes 2 and 3, or an encoding record that names ASCII):
     * no code page, whatever the strings are
     */
    readonly encodingUnspecific: boolean;
    readonly floatingPointRepresentation: "IEEE" | "IBM" | "VAX D";
    readonly variables: readonly SpssSavVariableMetadata[];
}
export interface SpssSavDataFrame extends ImportResult<SpssSavMetadata> {
    readonly metadata: SpssSavMetadata;
}
export interface ReadSpssSavOptions {
    /** Source character encoding. Defaults to the file's declared encoding or UTF-8. */
    encoding?: string;
    /** Keep the values that are user-defined missing values (haven's user_na = TRUE); by default they are null. */
    keepUserMissing?: boolean;
    /** Maximum rows accepted. Defaults to 10 million. */
    maxRows?: number;
    /** Maximum columns accepted. Defaults to 100,000 (also the reader hard limit). */
    maxColumns?: number;
    /** Maximum decompressed row length in bytes. Defaults to 64 MiB. */
    maxRowLength?: number;
    /** Maximum allocated cells. Defaults to 10 million. */
    maxCells?: number;
    /** Maximum input/decompressed data size in bytes. Defaults to 512 MiB. */
    maxDataBytes?: number;
    /** Maximum decompressed ZSAV block size. Defaults to 64 MiB. */
    maxZsavBlockSize?: number;
    /** Maximum total decompressed ZSAV data size. Defaults to 512 MiB. */
    maxZsavTotalSize?: number;
}
/**
 * Read a standard SPSS .sav or .zsav file from browser-compatible in-memory bytes.
 *
 * Supports numeric and fixed/very-long string variables, extended long-string
 * value labels and missing values, variable/value labels, uncompressed rows,
 * byte-compressed rows, and ZSAV block compression.
 */
export declare function readSpssSav(inputValue: BinaryBufferInput, options?: ReadSpssSavOptions): SpssSavDataFrame;
