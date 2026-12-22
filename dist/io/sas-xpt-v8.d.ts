import type { ImportMetadata, ImportResult } from "./types.js";
import type { BinaryBufferInput } from "./binary.js";
export interface SasXptV8VariableMetadata {
    readonly name: string;
    readonly label: string;
    readonly type: "numeric" | "character";
    readonly length: number;
    readonly position: number;
    readonly format: string;
    readonly informat: string;
    readonly formatWidth: number;
    readonly formatDecimals: number;
}
export interface SasXptV8Metadata extends ImportMetadata {
    readonly format: "SAS XPORT V8";
    readonly memberName: string;
    readonly memberLabel: string;
    readonly memberType: string;
    readonly created: string;
    readonly modified: string;
    readonly variables: readonly SasXptV8VariableMetadata[];
    readonly missingValues: Readonly<Record<string, readonly {
        row: number;
        code: string;
    }[]>>;
    /** True when the blanks at the end could also have been all-blank rows and were read as padding */
    readonly rowCountAmbiguous: boolean;
}
export interface SasXptV8DataFrame extends ImportResult<SasXptV8Metadata> {
    readonly metadata: SasXptV8Metadata;
}
export interface ReadXptV8Options {
    /**
     * When the blanks at the end could be padding or all-blank rows: "error" (the default) throws, "fewest" reads them
     * as padding (as haven does) and sets metadata.rowCountAmbiguous.
     */
    ambiguousRows?: "error" | "fewest";
    /** Required only when padded 80-byte records make row count ambiguous. */
    rowCount?: number;
    /** Source character encoding. Defaults to UTF-8. */
    encoding?: string;
    /** Maximum rows accepted. Defaults to 10 million. */
    maxRows?: number;
    /** Maximum columns accepted. Defaults to 100,000. */
    maxColumns?: number;
    /** Maximum input file size in bytes. Defaults to 512 MiB. */
    maxDataBytes?: number;
    /** Maximum allocated cells. Defaults to 10 million. */
    maxCells?: number;
}
/**
 * Read a single-member SAS XPORT V8 transport file, including long names,
 * labels, and format/informat descriptions. See specs/sas-xpt-v8.md.
 */
export declare function readXptV8(inputValue: BinaryBufferInput, options?: ReadXptV8Options): SasXptV8DataFrame;
