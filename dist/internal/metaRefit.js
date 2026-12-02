// The refits of a meta-analysis on a subset of its studies, kept for the fits that are not pooled by the inverse
// variance alone (metabin and metainc with Mantel-Haenszel, metabin with Peto): metacum and metainf pool each step with
// the fit's own method, as meta does (1.34.0, experiments/check134-meta2-log.md, a). The map is shared by every copy
// of the library on a page (sharedWeakMap), and a refit does not pass its warnings to the handler (unreported, in the
// function that registers it).
//
// Written for rStats.js (no ported code).
import { sharedWeakMap } from "./sharedWeakMap.js";
/** The refit of each such meta-analysis result */
export const META_REFITS = /* @__PURE__ */ sharedWeakMap("metaRefit");
