/**
 * Throws a TypeError if `options` is a Set, and a RangeError if it has an enumerable key that is not in `keys`, or a key whose value is null where the
 * option's type does not allow null (src/internal/nullableOptions.ts). `undefined` and `null` options, and
 * values that are not objects, are left to the function. A key whose value is `undefined` is still checked. `path` is
 * the key of a nested options object (such as `"control"`), written before the unknown key in the message.
 */
export declare function checkOptions(options: unknown, keys: ReadonlySet<string> | readonly string[], fnName: string, path?: string): void;
/**
 * Whether the arguments of a call are those of a callback, (value, index, array), (value, key, object), a Map's
 * forEach or a Set's (value, value, set), its second argument then not meant for the function
 */
export declare function isCallbackCall(all: ArrayLike<unknown>): boolean;
/**
 * Throws a TypeError for a number, string or boolean given where the options object belongs (1.49.2): R's positional
 * arguments, pnorm(1, 5, 2) or tTest(x, y, "less"), would otherwise be ignored and the defaults used. Where `value` is
 * the second argument of the function, `next` is all its arguments, and a callback is let through: (value, index, array)
 * with array[index] the first argument, so that xs.map(mean) keeps working, and (value, key, object) or the forEach of a Map
 * or a Set with the first argument under that key, as lodash's mapValues(groups, sd) calls it. Else `next` is the argument after
 * `value`, and everything is an error. `examples` are keys for the message, for a number, a string and a boolean; one
 * with a colon is written as it is. `argument` is the name of the argument where the position is not only the options
 * (data in another form of the call).
 *
 * null in the place of the options is no options, {}.
 *
 * A value that is let through comes back as {}, or as undefined with `argument`, which the generated line assigns: the
 * function behaves as without it, and what it passes its arguments on to is not given the value.
 */
export declare function notOptions<T>(value: T, next: unknown, fnName: string, examples: readonly string[], argument?: string): T;
/**
 * Throws a RangeError for a string option outside the values of its type (1.49.2: `{ method: "banana" }` silently took
 * another method). A prefix of one of `prefixes` is let through, for R's partial matching where the function has it.
 * Other values (a number, an array, null) are left to the function.
 */
export declare function checkOptionChoice(options: unknown, key: string, values: readonly string[] | ReadonlySet<string>, fnName: string, prefixes?: readonly string[]): void;
/**
 * The nested options object at `path` (keys joined by dots, as `"family.link"`) of `options`, or `undefined` where a
 * step is not an object (a family given by name) or is an array (a seasonal order given as `[0, 1, 1]`, which the
 * option's type allows besides an object): what checkOptions is called with for a nested object.
 */
export declare function nestedOptions(options: unknown, path: string): unknown;
