import type { FormatLocale } from "./locale.js";
/**
 * The Spanish words of {@link format} and {@link print}: pass `{ locale: localeEs() }`. Machine-translated and
 * checked against jamovi's translation; a word it lacks is taken from English.
 * Not an R function.
 *
 * @example
 * ```ts
 * format(tTest([5.1, 4.9, 6.2, 5.8], [4.1, 4.5, 5.0, 4.8]), { locale: localeEs() });
 * ```
 *
 * @category Output
 */
export declare function localeEs(): FormatLocale;
