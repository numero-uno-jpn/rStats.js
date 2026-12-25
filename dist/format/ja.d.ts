import type { FormatLocale } from "./locale.js";
/**
 * The Japanese words of {@link format} and {@link print}: pass `{ locale: localeJa() }`.
 * Not an R function.
 *
 * @example
 * ```ts
 * format(tTest([5.1, 4.9, 6.2, 5.8], [4.1, 4.5, 5.0, 4.8]), { locale: localeJa() });
 * ```
 *
 * @category Output
 */
export declare function localeJa(): FormatLocale;
