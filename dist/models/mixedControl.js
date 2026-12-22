// The `control` option of lmer and glmer (1.48.0): lme4's lmerControl() and glmerControl() as a plain object. The
// checking options change what a fit stops on, warns or tells about; the singular-fit check's action and tolerance
// change its message. The options of lme4's optimiser (its choice, its stopping rules and its convergence checks) are
// accepted and have no effect: rStats.js computes the exact optimum with its own minimiser, whichever optimiser is
// named, and does not give lme4's convergence warnings (D0542).
//
// Written for rStats.js (no ported code) from lme4's help page of lmerControl (experiments/w148/b3/08-control-help.txt)
// and its outputs (experiments/w148/b3/09-control-checks.txt, 10-control-checks2.txt).
export const DEFAULT_CHECKS = {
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
function level(value, name, allowed, fallback) {
    if (value === undefined)
        return fallback;
    if (typeof value === "string" && allowed.includes(value))
        return value;
    throw new RangeError(`unknown check level for '${name}': ${JSON.stringify(value)} (one of ${allowed.map((a) => `"${a}"`).join(", ")})`);
}
/**
 * The settings of a fit's `control` (internal), with the checks of its keys and values. `generalised`: glmer's keys
 * are accepted too.
 */
export function controlSettings(control, fn) {
    if (control === undefined)
        return { checks: DEFAULT_CHECKS, singular: { action: "message", tol: 1e-4 }, responseNotConst: "stop" };
    if (typeof control !== "object" || control === null || Array.isArray(control))
        throw new TypeError(`${fn}: control must be an object (lme4's ${fn}Control() as an object)`);
    const c = control;
    const keys = fn === "glmer" ? [...COMMON_KEYS, ...GLMER_KEYS] : COMMON_KEYS;
    const unknown = Object.keys(c).find((k) => !keys.includes(k));
    if (unknown !== undefined)
        throw new RangeError(`unknown option '${unknown}' for ${fn} (in control; known: ${keys.join(", ")})`);
    // lme4's optimiser: named for compatibility, without effect (see the header)
    const optimizer = c.optimizer;
    if (optimizer === null)
        throw new Error(`${fn}: control.optimizer null (lme4's set-up without optimisation) is not supported`);
    if (optimizer !== undefined) {
        const names = typeof optimizer === "string" ? [optimizer] : Array.isArray(optimizer) ? optimizer : undefined;
        if (names === undefined || names.length === 0 || names.length > (fn === "glmer" ? 2 : 1) || names.some((v) => typeof v !== "string" || !OPTIMIZERS.includes(v))) {
            throw new RangeError(`${fn}: control.optimizer must be ${fn === "glmer" ? "one or two" : "one"} of ${OPTIMIZERS.map((o) => `"${o}"`).join(", ")} (it does not change the estimate: rStats.js computes the exact optimum)`);
        }
    }
    if (c["check.formula.LHS"] !== undefined && c["check.formula.LHS"] !== "stop")
        throw new RangeError(`unknown check level for 'check.formula.LHS': ${JSON.stringify(c["check.formula.LHS"])} (only "stop" is supported)`);
    const checks = {
        nlevGtr1: level(c["check.nlev.gtr.1"], "check.nlev.gtr.1", ["ignore", "warning", "stop"], "stop"),
        nobsVsNlev: level(c["check.nobs.vs.nlev"], "check.nobs.vs.nlev", ["ignore", "warning", "message", "stop"], "stop"),
        nobsVsNRE: level(c["check.nobs.vs.nRE"], "check.nobs.vs.nRE", ["ignore", "warning", "stop"], "stop"),
        nlevGtreq5: level(c["check.nlev.gtreq.5"], "check.nlev.gtreq.5", ["ignore", "warning", "stop"], "ignore"),
        nobsVsRankZ: level(c["check.nobs.vs.rankZ"], "check.nobs.vs.rankZ", ["ignore", "warning", "stop", "warningSmall", "stopSmall"], "ignore"),
        rankX: level(c["check.rankX"], "check.rankX", ["message+drop.cols", "silent.drop.cols", "warn+drop.cols", "stop.deficient", "ignore"], "message+drop.cols"),
        scaleX: level(c["check.scaleX"], "check.scaleX", ["warning", "stop", "silent.rescale", "message+rescale", "warn+rescale", "ignore"], "warning"),
    };
    const sing = c["check.conv.singular"];
    let singular = { action: "message", tol: 1e-4 };
    if (typeof sing === "string")
        singular = { action: level(sing, "check.conv.singular", ["ignore", "warning", "message", "stop"], "message"), tol: 1e-4 };
    else if (sing !== undefined) {
        if (typeof sing !== "object" || sing === null)
            throw new TypeError("control.check.conv.singular must be an action or { action, tol }");
        const s = sing;
        const tol = s.tol ?? 1e-4;
        if (typeof tol !== "number" || !(tol >= 0))
            throw new RangeError("control.check.conv.singular.tol must be a number at least 0");
        singular = { action: level(s.action, "check.conv.singular", ["ignore", "warning", "message", "stop"], "message"), tol };
    }
    const responseNotConst = level(c["check.response.not.const"], "check.response.not.const", ["ignore", "warning", "stop"], "stop");
    return { checks, singular, responseNotConst };
}
