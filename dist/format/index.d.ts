import type { Block, Text } from "./ir.js";
import { type FormatLocale } from "./locale.js";
export type { Block, Text } from "./ir.js";
export type { FormatLocale } from "./locale.js";
export { localeJa } from "./ja.js";
export { localeEn } from "./locale.js";
export { report, type ReportOptions, type ReportStyle, type ReportEffectSize } from "./report.js";
/** Translates a complete warning from the built-in catalogue; unknown text is returned unchanged.
 * Not an R function.
 * How to use it: the analysis guide's chapter 12 (docs/guide/12-printing-results.md).
 *
 * @param message The original English warning.
 * @param locale The locale whose translation is requested. Defaults to English.
 * @returns The translated warning, or the original message when it is not catalogued.
 * @category Output
 */
export declare function translateWarning(message: string, locale?: FormatLocale): string;
/**
 * Options of {@link format} and {@link print}.
 *
 * @category Output
 */
export interface FormatOptions {
    /** The words to use: English by default, `localeJa()`, or a locale of your own. */
    locale?: FormatLocale;
    /** `"text"` (default, for a console or a `<pre>`) or `"markdown"`. */
    as?: "text" | "markdown";
    /** Significant digits of numbers: a whole number from 1 to 22 (as R's print). Default `4`. */
    digits?: number;
    /** Show long vectors and nested objects too. Default `false` (they are listed by name). */
    full?: boolean;
    /** Add explanations of what is shown (where the locale has them). Default `false`. */
    explain?: boolean;
    /**
     * Meta-analysis effect scale: auto exponentiates known ratio measures only; always exponentiates all TE and CI; never
     * keeps the original scale. Default auto. It applies to meta's results, metacum, metainf, subgroups, trimfill and (from
     * 1.48.0) netmeta and netsplit (whose estimates and limits it exponentiates; see `netleague`'s own `exponentiate` for
     * the league table); "always" or "never" for any other result (metareg, metabias, a test, a model) is a RangeError
     * (1.48.0; before, it was ignored).
     */
    exponentiate?: "auto" | "always" | "never";
    /** @deprecated Alias for `exponentiate`: `true` means `"auto"`, `false` means `"never"` (an error for a result that does not use it, as `"never"`). Cannot be combined with `exponentiate`. */
    backtransf?: boolean;
}
/**
 * The blocks of a result (headings, lines, fields, tables and lists), for a renderer of your own. Warning-list items are translated when a locale is supplied.
 * Not an R function.
 * How to use it and how its text differs from R's print: the analysis guide's chapter 12 (docs/guide/12-printing-results.md).
 *
 * @category Output
 * @param x Statistical result or other value to convert into structured output blocks.
 * @param options Text, locale, detail, and effect-scale settings for the blocks.
 */
export declare function toBlocks(x: unknown, options?: FormatOptions): Block[];
/**
 * A result as readable text: a test as R prints it, a fitted model with its coefficient table, any other object field
 * by field.
 * Not an R function. It gives what print gives in R, as easily, without the exact layout.
 * How to use it and how its text differs from R's print: the analysis guide's chapter 12 (docs/guide/12-printing-results.md).
 *
 * @example
 * ```ts
 * format(tTest([5.1, 4.9, 6.2, 5.8], [4.1, 4.5, 5.0, 4.8]));
 * format(tTest([5.1, 4.9, 6.2, 5.8], [4.1, 4.5, 5.0, 4.8]), { locale: localeJa() });
 * ```
 *
 * @category Output
 * @param x Statistical result or other value to render as readable text.
 * @param options Output format, locale, numeric precision, detail, and effect-scale settings.
 */
export declare function format(x: unknown, options?: FormatOptions): string;
/**
 * Writes {@link format}'s text to the console, then the hints for the programmer in English (the properties not
 * shown and how to show them), which are not part of the text.
 * Not an R function. It is the counterpart of print in R.
 * How to use it and how its text differs from R's print: the analysis guide's chapter 12 (docs/guide/12-printing-results.md).
 *
 * @category Output
 * @param x Statistical result or other value to print.
 * @param options Output format, locale, numeric precision, detail, and effect-scale settings.
 */
export declare function print(x: unknown, options?: FormatOptions): void;
/**
 * A text of {@link toBlocks}' blocks in the words of a locale, as {@link format} writes it: a label, a term, a message
 * with its parameters, a join or an explanation looked up in the locale, and a word the locale lacks taken from English.
 * Not an R function. With {@link toBlocks}, it is what a renderer of one's own (HTML, a spreadsheet) needs.
 *
 * @param text A text of a block (a string, `{ label }`, `{ term }`, `{ msg, params }`, `{ join, sep }` or `{ explain, family }`).
 * @param locale The words: `localeJa()`, a locale of `/locales` or one's own. Default English ({@link localeEn}).
 * @returns The text in words.
 * @throws TypeError if `locale` is not a locale object.
 *
 * @example
 * ```ts
 * const blocks = toBlocks(tTest([5.1, 4.9, 6.2, 5.8], [4.1, 4.5, 5.0, 4.8]));
 * resolveText(blocks[0].type === "title" ? blocks[0].text : "", localeJa()); // "Welch の 2 標本 t 検定"
 * resolveText({ label: "pValue" }); // "p-value"
 * ```
 *
 * @category Output
 */
export declare function resolveText(text: Text, locale?: FormatLocale): string;
