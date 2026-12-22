// The `control` option of lmer and glmer (1.48.0): lme4's lmerControl() and glmerControl() as a plain object. The
// checking options change what a fit stops on, warns or tells about; the singular-fit check's action and tolerance
// change its message. The options of lme4's optimiser (its choice, its stopping rules and its convergence checks) are
// accepted and have no effect: rStats.js computes the exact optimum with its own minimiser, whichever optimiser is
// named, and does not give lme4's convergence warnings (D0542).
//
// Written for rStats.js (no ported code) from lme4's help page of lmerControl (experiments/w148/b3/08-control-help.txt)
// and its outputs (experiments/w148/b3/09-control-checks.txt, 10-control-checks2.txt).

/**
 * The action of a check of lme4's control: R's values.
 *
 * @category Mixed models
 */
export type MixedCheckAction = "ignore" | "warning" | "message" | "stop";

/**
 * lme4's lmerControl() and glmerControl() as an object (the option `control` of {@link lmer} and {@link glmer}), with
 * R's names. Unknown keys and values are errors.
 *
 * The checks: `check.nlev.gtr.1` ("stop" default, "warning", "ignore"), `check.nobs.vs.nlev` ("stop" default,
 * "warning", "message", "ignore"; as in lme4, "message" gives no message), `check.nobs.vs.nRE` ("stop" default,
 * "warning", "ignore"), `check.nlev.gtreq.5` ("ignore" default, "warning", "stop"), `check.nobs.vs.rankZ` ("ignore"
 * default, "warning", "stop", "warningSmall", "stopSmall": rank(Z) by a pivoted QR, the Small forms only when Z has
 * fewer than 1e6 elements), `check.rankX` ("message+drop.cols" default, "silent.drop.cols", "warn+drop.cols",
 * "stop.deficient", "ignore": no columns dropped, an error if X is rank deficient), `check.scaleX` ("warning" default,
 * "stop", "silent.rescale", "message+rescale", "warn+rescale", "ignore": the fit is the same, only the warning or
 * error changes; as in lme4, "message+rescale" gives no message), `check.conv.singular` (an action, default "message",
 * or `{ action, tol }`: the singular-fit message, a diagonal element of θ below `tol`, default 1e-4), glmer's
 * `check.response.not.const` ("stop" default, "warning", "ignore") and `check.formula.LHS` ("stop" only).
 *
 * Accepted with no effect (lme4's optimiser): `optimizer` (lme4's names: "nloptwrap", "bobyqa", "Nelder_Mead",
 * "nlminbwrap", "optimx"; one, or two for glmer; `null`, lme4's "no optimisation", is an error), `restart_edge`,
 * `boundary.tol`, `calc.derivs`, `use.last.params`, `sparseX`, `standardize.X`, `autoscale`, `check.conv.grad`,
 * `check.conv.hess`, `check.conv.nobsmax`, `check.conv.nparmax`, `optCtrl`, `mod.type`, and glmer's `tolPwrss`,
 * `compDev` and `nAGQ0initStep`.
 *
 * @category Mixed models
 */
export interface MixedControl {
  optimizer?: string | readonly string[] | null;
  restart_edge?: boolean;
  "boundary.tol"?: number;
  "calc.derivs"?: boolean | null;
  "use.last.params"?: boolean;
  sparseX?: boolean;
  "standardize.X"?: boolean;
  autoscale?: boolean | null;
  "check.nobs.vs.rankZ"?: "ignore" | "warning" | "stop" | "warningSmall" | "stopSmall";
  "check.nobs.vs.nlev"?: "ignore" | "warning" | "message" | "stop";
  "check.nlev.gtreq.5"?: "ignore" | "warning" | "stop";
  "check.nlev.gtr.1"?: "ignore" | "warning" | "stop";
  "check.nobs.vs.nRE"?: "ignore" | "warning" | "stop";
  "check.rankX"?: "message+drop.cols" | "silent.drop.cols" | "warn+drop.cols" | "stop.deficient" | "ignore";
  "check.scaleX"?: "warning" | "stop" | "silent.rescale" | "message+rescale" | "warn+rescale" | "ignore";
  "check.formula.LHS"?: "stop";
  "check.conv.nobsmax"?: number;
  "check.conv.nparmax"?: number;
  "check.conv.grad"?: unknown;
  "check.conv.hess"?: unknown;
  "check.conv.singular"?: MixedCheckAction | { action?: MixedCheckAction; tol?: number };
  optCtrl?: Record<string, unknown>;
  "mod.type"?: "lmer" | "glmer";
  tolPwrss?: number;
  compDev?: boolean;
  nAGQ0initStep?: boolean;
  "check.response.not.const"?: "ignore" | "warning" | "stop";
}

/** The checks of the model's structure that the control sets (internal; src/models/mixedStructure.ts) */
export interface StructureChecks {
  nlevGtr1: "ignore" | "warning" | "stop";
  nobsVsNlev: "ignore" | "warning" | "message" | "stop";
  nobsVsNRE: "ignore" | "warning" | "stop";
  nlevGtreq5: "ignore" | "warning" | "stop";
  nobsVsRankZ: "ignore" | "warning" | "stop" | "warningSmall" | "stopSmall";
  rankX: "message+drop.cols" | "silent.drop.cols" | "warn+drop.cols" | "stop.deficient" | "ignore";
  scaleX: "warning" | "stop" | "silent.rescale" | "message+rescale" | "warn+rescale" | "ignore";
}

/** What a fit takes from its control (internal) */
export interface ControlSettings {
  checks: StructureChecks;
  singular: { action: MixedCheckAction; tol: number };
  responseNotConst: "ignore" | "warning" | "stop";
}

export const DEFAULT_CHECKS: StructureChecks = {
  nlevGtr1: "stop",
  nobsVsNlev: "stop",
  nobsVsNRE: "stop",
  nlevGtreq5: "ignore",
  nobsVsRankZ: "ignore",
  rankX: "message+drop.cols",
  scaleX: "warning",
};

const OPTIMIZERS = ["nloptwrap", "bobyqa", "Nelder_Mead", "nlminbwrap", "optimx"];
const COMMON_KEYS = [
  "optimizer", "restart_edge", "boundary.tol", "calc.derivs", "use.last.params", "sparseX", "standardize.X", "autoscale",
  "check.nobs.vs.rankZ", "check.nobs.vs.nlev", "check.nlev.gtreq.5", "check.nlev.gtr.1", "check.nobs.vs.nRE", "check.rankX",
  "check.scaleX", "check.formula.LHS", "check.conv.nobsmax", "check.conv.nparmax", "check.conv.grad", "check.conv.hess",
  "check.conv.singular", "optCtrl", "mod.type",
];
const GLMER_KEYS = ["tolPwrss", "compDev", "nAGQ0initStep", "check.response.not.const"];

/** A check's level among R's, with R's error otherwise */
function level<T extends string>(value: unknown, name: string, allowed: readonly T[], fallback: T): T {
  if (value === undefined) return fallback;
  if (typeof value === "string" && (allowed as readonly string[]).includes(value)) return value as T;
  throw new RangeError(`unknown check level for '${name}': ${JSON.stringify(value)} (one of ${allowed.map((a) => `"${a}"`).join(", ")})`);
}

/**
 * The settings of a fit's `control` (internal), with the checks of its keys and values. `generalised`: glmer's keys
 * are accepted too.
 */
export function controlSettings(control: unknown, fn: "lmer" | "glmer"): ControlSettings {
  if (control === undefined) return { checks: DEFAULT_CHECKS, singular: { action: "message", tol: 1e-4 }, responseNotConst: "stop" };
  if (typeof control !== "object" || control === null || Array.isArray(control)) throw new TypeError(`${fn}: control must be an object (lme4's ${fn}Control() as an object)`);
  const c = control as Record<string, unknown>;
  const keys = fn === "glmer" ? [...COMMON_KEYS, ...GLMER_KEYS] : COMMON_KEYS;
  const unknown = Object.keys(c).find((k) => !keys.includes(k));
  if (unknown !== undefined) throw new RangeError(`unknown option '${unknown}' for ${fn} (in control; known: ${keys.join(", ")})`);
  // lme4's optimiser: named for compatibility, without effect (see the header)
  const optimizer = c.optimizer;
  if (optimizer === null) throw new Error(`${fn}: control.optimizer null (lme4's set-up without optimisation) is not supported`);
  if (optimizer !== undefined) {
    const names = typeof optimizer === "string" ? [optimizer] : Array.isArray(optimizer) ? optimizer : undefined;
    if (names === undefined || names.length === 0 || names.length > (fn === "glmer" ? 2 : 1) || names.some((v) => typeof v !== "string" || !OPTIMIZERS.includes(v))) {
      throw new RangeError(`${fn}: control.optimizer must be ${fn === "glmer" ? "one or two" : "one"} of ${OPTIMIZERS.map((o) => `"${o}"`).join(", ")} (it does not change the estimate: rStats.js computes the exact optimum)`);
    }
  }
  if (c["check.formula.LHS"] !== undefined && c["check.formula.LHS"] !== "stop") throw new RangeError(`unknown check level for 'check.formula.LHS': ${JSON.stringify(c["check.formula.LHS"])} (only "stop" is supported)`);
  const checks: StructureChecks = {
    nlevGtr1: level(c["check.nlev.gtr.1"], "check.nlev.gtr.1", ["ignore", "warning", "stop"], "stop"),
    nobsVsNlev: level(c["check.nobs.vs.nlev"], "check.nobs.vs.nlev", ["ignore", "warning", "message", "stop"], "stop"),
    nobsVsNRE: level(c["check.nobs.vs.nRE"], "check.nobs.vs.nRE", ["ignore", "warning", "stop"], "stop"),
    nlevGtreq5: level(c["check.nlev.gtreq.5"], "check.nlev.gtreq.5", ["ignore", "warning", "stop"], "ignore"),
    nobsVsRankZ: level(c["check.nobs.vs.rankZ"], "check.nobs.vs.rankZ", ["ignore", "warning", "stop", "warningSmall", "stopSmall"], "ignore"),
    rankX: level(c["check.rankX"], "check.rankX", ["message+drop.cols", "silent.drop.cols", "warn+drop.cols", "stop.deficient", "ignore"], "message+drop.cols"),
    scaleX: level(c["check.scaleX"], "check.scaleX", ["warning", "stop", "silent.rescale", "message+rescale", "warn+rescale", "ignore"], "warning"),
  };
  const sing = c["check.conv.singular"];
  let singular: ControlSettings["singular"] = { action: "message", tol: 1e-4 };
  if (typeof sing === "string") singular = { action: level(sing, "check.conv.singular", ["ignore", "warning", "message", "stop"], "message"), tol: 1e-4 };
  else if (sing !== undefined) {
    if (typeof sing !== "object" || sing === null) throw new TypeError("control.check.conv.singular must be an action or { action, tol }");
    const s = sing as { action?: unknown; tol?: unknown };
    const tol = s.tol ?? 1e-4;
    if (typeof tol !== "number" || !(tol >= 0)) throw new RangeError("control.check.conv.singular.tol must be a number at least 0");
    singular = { action: level(s.action, "check.conv.singular", ["ignore", "warning", "message", "stop"], "message"), tol };
  }
  const responseNotConst = level(c["check.response.not.const"], "check.response.not.const", ["ignore", "warning", "stop"], "stop");
  return { checks, singular, responseNotConst };
}
