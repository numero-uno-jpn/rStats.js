/**
 * Throws unless `v` is a sample: not a string (the key of a Map's forEach), an array without arrays in it and without strings that are no numbers. `form` says
 * how the function takes its data.
 */
export declare function checkSample(v: unknown, name: string, form: string): void;
/** Throws when the group labels, one per value, are not given */
export declare function checkLabels(g: unknown, form: string): void;
/** Throws unless `y` is a matrix: an array of rows */
export declare function checkBlocks(y: unknown, fn: string): void;
