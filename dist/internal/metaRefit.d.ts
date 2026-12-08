import type { MetaCommonOptions, MetaResult } from "../meta/metagen.js";
/** The fit of the same meta-analysis to the given study rows (0-based), with the given options over the fit's own */
export type MetaRefit = (rows: readonly number[], options: MetaCommonOptions) => MetaResult;
/** The refit of each such meta-analysis result */
export declare const META_REFITS: WeakMap<object, MetaRefit>;
