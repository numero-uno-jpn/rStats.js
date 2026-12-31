// The R code of the regression models beside lm and glm (rCode): ordinal, multinomial, beta, robust, quantile, tobit,
// negative binomial, log-linear, nonlinear, penalised and paired-comparison models, generalised estimating equations,
// maximum likelihood; and of the tables of an analysis of variance.
//
// Written for rStats.js (no ported code) from the help pages of stats (nls, line, loglin, alias, proj, model.tables,
// se.contrast, dummy.coef, replications, simulate), stats4, MASS, nnet, ordinal, betareg, quantreg, AER, geepack,
// glmnet, BradleyTerry2 and qvcalc.
import { isName } from "../models/formulaExpr.js";
import { compareCodePoints } from "../models/modelFrame.js";
import { parseNlsFormula } from "../models/nlsFormula.js";
import { columnsCode, groupCode, sampleCode } from "./data.js";
import { eventCode, formulaOption, modelFrameCode, newDataCode } from "./frame.js";
import { CONTRASTS, familyCode } from "./glm.js";
import { callOf, contrastsOption, isObject, naActionOption, optionsOf, rowValuesCode } from "./options.js";
import { flag, kindCode, num, oneOf, simple } from "./simple.js";
import { covariates } from "./survival.js";
import { formulaText, isRef, isVector, operand, rArg, rCall, rName, rScalar, ref, rVector } from "./text.js";
function written(table, options, draft, prefix = "") {
    return Object.entries(table).filter(([key]) => options[key] !== undefined).map(([key, a]) => {
        const text = kindCode(options[key], a.kind, key, draft, `${prefix}${key}`);
        return text === undefined ? undefined : rArg(a.name, a.code === undefined ? text : a.code(text, options[key]));
    });
}
const keys = (...names) => Object.fromEntries(names.map((k) => [k, "written"]));
const tell = (notes, draft) => {
    for (const { code = "different-in-r", message, ...more } of notes ?? [])
        draft.note(code, message, more);
};
const NO_CONTRASTS = "has no argument for contrasts: set them on the factor in R, contrasts(data$g) <- contr.sum(3)";
const FAR = { message: "a covariate far from 0 (a calendar year) with its square or products can stop R's search early: centre it.", difference: "D1640" };
/** A fit from a formula and data */
function fit(spec) {
    const { r, frame: frameOptions = {}, options: table, contrasts: contrastsOf, weights: weighted = true, levels: levelled = true, naAction: naKnown = true } = spec;
    return {
        arity: 3,
        options: {
            ...keys(...Object.keys(table), ...(weighted ? ["weights"] : []), ...(levelled ? ["levels"] : []), ...(naKnown ? ["naAction"] : [])), ...(contrastsOf === undefined ? {} : { contrasts: contrastsOf === "refused" ? "refused" : "written" }), ...spec.own,
        },
        write(args, draft) {
            const options = optionsOf(args[2], draft);
            if (options === undefined)
                return undefined;
            const { weights, contrasts, levels, naAction } = options;
            if (contrasts !== undefined && contrastsOf === "refused")
                return draft.refuse("option", `${r} ${NO_CONTRASTS}`, { option: "contrasts" });
            let formula = args[0];
            const [first, ...rest] = typeof formula === "string" && r.startsWith("betareg") ? formula.split("|") : [formula];
            const others = [...(spec.besides?.(formula, options) ?? []), ...rest.map((t) => `~ ${String(t)}`)].filter((f) => typeof f === "string");
            // (the variables of every formula are columns of the one data frame)
            formula = typeof first === "string" ? [first, ...others.map((f) => f.replace(/^\s*~/, ""))].join(" + ") : first;
            const columns = typeof weights === "string" ? [weights] : [];
            const whole = modelFrameCode(formula, args[1], { ...frameOptions, levels, columns: [...columns, ...(frameOptions.columns ?? [])] }, draft);
            if (whole === undefined)
                return undefined;
            const own = formulaText(first);
            const second = rest.length === 0 ? "" : ` | ${String(rest[0]).trim()}`;
            for (const p of spec.packages ?? [r.split("::")[0]])
                if (p !== r)
                    draft.packages.add(p);
            draft.setup.push(...(spec.setup ?? []));
            tell(spec.notes, draft);
            const more = spec.more === undefined ? [] : spec.more(options, draft, args);
            return more && callOf(r, [
                `${own}${second}`, rArg("data", whole.data), weights === undefined ? "" : rArg("weights", rowValuesCode(weights)), ...written(table, options, draft),
                contrastsOf === "argument" ? contrastsOption(contrasts, new Set([...CONTRASTS, "contr.poly"]), draft) : "", naKnown ? naActionOption(naAction, draft) : "", ...more,
            ]);
        },
    };
}
/** A method of a fit: summary(fit), with the package that has it */
const ofFit = (r, pack, options = {}, more = {}) => simple({ r, args: ["fit"], data: [0], options, ...(pack === undefined ? {} : { packages: [pack], setup: [`library(${pack})`] }), ...more });
const anovaOf = (pack, more = {}) => simple({ r: "anova", args: [], rest: "fit", ...(pack === undefined ? {} : { packages: [pack], setup: [`library(${pack})`] }), ...more });
/** predict(fit, newdata = ...) and the like */
function predictOf(pack, table, own = {}) {
    const second = own.args === 2;
    return {
        arity: second ? (Object.keys(table).length > 0 ? 3 : 2) : 2,
        ...(second ? { data: [1], optionsAt: () => 2 } : {}),
        options: { ...keys(...Object.keys(table), ...(second ? [] : ["newdata"])), ...Object.fromEntries(Object.keys(own.refused ?? {}).map((k) => [k, "refused"])) },
        write(args, draft) {
            const options = second && Object.keys(table).length === 0 ? {} : optionsOf(args[second ? 2 : 1], draft);
            const name = kindCode(args[0], "fit", "fit", draft);
            if (options === undefined || name === undefined)
                return undefined;
            const bad = Object.keys(own.refused ?? {}).find((k) => options[k] !== undefined);
            if (bad !== undefined)
                return draft.refuse("option", own.refused[bad], { option: bad });
            const newdata = second ? args[1] : options.newdata;
            if (pack !== undefined) {
                draft.packages.add(pack);
                draft.setup.push(`library(${pack})`);
            }
            tell(own.notes, draft);
            return callOf("predict", [name, newdata === undefined ? "" : ((c) => c && rArg("newdata", c))(newDataCode(newdata, draft)), ...written(table, options, draft), ...(own.always?.(options) ?? [])]);
        },
    };
}
const level = num("level");
const type = (...choices) => oneOf("type", ...choices);
const CLM_LINKS = ["logit", "probit", "cloglog", "loglog", "cauchit"];
const clm = fit({
    r: "ordinal::clm", frame: { factorResponse: true }, contrasts: "argument", notes: [FAR],
    options: { link: oneOf("link", ...CLM_LINKS), threshold: oneOf("threshold", "flexible", "symmetric", "symmetric2", "equidistant"), start: { kind: "sample", name: "start" } },
    own: keys("scale", "nominal", "maxIter"),
    besides: (_formula, { scale, nominal }) => [scale, nominal],
    more({ scale, nominal, maxIter }, draft) {
        if (maxIter === 0)
            return draft.refuse("different-in-r", "R takes one step where no iteration is asked for.", { option: "maxIter", difference: "D1292" });
        // (no tighter criterion: with one, R's nominal_test() leaves its rows empty)
        const settings = written({ maxIter: num("maxIter") }, { maxIter }, draft);
        for (const [option, f] of Object.entries({ scale, nominal }))
            if (f !== undefined && !isRef(f) && (typeof f !== "string" || !/^\s*~/.test(f)))
                return draft.refuse("value", `'${option}' must be a one-sided formula`, { option });
        return [...Object.entries({ scale, nominal }).filter(([, f]) => f !== undefined).map(([k, f]) => (isRef(f) ? rArg(k, f.text) : ((c) => c && rArg(k, c))(formulaOption(f, k, false, draft)))), settings.length === 0 ? "" : settings.includes(undefined) ? undefined : rArg("control", rCall("ordinal::clm.control", settings))];
    },
});
/** clmAnova(fit, other fits..., { type }) */
const clmAnova = {
    arity: Infinity,
    options: {},
    data: [0],
    optionsAt: (args) => args.length,
    write(args, draft) {
        const last = args.at(-1);
        const own = args.length > 1 && isObject(last) && !isRef(last);
        const options = own ? last : {};
        const unknown = Object.keys(options).find((k) => k !== "type");
        if (unknown !== undefined)
            return draft.refuse("option", `unknown option '${unknown}' of clmAnova`, { option: unknown });
        const fits = (own ? args.slice(0, -1) : args).map((f) => kindCode(f, "fit", "fit", draft));
        draft.packages.add("ordinal");
        draft.setup.push("library(ordinal)");
        draft.note("different-in-r", "the tables of types I to III list a term whose coefficients are all aliased in R.", { difference: "D1290" });
        return callOf("anova", [...fits, ...written({ type: type("I", "II", "III", "1", "2", "3") }, options, draft)]);
    },
};
/** clmNominalTest and clmScaleTest: the terms to add as a formula */
const scoped = (r) => {
    const entry = ofFit(r, "ordinal", { scope: { kind: "fit", name: "scope" } });
    return {
        ...entry,
        write([given, options, ...more], draft) {
            if (!isObject(options) || options.scope === undefined || isRef(options.scope))
                return entry.write([given, options, ...more], draft);
            const terms = isVector(options.scope) ? Array.from(options.scope) : [options.scope];
            if (terms.length === 0 || !terms.every((t) => typeof t === "string"))
                return draft.refuse("value", "'scope' must be an array of terms", { option: "scope" });
            const formula = formulaOption(`~ ${terms.join(" + ")}`, "scope", false, draft);
            return formula && entry.write([given, { ...options, scope: ref(formula) }, ...more], draft);
        },
    };
};
const PARM = { kind: "values" };
/** [parm, , drop = FALSE] after a table of intervals */
const rowsOf = (call, parm) => (parm === undefined ? call : `${call}[${parm}, , drop = FALSE]`);
const nlsParameters = (v, option, start, draft) => {
    if (!isObject(v))
        return kindCode(v, "numbers", option, draft, option);
    if (!isObject(start))
        return draft.refuse("option", `'${option}' by name needs 'start' written out`, { option });
    const rest = option === "lower" ? -Infinity : Infinity;
    return rCall("c", Object.keys(start).map((k) => rArg(rName(k), rScalar(v[k] ?? rest))));
};
/** A formula of nls that rStats.js can read, as R code */
function nlsFormulaCode(formula, example, draft) {
    if (typeof formula !== "string")
        return draft.refuse("formula", `the formula must be a string '${example}'`);
    try {
        parseNlsFormula(formula);
    }
    catch (e) {
        return draft.refuse("formula", e.message);
    }
    return formulaText(formula);
}
const nls = {
    arity: 3,
    options: keys("start", "algorithm", "weights", "lower", "upper", "control", ...["maxiter", "tol", "minFactor", "warnOnly", "scaleOffset"].map((k) => `control.${k}`), "naAction"),
    write([formula, data, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { start, weights, control, naAction } = options;
        const model = nlsFormulaCode(formula, "response ~ expression", draft);
        if (model === undefined)
            return undefined;
        if (control !== undefined && !isObject(control))
            return draft.refuse("value", "'control' must be an object", { option: "control" });
        const frame = isRef(data) ? data.text : isObject(data) ? columnsCode(data, Object.keys(data), draft) : draft.refuse("form", "the data must be an object of columns or an R expression (ref)");
        // (a self-starting model starts at its solution, where R finds no smaller step to 1e-8 and stops)
        const settings = written({ maxiter: num("maxiter"), tol: num("tol"), minFactor: num("minFactor"), warnOnly: flag("warnOnly"), scaleOffset: num("scaleOffset") }, { tol: start === undefined ? 1e-7 : 1e-8, ...control }, draft, "control.");
        draft.note("different-in-r", "on data the model fits exactly R's criterion cannot be met: it stops, unless 'scaleOffset' is positive.", { difference: "D0983" });
        if (start === undefined)
            draft.note("different-in-r", "R fits a self-starting model from one start: it can stop at a larger sum of squares, or with an error.", { difference: "D1717" });
        return frame && callOf("nls", [
            model, rArg("data", frame), start === undefined ? "" : ((c) => c && rArg("start", c))(kindCode(start, "scalars", "start", draft, "start")),
            ...written({ algorithm: oneOf("algorithm", "default", "plinear", "port") }, options, draft), weights === undefined ? "" : rArg("weights", rowValuesCode(weights)),
            ...["lower", "upper"].map((k) => (options[k] === undefined ? "" : ((c) => c && rArg(k, c))(nlsParameters(options[k], k, start, draft)))),
            settings.includes(undefined) ? undefined : rArg("control", rCall("nls.control", settings)), naActionOption(naAction, draft),
        ]);
    },
};
const nlsConfint = {
    arity: 2,
    options: keys("method", "level", "parm"),
    write([given, more], draft) {
        const options = optionsOf(more, draft);
        const name = kindCode(given, "fit", "fit", draft);
        if (options === undefined || name === undefined)
            return undefined;
        const { method = "profile", level: width, parm } = options;
        const rows = parm === undefined ? undefined : kindCode(parm, "names", "parm", draft, "parm");
        if (method === "wald") {
            const q = width === undefined ? "0.975" : `1 - (1 - ${isRef(width) ? operand(width.text) : kindCode(width, "number", "level", draft, "level")}) / 2`;
            return draft.unsupported.length > 0 ? undefined : rowsOf(`(coef(${name}) + outer(sqrt(diag(vcov(${name}))), c(-1, 1) * qt(${q}, df.residual(${name}))))`, rows);
        }
        if (method !== "profile")
            return draft.refuse("value", "unknown 'method'", { option: "method" });
        draft.note("different-in-r", "R's limits come from a spline through its profile: they agree to about 4 digits.");
        return callOf("confint", [name, rows === undefined ? "" : rArg("parm", rows), ...written({ level }, options, draft)]);
    },
};
const mleOf = simple({
    r: "stats4::mle", args: ["function"], packages: ["stats4"], setup: ["library(stats4)"],
    options: {
        start: { kind: "scalars", name: "start" }, method: oneOf("method", "BFGS", "CG", "L-BFGS-B", "Nelder-Mead", "SANN", "Brent"), fixed: { kind: "scalars", name: "fixed" }, lower: { kind: "scalars", name: "lower" }, upper: { kind: "scalars", name: "upper" }, nobs: num("nobs", (c) => `as.integer(${c})`),
        control: { name: "control", nested: Object.fromEntries(["maxit", "reltol", "abstol", "parscale", "fnscale", "ndeps", "alpha", "beta", "gamma", "type", "lmm", "factr", "pgtol", "temp", "tmax"].map((k) => [k, { kind: "numbers", name: k }])) },
    },
    check(_args, { method }, draft) {
        if (method === "CG")
            return draft.refuse("different-in-r", "R's conjugate gradients take another path.", { option: "method", difference: "D0106" }) !== undefined;
        if (method === "SANN")
            draft.note("random", "The candidates are random: the same values need the same seed, set.seed() and setSeed().", { option: "method" });
        return true;
    },
    notes: [{ message: "stats4's function takes the parameters as its arguments, function(m, s), not as one object." }],
});
const mle = {
    ...mleOf,
    write([f, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const bounds = {};
        for (const option of ["lower", "upper"]) {
            const v = options[option];
            if (v === undefined || isRef(v))
                continue;
            const { start, fixed = {} } = options;
            if (!isObject(v) || !isObject(start) || isRef(start) || !isObject(fixed) || isRef(fixed))
                return draft.refuse("option", `'${option}' needs 'start' (and 'fixed') written out`, { option });
            // (R matches the bounds to the free parameters by position, not by name)
            bounds[option] = Object.fromEntries(Object.keys(start).filter((k) => fixed[k] === undefined).map((k) => [k, v[k] ?? (option === "lower" ? -Infinity : Infinity)]));
        }
        return mleOf.write([f, { ...options, ...bounds }], draft);
    },
};
const WHICH = "R takes the parameters by their numbers only";
const position = (v, option, draft) => {
    if (isRef(v))
        return v.text;
    const list = isVector(v) ? Array.from(v) : [v];
    return list.every((k) => typeof k === "number") ? rVector(list.map((k) => k + 1)) : draft.refuse("option", WHICH, { option, difference: "D0968" });
};
const mleProfile = {
    arity: 2,
    options: keys("which", "maxsteps", "alpha", "zmax", "del"),
    write([given, more], draft) {
        const options = optionsOf(more, draft);
        if (options === undefined)
            return undefined;
        draft.packages.add("stats4");
        draft.setup.push("library(stats4)");
        if (options.maxsteps !== undefined)
            draft.note("different-in-r", "R goes on with smaller steps after 'maxsteps'.", { option: "maxsteps", difference: "D0969" });
        return callOf("profile", [kindCode(given, "fit", "fit", draft), options.which === undefined ? "" : ((c) => c && rArg("which", c))(position(options.which, "which", draft)), ...written({ maxsteps: num("maxsteps"), alpha: num("alpha"), zmax: num("zmax"), del: num("del") }, options, draft)]);
    },
};
const mleConfint = {
    arity: 2,
    options: keys("parm", "level", "method"),
    write([given, more], draft) {
        const options = optionsOf(more, draft);
        if (options === undefined)
            return undefined;
        draft.packages.add("stats4");
        draft.setup.push("library(stats4)");
        if (options.method !== "spline")
            draft.note("different-in-r", "R interpolates its profile: the limits agree to about 4 digits, and can be far off near a bound. 'method' \"spline\" gives R's.", { option: "method", difference: "D0920" });
        return callOf("confint", [kindCode(given, "fit", "fit", draft), options.parm === undefined ? "" : ((c) => c && rArg("parm", c))(position(options.parm, "parm", draft)), ...written({ level }, options, draft)]);
    },
};
const rlm = fit({
    r: "MASS::rlm", notes: [{ message: "R stops on the change of the residuals: with 'acc' 1e-12 both are at the solution. A redescending psi can have several solutions.", difference: "D1293" }],
    options: {
        method: oneOf("method", "M", "MM"), psi: { ...oneOf("psi", "huber", "hampel", "bisquare"), code: (c, v) => (isRef(v) ? c : `MASS::psi.${c.slice(1, -1)}`) }, scaleEst: oneOf("scale.est", "MAD", "Huber", "proposal 2"), wtMethod: oneOf("wt.method", "inv", "case"),
        k: num("k"), a: num("a"), b: num("b"), c: num("c"), k2: num("k2"),
    },
    own: keys("init", "maxit", "acc"), levels: false,
    more({ init, method, maxit, acc, psi, wtMethod, weights, scaleEst }, draft) {
        if (scaleEst !== undefined && scaleEst !== "MAD")
            draft.note("different-in-r", "where no row is weighted down R stops with the coefficients and leaves this scale short of its solution.", { option: "scaleEst", difference: "D1293" });
        if (method === "MM" || init === "lts")
            draft.note("different-in-r", "R starts from a search over random subsets (set.seed() first): it can start from another point.", { option: method === "MM" ? "method" : "init" });
        if (maxit !== undefined || acc !== undefined)
            draft.note("different-in-r", "the code has limits of its own, that take R to the solution.", { option: maxit !== undefined ? "maxit" : "acc" });
        if (weights !== undefined && wtMethod !== "case")
            draft.note("different-in-r", "R counts rows of weight 0 in the scale.", { option: "weights", difference: "D1647" });
        if (weights !== undefined && wtMethod === "case")
            draft.note("different-in-r", "the weights w of the fit are multiplied by those given in R.", { option: "wtMethod" });
        void psi;
        const start = init === undefined ? "" : ((c) => c && rArg("init", c))(kindCode(init, typeof init === "string" ? ["ls", "lts"] : "sample", "init", draft, "init"));
        return [start, "acc = 1e-12", "maxit = 1000"];
    },
});
const rq = fit({
    r: "quantreg::rq", contrasts: "argument", notes: [{ message: "where the solution is not unique the two can give different ones.", difference: "D1295" }, { message: "with weights the element rho is the unweighted sum in R.", difference: "D1296" }],
    options: { tau: { kind: "numbers", name: "tau" }, method: oneOf("method", "br", "fn") }, own: keys("maxit", "eps"),
    more({ method, eps, maxit }, draft) {
        if (maxit !== undefined)
            draft.note("different-in-r", "rq has no limit of iterations to give.", { option: "maxit" });
        if (eps !== undefined && method !== "fn")
            draft.note("different-in-r", "the simplex method of R has no 'eps'.", { option: "eps", difference: "D1298" });
        return method === "fn" ? [((c) => c && rArg("eps", c))(eps === undefined ? "1e-12" : kindCode(eps, "number", "eps", draft, "eps"))] : [];
    },
});
const tobit = fit({
    r: "AER::tobit", contrasts: "refused", levels: false, notes: [{ message: "for a row whose probability underflows R puts -200 for its log-likelihood, and stops at another fit.", difference: "D1300" }],
    options: { left: num("left"), right: num("right"), dist: oneOf("dist", "gaussian", "logistic", "weibull", "exponential", "lognormal", "loglogistic", "extreme", "loggaussian", "rayleigh", "t"), df: num("parms"), parms: num("parms") },
    own: keys("control", "control.maxiter", "control.relTolerance", "control.tolerChol"),
    more({ control, df, parms }, draft) {
        if (df !== undefined && parms !== undefined)
            return draft.refuse("option", "give 'df' or 'parms', not both", { option: "df" });
        if (control === undefined)
            return [];
        if (!isObject(control))
            return draft.refuse("value", "'control' must be an object", { option: "control" });
        draft.packages.add("survival");
        const settings = written({ maxiter: num("maxiter"), relTolerance: num("rel.tolerance"), tolerChol: num("toler.chol") }, control, draft, "control.");
        return settings.includes(undefined) ? undefined : [rArg("control", rCall("survival::survreg.control", settings))];
    },
});
const betareg = fit({
    r: "betareg::betareg", contrasts: "refused", levels: false,
    options: { link: oneOf("link", "logit", "probit", "cloglog", "cauchit", "log", "loglog"), linkPhi: oneOf("link.phi", "identity", "log", "sqrt"), type: type("ML", "BC", "BR") }, own: keys("maxit"),
    more({ maxit }, draft) {
        if (maxit === undefined)
            return [];
        const c = kindCode(maxit, "number", "maxit", draft, "maxit");
        return c === undefined ? undefined : [`control = betareg::betareg.control(maxit = ${c})`];
    },
});
const multinom = fit({
    r: "nnet::multinom", frame: { factorResponse: true }, contrasts: "argument", options: { decay: num("decay") }, own: keys("maxit"),
    notes: [{ message: "R's search stops a little before the maximum; on separated data both are only where the iterations stopped." }],
    more({ maxit }, draft) {
        if (maxit !== undefined)
            draft.note("different-in-r", "the code has a limit of its own, that takes R to the maximum.", { option: "maxit" });
        return ["Hess = TRUE", "trace = FALSE", "maxit = 10000", "reltol = 1e-16", "abstol = 1e-300"];
    },
});
/** The link of glm.nb: a name, or power(0.5) */
function nbLink(link, draft) {
    if (link === undefined)
        return "";
    if (isRef(link))
        return rArg("link", link.text);
    if (isObject(link) && (typeof link.power === "number" || isRef(link.power)))
        return rArg("link", rCall("power", [rScalar(link.power)]));
    if (link === "log" || link === "sqrt" || link === "identity")
        return rArg("link", rString(link));
    return draft.refuse("not-in-r", "MASS's negative binomial family has the links log, sqrt, identity and power() only", { option: "link" });
}
const rString = (s) => JSON.stringify(s);
const glmNb = {
    arity: 3,
    options: keys("link", "link.power", "start", "weights", "offset", "contrasts", "levels", "initTheta", "maxit", "intercept", "naAction"),
    write(args, draft) {
        const options = optionsOf(args[2], draft);
        if (options === undefined)
            return undefined;
        const { link, start, weights, offset, contrasts, levels, initTheta, maxit, intercept, naAction } = options;
        draft.packages.add("MASS");
        draft.note("different-in-r", "without overdispersion the estimate of theta is infinite: R stops at a large number.", { difference: "D1410" });
        draft.note("different-in-r", "for data far from the start R's refits can stop with an error, or theta at another value.", { difference: "D1413" });
        if (maxit !== undefined)
            draft.note("different-in-r", "the code has a limit of its own, that takes R to the solution.", { option: "maxit" });
        const shared = [
            start === undefined ? "" : ((c) => c && rArg("start", c))(kindCode(start, "sample", "start", draft, "start")), nbLink(link, draft),
            initTheta === undefined ? "" : ((c) => c && rArg("init.theta", c))(kindCode(initTheta, "number", "initTheta", draft, "initTheta")), "control = glm.control(epsilon = 1e-10, maxit = 100)",
        ];
        if (typeof args[0] === "string") {
            if (intercept !== undefined || offset !== undefined)
                return draft.refuse("option", "with a formula, write '- 1' and offset(...) in it: glm.nb has no such arguments", { option: intercept !== undefined ? "intercept" : "offset" });
            const frame = modelFrameCode(args[0], args[1], { levels, columns: typeof weights === "string" ? [weights] : [] }, draft);
            return frame && callOf("MASS::glm.nb", [frame.formula, rArg("data", frame.data), weights === undefined ? "" : rArg("weights", rowValuesCode(weights)), contrastsOption(contrasts, CONTRASTS, draft), naActionOption(naAction, draft), ...shared]);
        }
        const other = Object.entries({ contrasts, levels, naAction }).find(([, v]) => v !== undefined)?.[0];
        if (other !== undefined)
            return draft.refuse("option", `'${other}' belongs to the form with a formula`, { option: other });
        const x = args[0];
        const matrix = covariates(isVector(x) && !isRef(x) && !isVector(x[0]) ? Array.from(x, (v) => [v]) : x, draft);
        const y = sampleCode(args[1], "y", draft);
        const off = offset === undefined ? undefined : sampleCode(offset, "offset", draft);
        if (matrix === undefined || y === undefined || (offset !== undefined && off === undefined))
            return undefined;
        const terms = [matrix.terms, ...(intercept === false ? ["0"] : []), ...(off === undefined ? [] : ["offset(off)"])];
        const data = rCall("list", [rArg("y", y), ...matrix.columns.map(([k, c]) => rArg(k, c)), ...(off === undefined ? [] : [rArg("off", off)])]);
        return callOf("MASS::glm.nb", [`y ~ ${terms.join(" + ")}`, rArg("data", data), weights === undefined ? "" : ((c) => c && rArg("weights", c))(kindCode(weights, "sample", "weights", draft, "weights")), ...shared]);
    },
};
/** theta.ml(fit) or theta.ml(y, mu, [dfr], weights) */
const theta = (r, dfr) => ({
    arity: dfr ? 4 : 3,
    options: keys("weights"),
    data: [0],
    optionsAt: () => (dfr ? 3 : 2),
    write(args, draft) {
        draft.packages.add("MASS");
        draft.note("different-in-r", "without overdispersion the estimate is infinite: R gives a large number or 0.", { difference: "D1410" });
        const close = ["limit = 100", "eps = 1e-12"];
        if (args.length === 1) {
            draft.note("different-in-r", "for a fit with weights R's estimate takes every weight as 1.", { difference: "D1407" });
            return callOf(r, [kindCode(args[0], "fit", "fit", draft), ...close]);
        }
        const options = optionsOf(args[dfr ? 3 : 2], draft);
        if (options === undefined)
            return undefined;
        return callOf(r, [sampleCode(args[0], "y", draft), sampleCode(args[1], "mu", draft), ...(dfr ? [kindCode(args[2], "number", "dfr", draft)] : []), ...written({ weights: { kind: "sample", name: "weights" } }, options, draft), ...close]);
    },
});
const marginCode = (margin, draft) => {
    if (isRef(margin))
        return margin.text;
    if (!isVector(margin))
        return draft.refuse("value", "the margins must be an array of arrays");
    return rCall("list", Array.from(margin, (m) => rVector(isVector(m) ? m : [m])));
};
const startTable = (start, table, draft) => {
    const c = kindCode(start, "sample", "start", draft, "start");
    return c && rArg("start", isRef(start) ? c : `array(${c}, dim(${table}))`);
};
const loglin = {
    arity: 3,
    data: [0],
    optionsAt: () => 2,
    options: keys("start", "eps", "iter"),
    write([table, margin, given], draft) {
        const options = optionsOf(given, draft);
        const t = kindCode(table, "contingency", "table", draft);
        const margins = marginCode(margin, draft);
        if (options === undefined || t === undefined || margins === undefined)
            return undefined;
        return callOf("loglin", [t, rArg("margin", margins), options.start === undefined ? "" : startTable(options.start, t, draft), "fit = TRUE", ...written({ eps: num("eps"), iter: num("iter") }, options, draft), "param = TRUE", "print = FALSE"]);
    },
};
const loglm = {
    arity: 3,
    data: [1],
    optionsAt: () => 2,
    options: keys("start", "eps", "iter", "levels"),
    write([formula, data, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { start, levels } = options;
        draft.packages.add("MASS");
        const more = (table) => [start === undefined ? "" : startTable(start, table, draft), ...written({ eps: num("eps"), iter: num("iter") }, options, draft), "fitted = TRUE"];
        const oneSided = typeof formula === "string" && /^\s*~/.test(formula);
        if (typeof formula !== "string")
            return draft.refuse("form", "the formula must be a string");
        // (a name can stand for either: a data frame has its frequencies on the left of the formula)
        if ((isRef(data) && oneSided) || (isObject(data) && !isRef(data) && isVector(data.counts))) {
            if (levels !== undefined)
                return draft.refuse("option", "the levels of a table are its dimnames", { option: "levels" });
            // (a number stands for a dimension: a name, for the check of the formula)
            if (formulaOption(formula.replace(/(?<!\^\s*)(?<![A-Za-z0-9._])(\d+)(?![A-Za-z0-9._])/g, ".v$1"), "formula", false, draft) === undefined)
                return undefined;
            const t = kindCode(data, "contingency", "data", draft);
            return t && callOf("MASS::loglm", [formulaText(formula), rArg("data", t), ...more(t)]);
        }
        if (start !== undefined)
            return draft.refuse("option", "'start' goes with a table", { option: "start" });
        draft.note("level-order", "R uses the levels of the factors in their order, rStats.js sorts them unless 'levels' is given.", { difference: "D0773" });
        const frame = modelFrameCode(formula, data, { levels }, draft);
        return frame && callOf("MASS::loglm", [frame.formula, rArg("data", frame.data), ...more("")]);
    },
};
const GEE_FAMILIES = new Set(["quasi", "quasibinomial", "quasipoisson", "inverse.gaussian", "negative.binomial"]);
const geeglm = {
    arity: 3,
    options: {
        ...keys("id", "waves", "family", "family.family", "family.link", "levels", "link", "corstr", "std.err", "zcor", "weights", "offset", "scale.fix", "scale.value", "epsilon", "maxit", "naAction"),
        "family.variance": "refused", "family.theta": "refused", "family.thetaEstimated": "refused", "family.link.power": "refused", "link.power": "refused",
    },
    write([formula, data, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { id, waves, family, link, levels, weights, offset, naAction, epsilon, maxit } = options;
        if (options["scale.fix"] === true)
            return draft.refuse("different-in-r", "geepack holds the scale at its starting value, whatever 'scale.value'.", { option: "scale.fix", difference: "D1263" });
        const name = isObject(family) && !isRef(family) ? family.family : family;
        const linkName = link ?? (isObject(family) && !isRef(family) ? family.link : undefined);
        if (GEE_FAMILIES.has(name) || isObject(linkName) || linkName === "cauchit" || linkName === "sqrt")
            return draft.refuse("not-in-r", "geepack does not take this family or link", { option: GEE_FAMILIES.has(name) ? "family" : "link", difference: "D1265" });
        const fam = familyCode(family, link, draft);
        const columns = [id, waves, weights, offset].filter((v) => typeof v === "string");
        const response = typeof formula === "string" ? formula.split("~")[0].trim() : "";
        const own = isObject(levels) ? { ...levels } : undefined;
        const coded = own?.[response];
        if (coded !== undefined)
            delete own[response];
        if (coded !== undefined && (!isObject(data) || isRef(data)))
            return draft.refuse("form", "geepack needs the response as 0 and 1: code it in R", { option: "levels", difference: "D1490" });
        const frame = modelFrameCode(formula, data, { levels: own, columns }, draft);
        if (id === undefined)
            return draft.refuse("value", "'id' is needed", { option: "id" });
        if (fam === undefined || frame === undefined)
            return undefined;
        const rows = (key, v) => (v === undefined ? "" : rArg(key, rowValuesCode(v)));
        let frameData = frame.data;
        if (coded !== undefined)
            frameData = rCall("transform", [frame.data, rArg(rName(response), eventCode(rName(response), coded))]);
        const clusters = typeof id === "string" ? id : undefined;
        const labels = clusters !== undefined && isObject(data) && !isRef(data) && isVector(data[clusters]) && Array.prototype.some.call(data[clusters], (v) => typeof v === "string");
        draft.packages.add("geepack");
        draft.setup.push("library(geepack)");
        if (options["scale.value"] !== undefined)
            draft.note("different-in-r", "'scale.value' has no effect without 'scale.fix': the code leaves it out.", { option: "scale.value", difference: "D1263" });
        draft.note("different-in-r", "geepack takes the rows of one 'id' that follow each other as a cluster: sort the data by it. It stops where a variable has missing values.", { option: "id", difference: "D1266" });
        if (options.zcor !== undefined && options.corstr !== "userdefined" && options.corstr !== "fixed")
            return draft.refuse("option", "'zcor' belongs to the structures \"userdefined\" and \"fixed\"", { option: "zcor" });
        const control = written({ epsilon: num("epsilon"), maxit: num("maxit") }, { epsilon: epsilon ?? 1e-12, maxit: maxit ?? 100 }, draft);
        return callOf("geeglm", [
            frame.formula, fam.text === undefined ? "" : rArg("family", fam.text), rArg("data", frameData), rows("weights", weights), rows("offset", offset), rArg("id", labels ? rCall("factor", [rName(clusters)]) : typeof id === "string" ? rName(id) : groupCode(id, undefined, draft, "id") ?? ""), rows("waves", waves),
            ...written({ zcor: { kind: "table", name: "zcor" }, corstr: oneOf("corstr", "independence", "exchangeable", "ar1", "unstructured", "userdefined", "fixed"), "scale.fix": flag("scale.fix"), "std.err": oneOf("std.err", "san.se", "jack", "j1s", "fij") }, options, draft),
            naActionOption(naAction, draft), control.includes(undefined) ? undefined : rArg("control", rCall("geese.control", control)),
        ]);
    },
};
const geeAnova = {
    arity: 2,
    options: keys("test"),
    optionsAt: (args) => (isRef(args[1]) ? 2 : 1),
    write([one, other], draft) {
        draft.packages.add("geepack");
        draft.setup.push("library(geepack)");
        if (!isRef(other))
            draft.note("different-in-r", "for a fit with jackknife standard errors geepack's sequential table uses the sandwich covariance.", { difference: "D1648" });
        const options = isRef(other) ? {} : optionsOf(other, draft);
        return options && callOf("anova", [kindCode(one, "fit", "fit", draft), isRef(other) ? other.text : "", ...written({ test: oneOf("test", "Wald") }, options, draft)]);
    },
};
const GLMNET = {
    family: oneOf("family", "gaussian", "binomial", "poisson", "multinomial"), typeMultinomial: oneOf("type.multinomial", "ungrouped", "grouped"), alpha: num("alpha"), lambda: { kind: "numbers", name: "lambda" }, nlambda: num("nlambda"), lambdaMinRatio: num("lambda.min.ratio"),
    standardize: flag("standardize"), intercept: flag("intercept"), weights: { kind: "sample", name: "weights" }, offset: { kind: "table", name: "offset" }, penaltyFactor: { kind: "sample", name: "penalty.factor" }, lowerLimits: { kind: "numbers", name: "lower.limits" },
    upperLimits: { kind: "numbers", name: "upper.limits" }, dfmax: num("dfmax"), pmax: num("pmax"), maxit: num("maxit"), thresh: num("thresh"),
};
const glmnet = (r, more, own = {}) => ({
    arity: 3,
    options: { ...keys(...Object.keys(GLMNET), ...Object.keys(more), "levels"), fdev: "refused", devmax: "refused", ...own },
    write([x, y, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { levels, fdev, devmax, foldid, lowerLimits, upperLimits } = options;
        const setting = fdev !== undefined ? "fdev" : devmax !== undefined ? "devmax" : undefined;
        if (setting !== undefined)
            return draft.refuse("option", "glmnet has this setting for the whole session: glmnet.control() in R", { option: setting });
        if (lowerLimits === 0 || upperLimits === 0)
            draft.note("different-in-r", "with a limit of exactly 0 R does not end its path early.", { option: lowerLimits === 0 ? "lowerLimits" : "upperLimits", difference: "D1274" });
        const matrix = kindCode(x, "matrix", "x", draft);
        const classes = isObject(levels) && levels.y !== undefined ? { g: levels.y } : undefined;
        const strings = isVector(y) && Array.prototype.some.call(y, (v) => typeof v === "string");
        const response = classes !== undefined || strings ? groupCode(y, classes, draft) : kindCode(y, "vector", "y", draft);
        const folds = foldid === undefined ? [] : [((c) => c && rArg("foldid", c))(isRef(foldid) || !isVector(foldid) ? kindCode(foldid, "sample", "foldid", draft, "foldid") : rVector(((ids) => ids.map((v) => [...new Set(ids)].sort((a, b) => a - b).indexOf(v) + 1))(Array.from(foldid))))];
        return callOf(r, [matrix, response, ...written({ ...GLMNET, ...more }, { ...options, thresh: options.thresh ?? 1e-14, maxit: options.maxit ?? 1e6 }, draft), ...folds]);
    },
});
const btm = {
    arity: 2,
    data: [0],
    optionsAt: () => 1,
    options: { ...keys("outcome", "player1", "player2", "formula", "predictors", "levels", "contestCovariates", "refcat", "link") },
    write([contests, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { outcome, player1, player2, formula, predictors, levels, contestCovariates, refcat, link } = options;
        for (const [option, v] of Object.entries({ player1, player2 }))
            if (typeof v !== "string")
                return draft.refuse("value", `'${option}' must be the name of a column`, { option });
        const pair = isVector(outcome) ? Array.from(outcome) : [outcome];
        if (!pair.every((c) => typeof c === "string") || pair.length > 2)
            return draft.refuse("value", "'outcome' must be the name of a column, or two of them", { option: "outcome" });
        if (isObject(levels) && levels.outcome !== undefined)
            return draft.refuse("option", "code the outcome as 1 and 0 in R", { option: "levels" });
        const extra = contestCovariates === undefined ? [] : isObject(contestCovariates) ? Object.entries(contestCovariates) : undefined;
        if (extra === undefined || !extra.every(([, v]) => isVector(v) && v.length === 2 && Array.prototype.every.call(v, (c) => typeof c === "string")))
            return draft.refuse("option", "the contest-level variables must be pairs of columns", { option: "contestCovariates" });
        const columns = [...new Set([...pair, player1, player2, ...extra.flatMap(([, v]) => Array.from(v))])];
        const data = columnsCode(contests, columns, draft);
        if (data === undefined)
            return undefined;
        let players;
        const listed = isObject(levels) ? levels.players : levels;
        if (listed !== undefined)
            players = kindCode(listed, "vector", "levels", draft, "levels") ?? "";
        else if (isObject(contests) && !isRef(contests) && [player1, player2].every((k) => isVector(contests[k]))) {
            const all = [player1, player2].flatMap((k) => Array.from(contests[k]));
            players = rVector([...new Set(all)].sort((a, b) => compareCodePoints(String(a), String(b))));
        }
        else {
            players = `sort(unique(c(as.character(d$${rName(player1)}), as.character(d$${rName(player2)}))))`;
            draft.note("level-order", "R sorts the players by its locale, rStats.js by code point: give 'levels'.", { option: "levels", difference: "D0450" });
        }
        const terms = typeof formula === "string" && /^\s*~/.test(formula) ? formula.trim().slice(1).split("+").map((t) => t.trim()) : undefined;
        const known = (t) => t === ".." || /^\(\s*1\s*\|\s*\.\.\s*\)$/.test(t) || isName(t.replace(/\[\s*\.\.\s*\]$/, ""));
        if (formula !== undefined && terms?.every(known) !== true)
            return draft.refuse("formula", "the formula must have terms of btm only, without a response: \"~ x[..] + (1 | ..)\"", { option: "formula" });
        draft.packages.add("BradleyTerry2");
        const side = (column, i) => {
            const f = rCall("factor", [`d$${rName(column)}`, "levels = players"]);
            return extra.length === 0 ? f : rCall("data.frame", [rArg("..", f), ...extra.map(([k, v]) => rArg(rName(k), `d$${rName(v[i])}`)), "check.names = FALSE"]);
        };
        const more = predictors === undefined ? undefined : isRef(predictors) ? predictors.text : isObject(predictors) ? columnsCode(predictors, Object.keys(predictors), draft) : undefined;
        const response = pair.length === 2 ? rCall("cbind", pair.map((c) => `d$${rName(c)}`)) : `d$${rName(pair[0])}`;
        const call = callOf("BradleyTerry2::BTm", [
            response, side(player1, 0), side(player2, 1), terms === undefined ? "" : `~ ${terms.join(" + ")}`, refcat === undefined ? "" : ((c) => c && rArg("refcat", c))(kindCode(refcat, "scalar", "refcat", draft, "refcat")),
            link === undefined ? "" : ((c) => c && rArg("family", rCall("binomial", [c])))(kindCode(link, ["logit", "probit", "cauchit"], "link", draft, "link")), more === undefined ? "" : rArg("data", rCall("list", [rArg("predictors", more)])),
        ]);
        return call && `local({ d <- ${data}; players <- ${players}; ${call} })`;
    },
};
const seContrast = {
    arity: 3,
    optionsAt: () => 2,
    options: keys("coef"),
    write([given, contrast, more], draft) {
        const options = optionsOf(more, draft);
        if (options === undefined)
            return undefined;
        const rows = isVector(contrast) && !isRef(contrast) ? Array.from(contrast) : undefined;
        const groups = rows?.every((r) => isVector(r) && Array.prototype.every.call(r, (v) => typeof v === "boolean"));
        const object = isRef(contrast) ? contrast.text : groups === true ? rCall("list", rows.map((r) => rVector(r))) : kindCode(contrast, "matrix", "contrast", draft);
        return callOf("se.contrast", [kindCode(given, "fit", "fit", draft), object, ...written({ coef: { kind: "sample", name: "coef" } }, options, draft)]);
    },
};
/** Functions that take the data beside the fit */
const withData = (entry) => ({ ...entry, arity: 3, data: [0, 1], optionsAt: () => 2, write: ([given, , options], draft) => entry.write([given, options], draft) });
const AOV = { message: "R has this for fits of aov() only." };
const selfStart = (r, count) => simple({ r, args: Array.from({ length: count }, (_, i) => (i === 0 || (r === "SSfol" && i === 1) ? "numbers" : "number")), wrap: (call) => `as.vector(${call})` });
const psi = (r, ...constants) => simple({ r, args: ["numbers"], options: { ...Object.fromEntries(constants.map((k) => [k, num(k)])), deriv: num("deriv") } });
const simulated = simple({
    r: "simulate", args: ["fit"], data: [0], options: { nsim: num("nsim"), seed: num("seed") }, notes: [{ code: "random", message: "Without 'seed' the values follow set.seed(), as setSeed() of rStats.js with the same number." }],
});
const qvcalc = {
    arity: 1,
    options: {},
    data: [0],
    write([given], draft) {
        draft.packages.add("qvcalc");
        if (!isObject(given) || isRef(given)) {
            draft.packages.add("BradleyTerry2");
            const c = kindCode(given, "fit", "object", draft);
            return c && rCall("qvcalc::qvcalc", [c]);
        }
        const { estimate, vcov, names } = given;
        const labels = isVector(names) ? rVector(names) : undefined;
        const matrix = kindCode(vcov, "matrix", "vcov", draft);
        const estimates = kindCode(estimate, "sample", "estimate", draft);
        if (matrix === undefined || estimates === undefined)
            return undefined;
        return rCall("qvcalc::qvcalc", [labels === undefined ? matrix : `${matrix.slice(0, -1)}, dimnames = list(${labels}, ${labels}))`, rArg("estimates", estimates)]);
    },
};
export const REGRESSION = {
    clm,
    clmAnova,
    clmConfint: {
        arity: 2,
        options: keys("method", "level", "parm"),
        write([given, more], draft) {
            const options = optionsOf(more, draft);
            if (options === undefined)
                return undefined;
            draft.packages.add("ordinal");
            draft.setup.push("library(ordinal)");
            if (options.method !== "wald")
                draft.note("different-in-r", "R's limits come from a spline through its profile: they agree to about 4 digits.", { difference: "D1289" });
            const call = callOf("confint", [kindCode(given, "fit", "fit", draft), ...written({ level, method: { ...type("profile", "wald"), code: (c) => (c === '"wald"' ? '"Wald"' : c) } }, options, draft)]);
            return call && rowsOf(call, options.parm === undefined ? undefined : kindCode(options.parm, PARM.kind, "parm", draft, "parm"));
        },
    },
    clmConvergence: ofFit("ordinal::convergence", "ordinal"),
    clmNominalTest: scoped("ordinal::nominal_test"),
    clmScaleTest: scoped("ordinal::scale_test"),
    clmPredict: predictOf("ordinal", { type: type("prob", "class", "cum.prob", "linear.predictor"), seFit: flag("se.fit"), interval: flag("interval"), level }),
    clmSlice: ofFit("ordinal::slice", "ordinal", { parm: { kind: "values", name: "parm" }, lambda: num("lambda"), grid: num("grid"), quadApprox: flag("quad.approx") }),
    clmSummary: ofFit("summary", "ordinal"),
    clmVcov: ofFit("vcov", "ordinal"),
    polrAnova: anovaOf("MASS"),
    polrVcov: ofFit("vcov", "MASS"),
    multinom,
    multinomAnova: anovaOf("nnet"),
    multinomConfint: ofFit("confint", "nnet", { level }),
    multinomPredict: predictOf("nnet", { type: type("class", "probs") }, { notes: [{ message: "ties between classes are broken at random.", difference: "D0745" }] }),
    multinomSummary: ofFit("summary", "nnet", {}, { always: ["Wald.ratios = TRUE"] }),
    multinomVcov: ofFit("vcov", "nnet"),
    loglin,
    loglm,
    loglmAnova: anovaOf("MASS"),
    loglmResiduals: ofFit("residuals", "MASS", { type: type("deviance", "pearson", "response") }),
    glmNb,
    glmNbAnova: anovaOf("MASS"),
    thetaMl: theta("MASS::theta.ml", false),
    thetaMd: theta("MASS::theta.md", true),
    thetaMm: theta("MASS::theta.mm", true),
    negativeBinomial: {
        arity: 2,
        options: keys("power"),
        optionsAt: () => 1,
        write([size, link], draft) {
            const c = kindCode(size, "number", "theta", draft);
            if (size === Infinity)
                return draft.refuse("different-in-r", "R's family with an infinite theta gives no fit.", { difference: "D1417" });
            draft.packages.add("MASS");
            return callOf("MASS::negative.binomial", [c, nbLink(link, draft)]);
        },
    },
    nls,
    nlsAnova: anovaOf(),
    nlsConfint,
    nlsPredict: predictOf(undefined, {}),
    nlsSummary: ofFit("summary", undefined),
    nlsVcov: ofFit("vcov", undefined),
    getInitial: {
        arity: 2,
        options: {},
        data: [1],
        write([formula, data], draft) {
            const model = nlsFormulaCode(formula, "response ~ SSlogis(...)", draft);
            if (model === undefined)
                return undefined;
            const frame = isRef(data) ? data.text : isObject(data) ? columnsCode(data, Object.keys(data), draft) : draft.refuse("form", "the data must be an object of columns or an R expression (ref)");
            draft.note("different-in-r", "R's starting values agree with the least-squares fit to about 7 digits, and are others where x has ties (SSlogis) or for SSfol.", { difference: "D0919" });
            return frame && rCall("getInitial", [model, rArg("data", frame)]);
        },
    },
    SSasymp: selfStart("SSasymp", 4),
    SSasympOff: selfStart("SSasympOff", 4),
    SSasympOrig: selfStart("SSasympOrig", 3),
    SSbiexp: selfStart("SSbiexp", 5),
    SSfol: selfStart("SSfol", 5),
    SSfpl: selfStart("SSfpl", 5),
    SSgompertz: selfStart("SSgompertz", 4),
    SSlogis: selfStart("SSlogis", 4),
    SSmicmen: selfStart("SSmicmen", 3),
    SSweibull: selfStart("SSweibull", 5),
    mle,
    mleProfile,
    mleConfint,
    mleSummary: ofFit("summary", "stats4"),
    rlm,
    rlmSummary: ofFit("summary", "MASS"),
    rlmVcov: ofFit("vcov", "MASS"),
    psiHuber: psi("MASS::psi.huber", "k"),
    psiHampel: psi("MASS::psi.hampel", "a", "b", "c"),
    psiBisquare: psi("MASS::psi.bisquare", "c"),
    rq,
    rqAnova: simple({
        r: "anova", args: ["fit", { kind: "scalar", optional: true, code: (c, v) => (typeof v === "boolean" ? `joint = ${c}` : c) }], data: [0, 1], packages: ["quantreg"], setup: ["library(quantreg)"],
        notes: [{ message: "a test of nested fits of one quantile takes the smaller one second in rStats.js, in any order in R." }],
    }),
    rqPredict: predictOf("quantreg", {}, { args: 2 }),
    rqPredictInterval: predictOf("quantreg", { interval: oneOf("interval", "none", "confidence"), type: type("none", "direct", "percentile"), level }, { args: 2, notes: [{ message: "the types \"direct\" and \"percentile\" depend on the method of the standard errors, and \"percentile\" on random numbers.", option: "type" }] }),
    rqSummary: {
        arity: 2,
        options: { ...keys("se", "R", "bsmethod", "covariance", "level", "iid") },
        write([given, more], draft) {
            const options = optionsOf(more, draft);
            if (options === undefined)
                return undefined;
            const { se = "nid" } = options;
            draft.packages.add("quantreg");
            draft.setup.push("library(quantreg)");
            if (se === "boot")
                draft.note("random", "The bootstrap draws random numbers: set.seed() before the call and setSeed() of rStats.js with the same number give the same values.", { option: "se" });
            if (se === "rank")
                draft.note("different-in-r", "the rank intervals of R depend on the units of the data.", { option: "se", difference: "D1552" });
            return callOf("summary", [
                kindCode(given, "fit", "fit", draft),
                ...written({ se: oneOf("se", "nid", "rank", "ker", "boot"), R: num("R"), bsmethod: oneOf("bsmethod", "xy"), covariance: flag("covariance"), level: num("alpha", (c) => `1 - ${c}`), iid: flag("iid") }, { ...options, se, ...(se === "rank" || options.level === undefined ? {} : { level: undefined }) }, draft),
            ]);
        },
    },
    tobit,
    tobitSummary: ofFit("summary", "AER"),
    betareg,
    betaregSummary: ofFit("summary", "betareg"),
    betaregConfint: ofFit("confint", "betareg", { level }),
    betaregPredict: predictOf("betareg", { type: type("response", "link", "precision", "variance", "parameters", "density", "probability", "quantile"), at: { kind: "numbers", name: "at" }, elementwise: flag("elementwise") }),
    betaregResiduals: ofFit("residuals", "betareg", { type: type("quantile", "deviance", "pearson", "response", "weighted", "sweighted", "sweighted2") }),
    geeglm,
    geeAnova,
    geeSummary: ofFit("summary", "geepack"),
    geeQIC: ofFit("geepack::QIC", "geepack"),
    geePredict: predictOf("geepack", { type: type("link", "response") }, { refused: { newoffset: "predict of a geeglm fit has no such argument: put the offset in the formula and the new data" } }),
    geeVcov: {
        arity: 2,
        options: keys("type"),
        write([given, more], draft) {
            const options = optionsOf(more, draft);
            const c = kindCode(given, "fit", "fit", draft);
            if (options === undefined || c === undefined)
                return undefined;
            const which = kindCode(options.type ?? "robust", ["robust", "naive"], "type", draft, "type");
            draft.packages.add("geepack");
            draft.setup.push("library(geepack)");
            return which && (which === '"naive"' ? `${operand(c)}$geese$vbeta.naiv` : rCall("vcov", [c]));
        },
    },
    glmnet: glmnet("glmnet::glmnet", {}),
    cvGlmnet: glmnet("glmnet::cv.glmnet", { typeMeasure: oneOf("type.measure", "deviance", "mse", "mae", "class", "auc"), grouped: flag("grouped"), keep: flag("keep") }, { foldid: "written" }),
    glmnetCoef: simple({ r: "coef", args: ["fit", { kind: "numbers", name: "s", optional: true }], data: [0], packages: ["glmnet"], setup: ["library(glmnet)"] }),
    glmnetPredict: simple({
        r: "predict", args: ["fit", { kind: "matrix", name: "newx" }], data: [0, 1], optionsAt: () => 2, packages: ["glmnet"], setup: ["library(glmnet)"],
        options: { s: { kind: "numbers", name: "s" }, type: type("link", "response", "class", "nonzero"), offset: { kind: "table", name: "newoffset" } },
        check(_args, { offset }, draft) {
            if (offset !== undefined)
                draft.note("different-in-r", "for a fit without an offset R leaves the new one out, rStats.js adds it.", { option: "offset", difference: "D1271" });
            return true;
        },
    }),
    btm,
    btAbilities: ofFit("BradleyTerry2::BTabilities", "BradleyTerry2"),
    countsToBinomial: {
        arity: 2,
        options: {},
        data: [0],
        write([table, levels], draft) {
            const c = kindCode(table, "matrix", "table", draft);
            const names = kindCode(levels, "vector", "levels", draft);
            draft.packages.add("BradleyTerry2");
            return c && names && rCall("BradleyTerry2::countsToBinomial", [rCall("as.table", [isRef(table) ? c : `${c.slice(0, -1)}, dimnames = list(${names}, ${names}))`])]);
        },
    },
    qvcalc,
    worstErrors: simple({ r: "qvcalc::worstErrors", args: ["fit"], data: [0] }),
    line: simple({ r: "line", args: ["sample", { kind: "sample", optional: true }], options: { iter: num("iter") }, optionsAt: () => 2 }),
    alias: ofFit("alias", undefined, { complete: flag("complete"), partial: flag("partial") }),
    dummyCoef: withData(ofFit("dummy.coef", undefined, { useNa: flag("use.na"), contrasts: { ignored: true } })),
    modelTables: withData(ofFit("model.tables", undefined, { type: type("effects", "means"), se: flag("se"), cterms: { kind: "names", name: "cterms" } }, { notes: [AOV] })),
    proj: ofFit("proj", undefined, { onedf: flag("onedf"), unweightedScale: flag("unweighted.scale") }),
    replications: {
        arity: 2,
        options: {},
        data: [1],
        write([formula, data], draft) {
            const frame = modelFrameCode(formula, data, { oneSided: typeof formula === "string" && /^\s*~/.test(formula) }, draft);
            return frame && rCall("replications", [frame.formula, rArg("data", isRef(data) ? frame.data : `${frame.data.slice(0, -1)}, stringsAsFactors = TRUE)`)]);
        },
    },
    seContrast,
    simulateLm: simulated,
    simulateGlm: simulated,
};
