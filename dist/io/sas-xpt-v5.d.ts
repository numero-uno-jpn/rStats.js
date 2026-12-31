import type { ImportMetadata, ImportResult } from "./types.js";
import type { BinaryBufferInput } from "./binary.js";
export interface SasXptV5VariableMetadata {
    readonly name: string;
    readonly label: string;
    readonly type: "numeric" | "character";
    readonly length: number;
    readonly position: number;
    readonly format: string;
    readonly formatWidth: number;
    readonly formatDecimals: number;
}
export interface SasXptV5Metadata extends ImportMetadata {
    readonly format: "SAS XPORT V5";
    readonly memberName: string;
    readonly memberLabel: string;
    readonly memberType: string;
    readonly created: string;
    readonly modified: string;
    readonly variables: readonly SasXptV5VariableMetadata[];
    readonly missingValues: Readonly<Record<string, readonly {
        row: number;
        code: string;
    }[]>>;
    /** True when the blanks at the end could also have been all-blank rows and were read as padding */
    readonly rowCountAmbiguous: boolean;
}
export interface SasXptV5DataFrame extends ImportResult<SasXptV5Metadata> {
    readonly metadata: SasXptV5Metadata;
}
export interface ReadXptV5Options {
    /**
     * When the blanks at the end could be padding or all-blank rows: "error" (the default) throws, "fewest" reads them
     * as padding (as haven does) and sets metadata.rowCountAmbiguous.
     */
    ambiguousRows?: "error" | "fewest";
    /** Required only when the padded final 80-byte record makes row count ambiguous. */
    rowCount?: number;
    /** Source character encoding. Defaults to UTF-8; SAS XPORT files may use a session-specific Windows encoding. */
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
/** The offset of the next member's header record from `start` on (an 80-byte record boundary), else the file's end */
export declare function nextMember(input: Uint8Array, start: number): number;
/**
 * Read a single-member, uncompressed SAS XPORT V5 transport file.
 *
 * V5 stores data in 80-byte records and pads the final record with ASCII
 * blanks. Because the format does not encode a definitive observation count,
 * rowCount may be required when padding could also represent complete blank
 * observations. See specs/sas-xpt-v5.md.
 */
export declare function readXptV5(inputValue: BinaryBufferInput, options?: ReadXptV5Options): SasXptV5DataFrame;
