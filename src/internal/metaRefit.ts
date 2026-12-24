// The refits of a meta-analysis on a subset of its studies, for the fits that are not pooled by the inverse variance
// alone (metabin and metainc with Mantel-Haenszel, metabin with Peto, metapropGlmm): metacum and metainf pool each step with the
// fit's own method, as meta does (1.34.0, experiments/check134-meta2-log.md, a). The result keeps what the refit is
// made of (its field `refitInputs`: the function's name, the tables and the options, plain data), and metaextra.ts
// refits from it; a refit does not pass its warnings to the handler (unreported).
//
// Written for rStats.js (no ported code).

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
