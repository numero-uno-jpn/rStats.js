/** The kind of a fit that is not an lm or aov fit, or undefined */
export declare function fitKind(fit: unknown): string | undefined;
/** ", not a coxph fit" (empty where the kind is not known) */
export declare const notKind: (kind: string | undefined) => string;
/** Throws where `fit` is of a known kind that `fn` does not take (anything else is left to the function itself) */
export declare function requireKind(fn: string, fit: unknown, ...allowed: readonly string[]): void;
