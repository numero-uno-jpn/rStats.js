/**
 * The words of one language for format() and print().
 *
 * @category Output
 */
export interface FormatLocale {
    /** The language's tag (BCP 47), e.g. `"en"`, `"ja"` */
    tag: string;
    /** Labels of result properties by their names (`pValue` -> `"p-value"`) */
    labels: Readonly<Record<string, string>>;
    /** Messages with `{name}` placeholders */
    messages: Readonly<Record<string, string>>;
    /**
     * Translations of English strings carried by results (methods, names of estimates and null values). A key may have
     * placeholders in braces for the parts R builds from the data (`"mean in group {a}": "群 {a} の平均"`): the text
     * they match is kept as it is.
     */
    terms: Readonly<Record<string, string>>;
    /** Explanations of the properties a family's layout shows (`{ htest: { pValue: "..." } }`), for `explain: true` */
    explain?: Readonly<Record<string, Readonly<Record<string, string>>>>;
}
export declare const en: FormatLocale;
/**
 * The English words of {@link format} and {@link print} (their default): for a renderer of one's own with
 * {@link toBlocks} and {@link resolveText}, or as the start of a locale of one's own.
 * Not an R function.
 *
 * @example
 * ```ts
 * localeEn().labels.pValue; // "p-value"
 * ```
 *
 * @category Output
 */
export declare function localeEn(): FormatLocale;
