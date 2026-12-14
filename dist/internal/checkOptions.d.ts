/**
 * Throws a RangeError if `options` has an enumerable key that is not in `keys`, or a key whose value is null where the
 * option's type does not allow null (src/internal/nullableOptions.ts). `undefined` and `null` options, and
 * values that are not objects, are left to the function. A key whose value is `undefined` is still checked. `path` is
 * the key of a nested options object (such as `"control"`), written before the unknown key in the message.
 */
export declare function checkOptions(options: unknown, keys: ReadonlySet<string> | readonly string[], fnName: string, path?: string): void;
/**
 * The nested options object at `path` (keys joined by dots, as `"family.link"`) of `options`, or `undefined` where a
 * step is not an object (a family given by name) or is an array (a seasonal order given as `[0, 1, 1]`, which the
 * option's type allows besides an object): what checkOptions is called with for a nested object.
 */
export declare function nestedOptions(options: unknown, path: string): unknown;
