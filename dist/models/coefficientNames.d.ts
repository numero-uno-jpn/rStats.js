/**
 * The names of a model's coefficients made distinct. A factor `g` with a level "2" and a column `g2` both give a column
 * `g2` (R keeps the two names); results that hold the coefficients in an object by name would lose one of them. The
 * second and later columns of a name become `g2.1`, `g2.2`, ... (R's `make.unique`), with a warning. Names without a
 * repeat are returned as they are. The columns of a design are matched by their position, never by these names.
 */
export declare function distinctNames(names: readonly string[], warnings: string[]): string[];
