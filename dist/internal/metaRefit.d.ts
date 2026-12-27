import type { MetaCommonOptions } from "../meta/metagen.js";
/**
 * What a Mantel-Haenszel or Peto meta-analysis is refitted from on a subset of its studies (the field `refitInputs` of
 * the results of `metabin` and `metainc`).
 *
 * @category Meta-analysis
 */
export interface MetaRefitInputs {
    /** The function that made the fit. */
    fn: "metabin" | "metainc" | "metapropGlmm";
    /** Its arrays as given (metabin: e1, n1, e2, n2; metainc: e1, t1, e2, t2; metapropGlmm: event, n). */
    data: number[][];
    /** Its options as given. */
    options: MetaCommonOptions & Record<string, unknown>;
}
