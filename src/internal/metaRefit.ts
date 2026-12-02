// The refits of a meta-analysis on a subset of its studies, kept for the fits that are not pooled by the inverse
// variance alone (metabin and metainc with Mantel-Haenszel, metabin with Peto): metacum and metainf pool each step with
// the fit's own method, as meta does (1.34.0, experiments/check134-meta2-log.md, a). The map is shared by every copy
// of the library on a page (sharedWeakMap), and a refit does not pass its warnings to the handler (unreported, in the
// function that registers it).
//
// Written for rStats.js (no ported code).

import type { MetaCommonOptions, MetaResult } from "../meta/metagen.js";
import { sharedWeakMap } from "./sharedWeakMap.js";

/** The fit of the same meta-analysis to the given study rows (0-based), with the given options over the fit's own */
export type MetaRefit = (rows: readonly number[], options: MetaCommonOptions) => MetaResult;

/** The refit of each such meta-analysis result */
export const META_REFITS = /* @__PURE__ */ sharedWeakMap<object, MetaRefit>("metaRefit");
