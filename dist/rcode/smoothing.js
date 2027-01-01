// The R code of the smoothers and splines (rCode).
//
// Written for rStats.js (no ported code) from the help pages of stats (loess, smooth.spline, supsmu, ksmooth, runmed,
// smooth, smoothEnds, isoreg, ppr) and splines.
import { sampleCode } from "./data.js";
import { modelFrameCode } from "./frame.js";
import { callOf, naActionOption, optionsOf, rowValuesCode } from "./options.js";
import { flag, kindCode, none, num, oneOf, simple } from "./simple.js";
import { covariates } from "./survival.js";
import { isRef, isVector, rArg, rCall, rVector } from "./text.js";
const numbers = (name) => ({ kind: "numbers", name });
const splines = (r, spec) => simple({ r, args: ["sample"], packages: ["splines"], setup: ["library(splines)"], ...spec });
const ofSpline = (r, more = {}) => splines(r, { args: ["fit"], data: [0], ...more });
const FAMILY = oneOf("family", "gaussian", "symmetric");
const CONTROL = {
    surface: oneOf("surface", "interpolate", "direct"), statistics: oneOf("statistics", "approximate", "exact", "none"),
    traceHat: oneOf("trace.hat", "exact", "approximate"), cell: num("cell"), iterations: num("iterations"),
};
const loess = {
    arity: 3,
    data: [1],
    optionsAt: () => 2,
    options: Object.fromEntries(["span", "enpTarget", "degree", "parametric", "dropSquare", "normalize", "family", "weights", "naAction", ...Object.keys(CONTROL)].map((k) => [k, "written"])),
    write([first, second, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { weights, naAction, family, span, surface, statistics } = options;
        let formula, data, terms;
        if (typeof first === "string") {
            const frame = modelFrameCode(first, second, {}, draft);
            if (frame === undefined)
                return undefined;
            ({ formula, data } = frame);
            terms = formula.slice(formula.indexOf("~") + 1).split(/[+*]/).map((t) => t.trim());
        }
        else {
            if (naAction !== undefined)
                return draft.refuse("option", "'naAction' belongs to the form with a formula", { option: "naAction" });
            const one = isVector(first) && !isRef(first) && !isVector(first[0]);
            const matrix = one ? { terms: "x", columns: [["x", rVector(first)]] } : covariates(first, draft);
            const y = sampleCode(second, "y", draft);
            if (matrix === undefined || y === undefined)
                return undefined;
            terms = matrix.terms.split("+").map((t) => t.trim());
            formula = `y ~ ${matrix.terms}`;
            data = rCall("list", [rArg("y", y), ...matrix.columns.map(([k, c]) => rArg(k, c))]);
        }
        if (typeof span === "number" && span > 1 && terms.length !== 2)
            return draft.refuse("different-in-r", "for a span above 1 R widens the neighbourhood by sqrt(span) for every number of predictors.", { option: "span", difference: "D0904" });
        if (terms.length > 1 && surface === "interpolate")
            draft.note("different-in-r", "with several predictors rStats.js fits at every point: so does the code.", { option: "surface", difference: "D0903" });
        if (family === "symmetric")
            draft.note("different-in-r", "s and the standard errors of the symmetric family are approximations in rStats.js.", { option: "family", difference: "D0905" });
        if (weights !== undefined)
            draft.note("different-in-r", "with unequal weights R's s, standard errors and F differ.", { option: "weights", difference: "D1671" });
        draft.note("different-in-r", "for very uneven x, or a value of x that many rows share, the interpolated surface of R can be far off: rStats.js then fits at every point.", { difference: "D1673" });
        const settings = { ...Object.fromEntries(Object.keys(CONTROL).map((k) => [k, options[k]])), statistics: statistics === "none" ? "none" : "exact", ...(terms.length > 1 ? { surface: "direct" } : {}) };
        const inner = Object.entries(CONTROL).filter(([k]) => settings[k] !== undefined).map(([k, a]) => ((c) => c && rArg(a.name, c))(kindCode(settings[k], a.kind, k, draft, k)));
        const names = (option) => {
            const v = options[option];
            if (v === undefined)
                return "";
            const list = isVector(v) && !isRef(v) ? Array.from(v, (i) => terms[i]) : undefined;
            if (list === undefined || list.includes(undefined))
                return draft.refuse("value", `'${option}' must be the positions of predictors`, { option });
            return rArg(option === "parametric" ? "parametric" : "drop.square", rVector(list));
        };
        const write = (key, a) => (options[key] === undefined ? "" : ((c) => c && rArg(a.name, c))(kindCode(options[key], a.kind, key, draft, key)));
        return callOf("loess", [
            formula, rArg("data", data), weights === undefined ? "" : rArg("weights", rowValuesCode(weights)), write("span", num("span")), write("enpTarget", num("enp.target")), write("degree", num("degree")),
            names("parametric"), names("dropSquare"), write("normalize", flag("normalize")), write("family", FAMILY), naActionOption(naAction, draft), inner.includes(undefined) ? undefined : rArg("control", rCall("loess.control", inner)),
        ]);
    },
};
const PPR = "R's fits come from the search of a program that its help page calls very sensitive: rStats.js searches in another way, and the fits differ by some per cent.";
const BASIS = { df: num("df"), knots: numbers("knots"), intercept: flag("intercept"), boundaryKnots: numbers("Boundary.knots") };
export const SMOOTHING = {
    loess,
    anovaLoess: simple({ r: "anova", args: [], rest: "fit", notes: [{ message: "rStats.js has the exact statistics: fit in R with control = loess.control(statistics = \"exact\").", difference: "D0902" }] }),
    predictLoess: simple({
        r: "predict", args: ["fit", { kind: "table", name: "newdata" }], data: [0, 1], optionsAt: () => 2, options: { se: flag("se") },
        notes: [{ message: "rStats.js has the exact statistics: fit in R with control = loess.control(statistics = \"exact\").", difference: "D0902" }],
    }),
    loessSmooth: simple({
        r: "loess.smooth", args: ["sample", "sample"], options: { span: num("span"), degree: num("degree"), family: FAMILY, evaluation: num("evaluation") },
        check(_args, { evaluation }, draft) {
            return !(typeof evaluation === "number" && evaluation < 1) || draft.refuse("different-in-r", "R returns no curve for 'evaluation' below 1.", { option: "evaluation", difference: "D1220" }) !== undefined;
        },
    }),
    ksmooth: simple({
        r: "ksmooth", args: ["sample", "sample"], options: { kernel: oneOf("kernel", "box", "normal"), bandwidth: num("bandwidth"), rangeX: numbers("range.x"), nPoints: num("n.points"), xPoints: { kind: "sample", name: "x.points" } },
    }),
    runmed: simple({
        r: "runmed", args: ["sample", "number"], options: { endrule: oneOf("endrule", "median", "keep", "constant"), naAction: oneOf("na.action", "+Big_alternate", "-Big_alternate", "na.omit", "fail") },
        check(_args, { naAction }, draft) {
            return naAction !== "na.omit" || draft.refuse("different-in-r", "R's values next to missing ones and to the ends are wrong with \"na.omit\".", { option: "naAction", difference: "D0908" }) !== undefined;
        },
    }),
    smoothEnds: simple({ r: "smoothEnds", args: ["sample", { kind: "number", optional: true }] }),
    smoothSpline: simple({
        r: "smooth.spline", args: ["sample", "sample"],
        options: {
            w: { kind: "sample", name: "w" }, df: num("df"), spar: num("spar"), lambda: num("lambda"), cv: flag("cv"), allKnots: flag("all.knots"), nknots: num("nknots"), dfOffset: num("df.offset"), penalty: num("penalty"),
            controlSpar: { name: "control.spar", nested: Object.fromEntries(["low", "high", "tol", "eps", "maxit"].map((k) => [k, num(k)])) }, tol: num("tol"),
        },
        check(_args, { nknots }, draft) {
            return !(typeof nknots === "number" && !Number.isInteger(nknots)) || draft.refuse("different-in-r", "R stops, or reads other memory, for a fractional 'nknots'.", { option: "nknots", difference: "D1476" }) !== undefined;
        },
        notes: [
            { message: "where the criterion is flat, or has two valleys, the two searches can stop at different points.", difference: "D1038" },
            { message: "where the curve goes through nearly all points R's criterion is lost to rounding.", difference: "D1709" },
        ],
    }),
    predictSmoothSpline: simple({ r: "predict", args: ["fit", { kind: "sample", name: "x" }], data: [0], options: { deriv: num("deriv") } }),
    nknotsSmspl: simple({ r: ".nknots.smspl", args: ["number"] }),
    supsmu: simple({
        r: "supsmu", args: ["sample", "sample"], options: { span: { kind: "scalar", name: "span" }, bass: num("bass"), wt: { kind: "sample", name: "wt" }, periodic: flag("periodic") },
        notes: [{ message: "with ties in x the curves can differ, with span \"cv\" by some per cent.", difference: "D0909" }],
    }),
    tukeySmooth: simple({ r: "smooth", args: ["sample"], options: { kind: oneOf("kind", "3RS3R", "3RSS", "3RSR", "3R", "3", "S"), twiceit: flag("twiceit"), endrule: oneOf("endrule", "Tukey", "copy"), doEnds: flag("do.ends") },
        check(_args, { kind = "3RS3R", endrule }, draft) {
            draft.note("different-in-r", "for some series R skips the stages after the splitting.", { difference: "D0907" });
            return endrule !== "copy" || !/S/.test(String(kind)) || kind === "S" || draft.refuse("different-in-r", "R applies \"copy\" to the first stage only.", { option: "endrule", difference: "D0907" }) !== undefined;
        } }),
    isoreg: simple({ r: "isoreg", args: ["sample", { kind: "sample", optional: true }] }),
    ppr: none(3, ["nterms", "maxTerms", "optlevel", "smMethod", "bass", "span", "df", "gcvpen", "weights", "betaScale"], PPR, { code: "different-in-r", difference: "D0946" }),
    pprPredict: none(2, [], PPR, { code: "different-in-r", difference: "D0946" }),
    bs: splines("bs", { options: { df: BASIS.df, knots: BASIS.knots, degree: num("degree"), intercept: BASIS.intercept, boundaryKnots: BASIS.boundaryKnots, warnOutside: flag("warn.outside") }, notes: [{ message: "with a knot beyond the boundary knots R's basis is another one.", difference: "D0833" }] }),
    ns: splines("ns", { options: BASIS }),
    predictBasis: ofSpline("predict", { args: ["fit", { kind: "sample", name: "newx" }] }),
    splineDesign: splines("splineDesign", { args: ["sample", "sample"], options: { ord: num("ord"), derivs: numbers("derivs"), outerOk: flag("outer.ok") } }),
    interpSpline: splines("interpSpline", { args: ["sample", "sample"], options: { bSpline: flag("bSpline") } }),
    periodicSpline: splines("periodicSpline", { args: ["sample", "sample"], options: { period: num("period"), ord: num("ord") } }),
    polySpline: ofSpline("polySpline"),
    backSpline: ofSpline("backSpline", { notes: [{ message: "R's inverse of a decreasing spline is wrong.", difference: "D0938" }] }),
    splineKnots: ofSpline("splineKnots"),
    splineOrder: ofSpline("splineOrder"),
    predictSpline: ofSpline("predict", { args: ["fit", { kind: "sample", name: "x" }], options: { deriv: num("deriv") } }),
};
