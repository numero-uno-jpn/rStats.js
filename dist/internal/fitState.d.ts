/**
 * The names of the fields of results that hold the state later functions need (plain data, see above). format()
 * does not show them: they are for the functions, not the reader, and the text of a result is as it was when they
 * were kept out of the result. Each name is used for such a field only (no result has a field of the name for
 * anything else).
 */
export declare const STATE_FIELDS: ReadonlySet<string>;
/** A shallow copy of a plain object without the fields of STATE_FIELDS (the object itself when it has none) */
export declare function withoutStateFields<T extends object>(x: T): T;
/**
 * Keeps `value` with `target` under `name` (not enumerable; replaces an earlier value). An object that cannot take a
 * property (frozen or sealed by the caller) keeps nothing: what it would keep is then computed again, or its absence
 * is the error of a copy
 */
export declare function attachState<T>(target: object, name: string, value: T): void;
/** The value kept with `target` under `name`, if any */
export declare function stateOf<T>(target: object, name: string): T | undefined;
