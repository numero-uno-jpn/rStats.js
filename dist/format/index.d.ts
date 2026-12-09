import type { Block } from "./ir.js";
import { type FormatLocale } from "./locale.js";
export type { Block, Text } from "./ir.js";
export type { FormatLocale } from "./locale.js";
export { localeJa } from "./ja.js";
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
    /** Significant digits of numbers. Default `4`. */
    digits?: number;
    /** Show long vectors and nested objects too. Default `false` (they are listed by name). */
    full?: boolean;
    /** Add explanations of what is shown (where the locale has them). Default `false`. */
    explain?: boolean;
}
/**
 * The language-neutral blocks of a result (headings, lines, fields, tables), for a renderer of your own.
 * Not an R function.
 *
 * @category Output
 */
export declare function toBlocks(x: unknown, options?: FormatOptions): Block[];
/**
 * A result as readable text: a test as R prints it, a fitted model with its coefficient table, any other object field
 * by field.
 * Not an R function. It gives what print gives in R, as easily, without the exact layout.
 *
 * @example
 * ```ts
 * format(tTest([5.1, 4.9, 6.2, 5.8], [4.1, 4.5, 5.0, 4.8]));
 * format(tTest([5.1, 4.9, 6.2, 5.8], [4.1, 4.5, 5.0, 4.8]), { locale: localeJa() });
 * ```
 *
 * @category Output
 */
export declare function format(x: unknown, options?: FormatOptions): string;
/**
 * Writes {@link format}'s text to the console, then the hints for the programmer in English (the properties not
 * shown and how to show them), which are not part of the text.
 * Not an R function. It is the counterpart of print in R.
 *
 * @category Output
 */
export declare function print(x: unknown, options?: FormatOptions): void;
