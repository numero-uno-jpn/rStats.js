/** Shared effect-measure labels and transforms for format() and report(). */
export type ExponentiateMode = "auto" | "always" | "never";
/** Effect measures whose stored TE is on a logarithmic ratio scale. */
export declare const RATIO_MEASURES: ReadonlySet<string>;
/** Known non-ratio measures that may be explicitly exponentiated with mode "always". */
export declare const KNOWN_NON_RATIO_MEASURES: ReadonlySet<string>;
/** Whether TE and its confidence limits should be exponentiated for this summary measure. */
export declare function shouldExponentiate(sm: string | undefined, mode: ExponentiateMode): boolean;
/** Display label matching the selected transform, including the explicit unknown-measure fallback. */
export declare function exponentiatedMeasureLabel(sm: string | undefined, mode: ExponentiateMode): string;
