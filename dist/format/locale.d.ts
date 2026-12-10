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
    /** Translations of English strings carried by results (methods, names of estimates and null values) */
    terms: Readonly<Record<string, string>>;
    /** Explanations of the properties a family's layout shows (`{ htest: { pValue: "..." } }`), for `explain: true` */
    explain?: Readonly<Record<string, Readonly<Record<string, string>>>>;
}
export declare const en: FormatLocale;
