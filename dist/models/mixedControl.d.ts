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
    "check.conv.singular"?: MixedCheckAction | {
        action?: MixedCheckAction;
        tol?: number;
    };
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
    singular: {
        action: MixedCheckAction;
        tol: number;
    };
    responseNotConst: "ignore" | "warning" | "stop";
}
export declare const DEFAULT_CHECKS: StructureChecks;
/**
 * The settings of a fit's `control` (internal), with the checks of its keys and values. `generalised`: glmer's keys
 * are accepted too.
 */
export declare function controlSettings(control: unknown, fn: "lmer" | "glmer"): ControlSettings;
