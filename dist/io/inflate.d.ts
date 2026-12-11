/** Where the error is reported: the reader's format and section, and the offset of the compressed data in the file */
export interface InflateContext {
    readonly format: string;
    readonly section: string;
    readonly offset?: number;
}
/** Options of {@link inflateRaw} and {@link inflateZlib} */
export interface InflateOptions {
    /** The exact size of the output, when the container declares it (ZIP entries, ZSAV blocks); a mismatch is an error */
    readonly expectedSize?: number;
    /** The largest output accepted */
    readonly maxSize: number;
}
/** Raw DEFLATE data (RFC 1951), as in a ZIP entry of method 8 */
export declare function inflateRaw(input: Uint8Array, options: InflateOptions, ctx: InflateContext): Uint8Array;
/** zlib data (RFC 1950): a two-byte header, DEFLATE data and the Adler-32 checksum of the output, which is checked */
export declare function inflateZlib(input: Uint8Array, options: InflateOptions, ctx: InflateContext): Uint8Array;
