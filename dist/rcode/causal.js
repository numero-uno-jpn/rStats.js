// The R code of causal inference (rCode): matching, weighting, balance, mediation and simple slopes.
//
// Written for rStats.js (no ported code) from the help pages of Matching (Match), WeightIt (weightit, trim,
// lm_weightit, glm_weightit, coxph_weightit), cobalt (bal.tab, get.w), tableone, mediation (mediate) and interactions
// (sim_slopes, johnson_neyman).
import { groupCode, sampleCode } from "./data.js";
import { eventCode } from "./frame.js";
import { callOf, isObject, optionsOf } from "./options.js";
import { flag, kindCode, none, num, oneOf, simple } from "./simple.js";
import { covariates, statusCode } from "./survival.js";
import { isRef, isVector, operand, rArg, rCall, rName } from "./text.js";
function written(table, options, draft) {
    return Object.entries(table).filter(([key]) => options[key] !== undefined).map(([key, a]) => {
        const text = kindCode(options[key], a.kind, key, draft, key);
        return text === undefined ? undefined : rArg(a.name, a.code === undefined ? text : a.code(text, options[key]));
    });
}
/** The treatment as 0 and 1 */
function treatmentCode(tr, levels, draft, name = "tr") {
    const text = kindCode(tr, "vector", name, draft);
    const given = isObject(levels) ? levels[name] : undefined;
    if (text === undefined || given !== undefined)
        return text && eventCode(text, given);
    return isVector(tr) && Array.prototype.some.call(tr, (v) => typeof v === "boolean") ? rCall("as.integer", [text]) : text;
}
/** tr ~ x1 + g and the data frame; the covariates by the names of the object, strings as factors */
function balanceFrame(tr, columns, levels, draft) {
    const treatment = treatmentCode(tr, levels, draft);
    if (!isObject(columns) || isRef(columns))
        return draft.refuse("form", "the covariates must be an object of columns, { age: [...] } or { age: ref(\"d$age\") }");
    const names = Object.keys(columns);
    if (names.length === 0)
        return draft.refuse("value", "no covariates");
    const response = names.includes("tr") ? ".treatment" : "tr";
    const codes = names.map((name) => {
        const column = columns[name];
        const strings = isVector(column) && Array.prototype.some.call(column, (v) => typeof v === "string");
        const own = isObject(levels) ? levels[name] : undefined;
        return strings || own !== undefined ? groupCode(column, own === undefined ? undefined : { [name]: own }, draft, name) : kindCode(column, "vector", name, draft);
    });
    if (treatment === undefined || codes.includes(undefined))
        return undefined;
    return {
        formula: `${response} ~ ${names.map(rName).join(" + ")}`,
        data: rCall("data.frame", [rArg(response, treatment), ...names.map((name, i) => rArg(rName(name), codes[i])), ...(names.some((n) => rName(n) !== n) ? ["check.names = FALSE"] : [])]),
    };
}
const RANDOM = "The values depend on random numbers: set.seed() before the call and setSeed() of rStats.js with the same number give the same ones.";
const weightit = {
    arity: 3,
    data: [1],
    optionsAt: () => 2,
    options: { method: "written", levels: "written", link: "written", estimand: "written", stabilize: "written" },
    write([tr, columns, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { levels, method } = options;
        const frame = balanceFrame(tr, columns, levels, draft);
        if (method === "cbps")
            draft.packages.add("CBPS");
        draft.note("different-in-r", "where the groups are (nearly) separated or R's optimiser does not converge, the weights of both are only where the iterations stopped, and differ.", { difference: "D1175" });
        draft.packages.add("WeightIt");
        return frame && callOf("WeightIt::weightit", [
            frame.formula, rArg("data", frame.data),
            ...written({ method: oneOf("method", "glm", "ps", "cbps", "ipt", "ebal"), estimand: oneOf("estimand", "ATE", "ATT", "ATC", "ATO"), link: oneOf("link", "logit", "probit", "cauchit", "cloglog"), stabilize: flag("stabilize") }, { method: "glm", ...options }, draft),
        ]);
    },
};
/** The outcome models with the weights of a weightit: y ~ x1 + x2 */
const outcomeModel = (r, extra, cox = false) => ({
    arity: cox ? 4 : 3,
    options: { weightit: "written", vcov: "written", confLevel: "written", naAction: "written", ...Object.fromEntries(Object.keys(extra).map((k) => [k, "written"])), ...(r.endsWith("lm_weightit") && r.includes("::lm") ? {} : { levels: "written" }) },
    write(args, draft) {
        const options = optionsOf(args[cox ? 3 : 2], draft);
        if (options === undefined)
            return undefined;
        const { weightit: weights, vcov, confLevel, naAction, levels } = options;
        const x = args[cox ? 2 : 0];
        if (isRef(x))
            return draft.refuse("form", "the covariates must be written out");
        const fit = kindCode(weights, "fit", "weightit", draft, "weightit");
        const matrix = covariates(isVector(x) && !isVector(x[0]) ? Array.from(x, (v) => [v]) : x, draft);
        const own = (name) => (isObject(levels) ? levels[name] : undefined);
        const response = cox
            ? [["time", sampleCode(args[0], "time", draft)], ["status", statusCode(args[1], own("status") === undefined ? undefined : { status: own("status") }, draft)]]
            : [["y", own("y") === undefined ? kindCode(args[1], "vector", "y", draft) : ((c) => c && eventCode(c, own("y")))(kindCode(args[1], "vector", "y", draft))]];
        const settings = written({ vcov: oneOf("vcov", "asympt", "HC0"), ...extra }, options, draft);
        if (fit === undefined || matrix === undefined || response.some(([, c]) => c === undefined))
            return undefined;
        draft.packages.add("WeightIt");
        if (options.ties === "efron")
            return draft.refuse("not-in-r", "coxph_weightit takes Breslow's approximation only", { option: "ties" });
        if (cox) {
            draft.packages.add("survival");
            draft.setup.push("library(survival)");
            if (vcov === undefined || vcov === "asympt")
                draft.note("different-in-r", "WeightIt before 2.2.0 gives standard errors that differ by up to a few percent.", { option: "vcov", difference: "D1708" });
        }
        if (vcov === undefined)
            draft.note("different-in-r", "for trimmed weights and other links R changes to \"HC0\" without a message.", { option: "vcov", difference: "D1707" });
        if (naAction !== "fail")
            draft.note("different-in-r", "R stops for missing values in the outcome model.", { option: "naAction", difference: "D1707" });
        if (confLevel !== undefined)
            draft.note("different-in-r", "the intervals are those of confint(fit, level = ) in R.", { option: "confLevel" });
        return callOf(r, [
            `${cox ? "Surv(time, status)" : "y"} ~ ${matrix.terms}`, rArg("data", rCall("data.frame", [...response, ...matrix.columns].map(([name, c]) => rArg(name, c)))), rArg("weightit", fit), ...settings,
        ]);
    },
});
const balTab = {
    arity: 3,
    data: [1],
    optionsAt: () => 2,
    options: { match: "written", weightit: "written", weights: "written", estimand: "written", levels: "written", binary: "written" },
    write([tr, columns, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { match, weightit: fit, weights, estimand, levels } = options;
        const frame = balanceFrame(tr, columns, levels, draft);
        const binary = written({ binary: oneOf("binary", "raw", "std") }, options, draft);
        draft.packages.add("cobalt");
        const shown = [...binary, "un = TRUE", 'stats = c("mean.diffs", "variance.ratios")'];
        if (match !== undefined) {
            const m = kindCode(match, "fit", "match", draft, "match");
            draft.packages.add("Matching");
            return frame && callOf("cobalt::bal.tab", [m, frame.formula, rArg("data", frame.data), ...shown]);
        }
        const focus = estimand === undefined ? [] : written({ estimand: oneOf("estimand", "ATE", "ATT", "ATC", "ATO") }, options, draft);
        if (fit !== undefined) {
            const w = ((c) => c && operand(c))(kindCode(fit, "fit", "weightit", draft, "weightit"));
            return frame && w && callOf("cobalt::bal.tab", [
                frame.formula, rArg("data", frame.data), rArg("weights", `${w}$weights`), `estimand = ${w}$estimand`, 'method = "weighting"', `distance = if (!is.null(${w}$ps)) data.frame(prop.score = ${w}$ps)`, ...shown,
            ]);
        }
        const w = weights === undefined ? "" : ((c) => c && rArg("weights", c))(kindCode(weights, "sample", "weights", draft, "weights"));
        return frame && callOf("cobalt::bal.tab", [frame.formula, rArg("data", frame.data), w, ...(focus.length > 0 ? focus : ['s.d.denom = "pooled"']), w === "" ? "" : 'method = "weighting"', ...shown]);
    },
};
const match = {
    arity: 3,
    optionsAt: () => 2,
    options: { estimand: "written", levels: "written", M: "written", caliper: "written" },
    write([tr, x, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const treatment = treatmentCode(tr, options.levels, draft);
        const score = sampleCode(x, "x", draft);
        draft.packages.add("Matching");
        draft.note("random", "Ties are broken at random: set.seed() before the call and setSeed() of rStats.js with the same number give the same pairs, unless three or more candidates are at the same distance.", { difference: "D0712" });
        return callOf("Matching::Match", [treatment && rArg("Tr", treatment), score && rArg("X", score), ...written({ estimand: oneOf("estimand", "ATT", "ATC", "ATE"), M: num("M"), caliper: num("caliper") }, options, draft), "ties = FALSE", "replace = FALSE"]);
    },
};
const tableOneSmd = {
    arity: 3,
    options: { factor: "written", levels: "written" },
    write([x, group, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { factor, levels } = options;
        const values = kindCode(x, "vector", "x", draft);
        const groups = groupCode(group, isObject(levels) && levels.group !== undefined ? { group: levels.group } : undefined, draft, "group");
        if (factor !== undefined && typeof factor !== "boolean")
            return draft.refuse("value", "'factor' must be true or false", { option: "factor" });
        draft.packages.add("tableone");
        return values && groups && rCall("tableone::ExtractSmd", [rCall("tableone::CreateTableOne", [
                'vars = "x"', 'strata = "group"', rArg("data", rCall("data.frame", [rArg("x", values), rArg("group", groups)])), ...(factor === true ? ['factorVars = "x"'] : []), "test = FALSE",
            ])]);
    },
};
const name = (r) => ({ kind: "string", name: r });
const robust = { kind: "scalar", name: "robust" };
const slopeNotes = [{ message: "for a fit with weights the SD of the moderator and the values of the other covariates differ.", difference: "D1612" }];
/** The data given beside a fit: R finds them in the fit */
const inFit = (entry, at, arity) => ({
    ...entry, arity, data: Array.from({ length: arity - 1 }, (_, i) => i), optionsAt: () => arity - 1,
    write: (args, draft) => entry.write(args.filter((_, i) => !at.includes(i)), draft),
});
export const CAUSAL = {
    weightit,
    weightSummary: simple({ r: "summary", args: ["fit"], data: [0], packages: ["WeightIt"], setup: ["library(WeightIt)"] }),
    trimWeights: {
        arity: 2,
        data: [0],
        optionsAt: () => 1,
        options: { at: "written", lower: "written", treat: "written", levels: "written" },
        write([w, given], draft) {
            const options = optionsOf(given, draft);
            if (options === undefined)
                return undefined;
            const { treat, levels } = options;
            const weights = isVector(w) ? sampleCode(w, "w", draft) : kindCode(w, "fit", "w", draft);
            const treatment = treat === undefined ? "" : ((c) => c && rArg("treat", c))(treatmentCode(treat, levels, draft, "treat"));
            draft.packages.add("WeightIt");
            return callOf("WeightIt::trim", [weights, ...written({ at: num("at"), lower: flag("lower") }, options, draft), treatment]);
        },
    },
    lmWeightit: outcomeModel("WeightIt::lm_weightit", {}),
    glmWeightit: outcomeModel("WeightIt::glm_weightit", { family: oneOf("family", "gaussian", "binomial", "quasipoisson") }),
    coxphWeightit: outcomeModel("WeightIt::coxph_weightit", { ties: oneOf("ties", "breslow", "efron") }, true),
    match,
    matchWeights: simple({ r: "cobalt::get.w", args: ["fit"], data: [0] }),
    balTab,
    tableOneSmd,
    mediate: inFit(simple({
        r: "mediation::mediate", args: ["fit", "fit"], data: [0, 1],
        options: {
            treat: name("treat"), mediator: name("mediator"), treatValue: num("treat.value"), controlValue: num("control.value"), covariates: { kind: "scalars", name: "covariates" }, sims: num("sims"), boot: flag("boot"),
            bootCiType: oneOf("boot.ci.type", "perc", "bca"), confLevel: num("conf.level"), robustSE: flag("robustSE"),
        },
        notes: [{ code: "random", message: RANDOM }, { message: "terms computed from the treatment or the mediator, as I(m^2), keep their observed values in R.", difference: "D1594" }],
    }), [2], 4),
    simSlopes: inFit(simple({
        r: "interactions::sim_slopes", args: ["fit"], data: [0], always: ["confint = TRUE"], notes: slopeNotes,
        options: { pred: name("pred"), modx: name("modx"), modxValues: { kind: "values", name: "modx.values" }, johnsonNeyman: flag("johnson_neyman"), jnAlpha: num("jnalpha"), ciWidth: num("ci.width"), robust },
    }), [1], 3),
    johnsonNeyman: inFit(simple({
        r: "interactions::johnson_neyman", args: ["fit"], data: [0], always: ["plot = FALSE"], notes: slopeNotes, options: { pred: name("pred"), modx: name("modx"), alpha: num("alpha"), robust: { refused: "johnson_neyman takes the covariance matrix: give it in R as vmat = sandwich::vcovHC(fit, type = \"HC3\")" } },
    }), [1], 3),
    mediationMonteCarlo: none(3, ["nmc", "confLevel", "treat", "mediator"], "no R function: the intervals of the products of drawn coefficients are those of a script with MASS::mvrnorm."),
    moderatedMediation: none(4, ["moderator", "treatValue", "controlValue", "wLow", "wHigh", "method", "nmc", "sims", "confLevel", "robustSE", "treat", "mediator"], "no R function of these packages gives the index at two values of a moderator in one call: mediation::mediate at each value is the nearest."),
    sobelTest: none(3, ["treat", "mediator"], "no R function of these packages: the statistic is a * b / sqrt(b^2 * sa^2 + a^2 * sb^2) of the coefficients of the two fits."),
};
