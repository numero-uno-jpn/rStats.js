/**
 * Shared column-oriented result types for the active binary import readers.
 * Text-input types are intentionally excluded while the legacy text parser
 * remains quarantined for independent clean-room replacement.
 */
export type DataValue = string | number | boolean | null;
export interface DataFrame {
    readonly names: string[];
    readonly columns: Record<string, DataValue[]>;
    readonly nrow: number;
    readonly ncol: number;
}
/** Shared variable-level metadata exposed by binary import readers. */
export interface ImportVariableMetadata {
    readonly name: string;
    readonly label?: string | null;
    readonly type?: string | number;
    readonly length?: number;
    readonly width?: number;
    readonly format?: string | null;
    readonly informat?: string | null;
    readonly valueLabels?: Readonly<Record<string, string>>;
    readonly userMissing?: unknown;
}
/** A parser diagnostic that can be surfaced without losing the original metadata. */
export interface ImportDiagnostic {
    readonly code: string;
    readonly message: string;
    readonly severity: "info" | "warning";
    readonly offset?: number;
    readonly section?: string;
    readonly variable?: string;
}
/**
 * Common metadata envelope shared by binary readers. Format-specific metadata
 * remains strongly typed and may add additional fields.
 */
export interface ImportMetadata {
    readonly format: string;
    readonly variables?: readonly ImportVariableMetadata[];
    readonly valueLabels?: Readonly<Record<string, Readonly<Record<string, string>>>>;
    readonly missingValues?: Readonly<Record<string, readonly unknown[]>>;
    readonly diagnostics?: readonly ImportDiagnostic[];
}
/** Common DataFrame + typed format metadata result returned by binary readers. */
export interface ImportResult<Metadata extends ImportMetadata> extends DataFrame {
    readonly metadata: Metadata;
}
