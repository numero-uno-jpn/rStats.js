import type { BinaryBufferInput } from "./binary.js";
/** How a column is stored in the file */
export type DtaStorage = "byte" | "int" | "long" | "float" | "double" | "str" | "strL" | "alias";
/** A variable of a .dta file, as the descriptors and the variable labels give it */
export interface DtaVariable {
    readonly name: string;
    readonly label: string;
    readonly format: string;
    readonly storage: DtaStorage;
    /** The width of a str# column (#); 0 for the others */
    readonly width: number;
    /** The name of its value-label table ("" for none) */
    readonly valueLabelName: string;
}
/** One entry of a value-label table: a value (or an extended missing value, by its letter) and its label */
export interface DtaValueLabel {
    readonly value: number | null;
    /** "a" to "z" for a label of .a to .z */
    readonly tag?: string;
    readonly label: string;
}
/** A .dta file read */
export interface DtaFile {
    /** The format: 104 to 121 */
    readonly release: number;
    readonly littleEndian: boolean;
    readonly nvar: number;
    readonly nobs: number;
    /** The dataset label ("" for none) */
    readonly label: string;
    readonly variables: readonly DtaVariable[];
    /** One array per variable: numbers, strings, null for a missing value */
    readonly columns: readonly (number | string | null)[][];
    /** One array per variable when it has an extended missing value (.a to .z: the letter), else null */
    readonly tags: readonly ((string | null)[] | null)[];
    /** The value-label tables by name, their entries in the file's order */
    readonly valueLabels: ReadonlyMap<string, readonly DtaValueLabel[]>;
    /** Whether the file declares its strings' encoding (UTF-8, from format 118 on) */
    readonly encodingDeclared: boolean;
    /** Warnings (an alias variable, whose values are in another frame) */
    readonly warnings: readonly string[];
}
/** Options of the reader */
export interface DtaReadOptions {
    /** TextDecoder's label for the strings; default UTF-8 from format 118 on, else windows-1252 */
    readonly encoding?: string;
}
/**
 * A %tC value (milliseconds since 1960-01-01 counting the leap seconds of UTC) as a %tc value (milliseconds of
 * 86,400 seconds a day): the leap seconds inserted before it taken out. A value inside a leap second (23:59:60) is
 * read as the start of the next day. Stata's own example: 1,579,598,146,120 (%tC) is 1,579,598,122,120 (%tc).
 */
export declare function tCToTc(ms: number): number;
/**
 * Reads a .dta file. Errors: a file that is not one, a format Stata never released or that cannot be compared
 * (102, 103), a truncated or malformed file.
 */
export declare function readStataDta(input: BinaryBufferInput, options?: DtaReadOptions): DtaFile;
