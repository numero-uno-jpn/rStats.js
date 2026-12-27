import type { FormatLocale } from "./locale.js";
import type { CohensDResult, AnovaEffectSizeTable } from "../htest/effectSize.js";
/**
 * The citation style used to format statistical results.
 *
 * @category Output
 */
export type ReportStyle = "apa";
/**
 * An explicitly supplied effect-size result; never inferred from the primary test.
 *
 * @category Output
 */
export type ReportEffectSize = CohensDResult | AnovaEffectSizeTable;
/**
 * Options of {@link report}.
 *
 * @category Output
 */
export interface ReportOptions {
    /** APA 7 result wording and number conventions. Default "apa". */
    style?: ReportStyle;
    /** One of the eight bundled locales. Other locale tags use English report wording. Default English. */
    locale?: FormatLocale;
    /** Plain text (default) or Markdown with statistical symbols italicized. */
    as?: "text" | "markdown";
    /** Decimal places for statistics, estimates and confidence limits (1–8; default 2). */
    digits?: number;
    /** Decimal places for exact p-values (2 or 3; default 3). */
    pDigits?: 2 | 3;
    /** Required for MetaResult: choose the common- or random-effects estimate. */
    pooled?: "common" | "random";
    /**
     * An effect-size result explicitly associated by the caller with the primary result. For the summary of a fit with
     * `Error()` strata, an effect-size table of the same fit is matched by its rows' strata (`groups`).
     */
    effectSize?: ReportEffectSize;
    /** Exponentiation of meta-analysis TE and confidence limits. Default auto. */
    exponentiate?: "auto" | "always" | "never";
}
/**
 * Turn a supported statistical result into an APA-style sentence. This function formats stored results only; it never
 * infers an effect size from a test estimate or recomputes a statistic. The summary of a fit with `Error()` strata
 * ({@link aovSummary}) gives the F tests of each stratum, the terms named with their stratum (1.48.0).
 * Not an R function.
 * How to use it: the analysis guide's chapter 12 (docs/guide/12-printing-results.md).
 *
 * @throws RangeError for invalid options or a meta-analysis without an explicit pooled model.
 * @throws TypeError when the result shape is unsupported or lacks the fields needed for a truthful report.
 * @category Output
 * @param result Supported statistical result whose stored values are rendered as an APA-style sentence.
 * @param options Reporting style, locale, numeric precision, pooled model, and effect-scale settings.
 */
export declare function report(result: unknown, options?: ReportOptions): string;
