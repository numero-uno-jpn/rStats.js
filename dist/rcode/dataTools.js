// The R code of the other functions of rstats-js/descriptive (rCode): summaries, ranks and cells, data frames,
// contingency tables, and control charts.
//
// Written for rStats.js (no ported code) from the help pages of base, stats, graphics (hist), grDevices (boxplot.stats),
// DescTools (CoefVar, Gmean, MeanAD, Mode), car (powerTransform, yjPower), tidyr and qcc.
import { naLabels } from "../internal/missing.js";
import { compareCodePoints } from "../models/modelFrame.js";
import { isMissing, LEVEL_ORDER, noteLocale } from "./data.js";
import { modelFrameCode } from "./frame.js";
import { isObject, optionsOf } from "./options.js";
import { flag, kindCode, none, num, oneOf, simple } from "./simple.js";
import { isRef, isVector, rArg, rCall, rName, rScalar, rVector } from "./text.js";
const NA_RM = { naRm: flag("na.rm") };
const base = (r, args, options, more = {}) => simple({ r, args, ...(options === undefined ? {} : { options }), ...more });
const kinds = (kind, name) => ({ kind, name });
/** cor and cov: two arrays, matrices or data frames, the second one optional */
const correlation = (r) => base(r, ["columns", { kind: "columns", name: "y", optional: true }], {
    method: oneOf("method", "pearson", "kendall", "spearman"), use: oneOf("use", "everything", "all.obs", "complete.obs", "na.or.complete", "pairwise.complete.obs"),
}, {
    data: [],
    optionsAt: (args) => (args[2] === undefined && isObject(args[1]) && Object.keys(args[1]).every((k) => (k === "method" || k === "use") && !isVector(args[1][k])) ? 1 : 2),
});
const isLabels = (v) => isRef(v) || (isVector(v) && !Array.prototype.some.call(v, (w) => isVector(w) || isRef(w)));
/** Labels as a factor with every level given, those without rows too */
function factorCode(g, levels, what, draft) {
    if (levels !== undefined && !isVector(levels))
        return draft.refuse("value", `the levels of '${what}' must be an array`, { option: "levels" });
    const given = levels === undefined ? undefined : rVector(levels);
    if (isRef(g)) {
        if (given === undefined)
            draft.note("level-order", LEVEL_ORDER, { variables: [g.text], difference: "D0450" });
        return rCall("factor", [g.text, ...(given === undefined ? [] : [rArg("levels", given)])]);
    }
    if (!isVector(g))
        return draft.refuse("form", `'${what}' must be an array of labels or an R expression`);
    const labels = Array.from(naLabels(g), (v) => (isMissing(v) ? null : v));
    const strings = labels.filter((v) => typeof v === "string");
    const order = given ?? (strings.length > 0 ? rVector([...new Set(strings)].sort(compareCodePoints)) : undefined);
    return rCall("factor", [rVector(labels), ...(order === undefined ? [] : [rArg("levels", order)])]);
}
/** One grouping factor, or a list of several; the levels of the i-th under "name[i]" */
function groupsCode(g, levels, name, draft) {
    if (levels !== undefined && !isObject(levels))
        return draft.refuse("value", `the levels must be given as an object, { ${name}: [...] }`, { option: "levels" });
    const of = (key) => levels?.[key];
    if (isLabels(g))
        return factorCode(g, of(name), name, draft);
    if (!isVector(g))
        return draft.refuse("form", `'${name}' must be an array of labels, an array of such arrays, or an R expression`);
    const codes = Array.from(g, (v, i) => factorCode(v, of(`${name}[${i}]`), `${name}[${i}]`, draft));
    return codes.includes(undefined) ? undefined : rCall("list", codes);
}
const splitCode = {
    arity: 3,
    options: { drop: "written", levels: "written", sep: "written" },
    data: [0],
    write([x, f, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { drop, sep, levels } = options;
        const args = [
            kindCode(x, "data", "x", draft), groupsCode(f, levels, "f", draft),
            drop === undefined ? "" : kindCode(drop, "boolean", "drop", draft, "drop"), sep === undefined ? "" : kindCode(sep, "string", "sep", draft, "sep"),
        ];
        if (args.includes(undefined))
            return undefined;
        return rCall("split", [args[0], args[1], drop === undefined ? undefined : rArg("drop", args[2]), sep === undefined ? undefined : rArg("sep", args[3])]);
    },
};
const tapplyCode = {
    arity: 4,
    options: { levels: "written" },
    write([x, index, fun, given], draft) {
        const options = optionsOf(given, draft);
        const args = options && [kindCode(x, "vector", "x", draft), groupsCode(index, options.levels, "index", draft), kindCode(fun, "function", "fun", draft)];
        return args === undefined || args.includes(undefined) ? undefined : rCall("tapply", args);
    },
};
const aggregateCode = {
    arity: 4,
    options: { levels: "written" },
    data: [0, 1],
    write([x, by, fun, given], draft) {
        const options = optionsOf(given, draft);
        const code = kindCode(fun, "function", "fun", draft);
        if (options === undefined || code === undefined)
            return undefined;
        const { levels } = options;
        if (typeof x === "string") {
            const frame = modelFrameCode(x, by, { ...(levels === undefined ? {} : { levels }) }, draft);
            return frame && rCall("aggregate", [frame.formula, rArg("data", frame.data), rArg("FUN", code)]);
        }
        const data = kindCode(x, "frame", "x", draft);
        if (isRef(by))
            return data && rCall("aggregate", [data, by.text, rArg("FUN", code)]);
        if (!isObject(by))
            return draft.refuse("form", "'by' must be an object of labels or an R expression");
        if (levels !== undefined && !isObject(levels))
            return draft.refuse("value", "the levels must be given as an object", { option: "levels" });
        const groups = Object.entries(by).map(([k, v]) => ({ k, code: factorCode(v, levels?.[k], k, draft) }));
        if (data === undefined || groups.some((g) => g.code === undefined))
            return undefined;
        return rCall("aggregate", [data, rCall("list", groups.map((g) => rArg(rName(g.k), g.code))), rArg("FUN", code)]);
    },
};
const xtabsCode = {
    arity: 3,
    options: { weights: "written", addNA: "written", dropUnusedLevels: "written", levels: "written" },
    data: [1],
    write([formula, data, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { weights, levels, addNA, dropUnusedLevels } = options;
        if (typeof formula !== "string")
            return draft.refuse("form", "the formula must be a string");
        const oneSided = formula.trim().startsWith("~");
        if (weights !== undefined && !oneSided)
            return draft.refuse("value", "a formula with a left-hand side takes no weights", { option: "weights" });
        const frame = modelFrameCode(formula, data, { oneSided, ...(levels === undefined ? {} : { levels }), ...(typeof weights === "string" ? { columns: [weights] } : {}) }, draft);
        const left = weights === undefined ? "" : typeof weights === "string" ? rName(weights) : kindCode(weights, "sample", "weights", draft, "weights");
        const flags = [["addNA", addNA, "addNA"], ["dropUnusedLevels", dropUnusedLevels, "drop.unused.levels"]];
        const codes = flags.map(([key, v, name]) => {
            const code = v === undefined ? undefined : kindCode(v, "boolean", key, draft, key);
            return code && rArg(name, code);
        });
        if (frame === undefined || left === undefined || draft.unsupported.length > 0)
            return undefined;
        return rCall("xtabs", [`${left === "" ? "" : `${left} `}${frame.formula}`, rArg("data", frame.data), ...codes]);
    },
};
const addmarginsCode = {
    arity: 2,
    options: { margin: "written", fun: "written", name: "written" },
    data: [0],
    write([table, given], draft) {
        const options = optionsOf(given, draft);
        const code = kindCode(table, "contingency", "table", draft);
        if (options === undefined || code === undefined)
            return undefined;
        const { margin, fun, name } = options;
        const of = margin === undefined ? undefined : kindCode(margin, "values", "margin", draft, "margin");
        const summary = fun === undefined ? undefined : kindCode(fun, "function", "fun", draft, "fun");
        if (draft.unsupported.length > 0)
            return undefined;
        let list = summary;
        if (name !== undefined) {
            if (typeof name !== "string")
                return draft.refuse("value", "'name' must be a string", { option: "name" });
            const count = margin === undefined ? (isObject(table) && isVector(table.dim) ? table.dim.length : undefined) : isVector(margin) ? margin.length : 1;
            if (count === undefined)
                return draft.refuse("form", "with a name, give the margins, or the table as an object", { option: "name" });
            const one = rCall("list", [rArg(rName(name), summary ?? "sum")]);
            list = count === 1 ? one : rCall("rep", [one, String(count)]);
        }
        return rCall("addmargins", [code, of && rArg("margin", of), list && rArg("FUN", list), rArg("quiet", "TRUE")]);
    },
};
const ofTable = (r, optional) => base(r, ["contingency", { kind: "values", name: "margin", optional }], undefined, { data: [0] });
const paretoCode = {
    arity: 2,
    options: {},
    data: [0],
    write([data, names], draft) {
        let code;
        if (isObject(data) && !isRef(data))
            code = rCall("c", Object.entries(data).map(([k, v]) => rArg(rName(k), rScalar(v))));
        else {
            const values = kindCode(data, "sample", "data", draft);
            const labels = names === undefined ? undefined : kindCode(names, "vector", "names", draft);
            code = values && (labels === undefined ? values : rCall("setNames", [values, labels]));
        }
        if (code === undefined || draft.unsupported.length > 0)
            return undefined;
        draft.packages.add("qcc");
        return rCall("qcc::pareto.chart", [code, "plot = FALSE"]);
    },
};
const qqlineCode = {
    arity: 2,
    options: { probs: "written", qtype: "written", distribution: "written", datax: "written" },
    write([y, given], draft) {
        const options = optionsOf(given, draft);
        const data = kindCode(y, "sample", "y", draft);
        if (options === undefined || data === undefined)
            return undefined;
        const { probs, qtype, distribution, datax } = options;
        const p = probs === undefined ? "c(0.25, 0.75)" : kindCode(probs, "sample", "probs", draft, "probs");
        const type = qtype === undefined ? undefined : kindCode(qtype, "number", "qtype", draft, "qtype");
        const q = distribution === undefined ? "qnorm" : kindCode(distribution, "function", "distribution", draft, "distribution");
        if (datax !== undefined && typeof datax !== "boolean")
            return draft.refuse("value", "'datax' must be true or false", { option: "datax" });
        if (draft.unsupported.length > 0)
            return undefined;
        const sample = rCall("quantile", [data, p, type && rArg("type", type), "names = FALSE", "na.rm = TRUE"]);
        const reference = `${/^[\w.:]+$/.test(q) ? q : `(${q})`}(${p})`;
        // (qqline() draws the line and gives no numbers: the line through the two points)
        return rCall("coef", [rCall("lm", [datax === true ? `${reference} ~ ${sample}` : `${sample} ~ ${reference}`])]);
    },
};
const DEVIATION = { stdDev: kinds("values", "std.dev") };
const CHART = { sizes: kinds("numbers", "sizes"), center: num("center"), ...DEVIATION, newdata: kinds("table", "newdata"), newsizes: kinds("numbers", "newsizes") };
const QUIET = ["plot = FALSE"];
/** The keys of merge that are strings: R sorts them by its locale */
const SORTED = "where the keys hold strings, R sorts the rows by its locale, rStats.js by code point: the order of the rows can differ.";
/** A matrix has its groups in its rows: R takes `sizes` first and reads it as single values */
const sizesOfVector = ([data], { sizes }, draft) => (sizes !== undefined && isVector(data) && isVector(data[0]) ? draft.refuse("option", "'sizes' belongs to groups given as one value each: the rows of a matrix are its groups", { option: "sizes" }) : true);
export const DATA_TOOLS = {
    addmargins: addmarginsCode,
    aggregate: aggregateCode,
    boxplotStats: base("boxplot.stats", ["sample"], { coef: num("coef"), doConf: flag("do.conf"), doOut: flag("do.out") }),
    bwNrd: base("bw.nrd", ["sample"]),
    bwNrd0: base("bw.nrd0", ["sample"]),
    cv: base("DescTools::CoefVar", ["sample"], { unbiased: flag("unbiased"), ...NA_RM }),
    completeCases: base("complete.cases", [], undefined, { rest: "data" }),
    cor: correlation("cor"),
    cov: correlation("cov"),
    cummax: base("cummax", ["sample"]),
    cummin: base("cummin", ["sample"]),
    cumprod: base("cumprod", ["sample"]),
    cumsum: base("cumsum", ["sample"]),
    cut: base("cut", ["sample", "numbers"], { right: flag("right"), includeLowest: flag("include.lowest") }, { always: ["labels = FALSE"] }),
    density: base("density", ["sample"], {
        bw: kinds("values", "bw"), adjust: num("adjust"), kernel: oneOf("kernel", "gaussian", "epanechnikov", "rectangular", "triangular", "biweight", "cosine", "optcosine"),
        weights: kinds("sample", "weights"), n: num("n"), from: num("from"), to: num("to"), cut: num("cut"), ...NA_RM,
    }),
    diff: base("diff", ["sample"], { lag: num("lag"), differences: num("differences") }),
    ecdf: base("ecdf", ["sample"]),
    ewmaSmooth: base("qcc::ewmaSmooth", ["sample", "sample"], { lambda: num("lambda"), start: num("start") }),
    findInterval: base("findInterval", ["sample", "sample"], { rightmostClosed: flag("rightmost.closed"), allInside: flag("all.inside"), leftOpen: flag("left.open") }),
    fivenum: base("fivenum", ["sample"]),
    ftable: base("ftable", ["contingency"], { rowVars: kinds("vector", "row.vars"), colVars: kinds("vector", "col.vars") }, { data: [0], optionsAt: () => 1 }),
    geometricMean: base("DescTools::Gmean", ["sample"], NA_RM),
    hist: base("hist", ["sample"], { breaks: kinds("values", "breaks"), right: flag("right"), includeLowest: flag("include.lowest") }, { always: QUIET }),
    lowess: base("lowess", ["sample", "sample"], { f: num("f"), iter: num("iter"), delta: num("delta") }),
    marginTable: ofTable("marginSums", true),
    propTable: ofTable("proportions", true),
    meanAD: base("DescTools::MeanAD", ["sample"], { center: { kind: "scalar", name: "center", code: (code) => code.replaceAll('"', "") } }),
    medpolish: base("medpolish", ["matrix"], { eps: num("eps"), maxiter: num("maxiter"), ...NA_RM }, { always: ["trace.iter = FALSE"] }),
    merge: base("merge", ["frame", "frame"], {
        by: kinds("values", "by"), byX: kinds("values", "by.x"), byY: kinds("values", "by.y"), all: flag("all"), allX: flag("all.x"), allY: flag("all.y"),
        sort: flag("sort"), suffixes: kinds("vector", "suffixes"),
    }, {
        data: [0, 1],
        check(_args, { sort }, draft) {
            if (sort !== false)
                draft.note("level-order", SORTED, { option: "sort", difference: "D0450" });
            return true;
        },
    }),
    modes: base("DescTools::Mode", ["sample"]),
    naOmit: {
        ...base("na.omit", ["data"], undefined, { data: [0] }),
        // (in a data frame an empty string is a missing value for naOmit)
        write: ([x, ...more], draft) => base("na.omit", ["data"], undefined, { data: [0] }).write([isObject(x) ? Object.fromEntries(Object.entries(x).map(([k, c]) => [k, isVector(c) ? Array.from(c, (v) => (v === "" ? null : v)) : c])) : x, ...more], draft),
    },
    pivotLonger: base("tidyr::pivot_longer", ["frame"], {
        cols: kinds("vector", "cols"), namesTo: kinds("names", "names_to"), namesPrefix: kinds("string", "names_prefix"), namesSep: kinds("string", "names_sep"),
        namesPattern: kinds("string", "names_pattern"), namesTransform: kinds("functions", "names_transform"), valuesTo: kinds("string", "values_to"),
        valuesDropNa: flag("values_drop_na"), colsVary: oneOf("cols_vary", "fastest", "slowest"), onWarning: { ignored: true },
    }, { data: [0] }),
    pivotWider: base("tidyr::pivot_wider", ["frame"], {
        namesFrom: kinds("values", "names_from"), valuesFrom: kinds("values", "values_from"), idCols: kinds("values", "id_cols"), namesPrefix: kinds("string", "names_prefix"),
        namesSep: kinds("string", "names_sep"), namesSort: flag("names_sort"), namesVary: oneOf("names_vary", "fastest", "slowest"), valuesFill: kinds("scalars", "values_fill"), valuesFn: kinds("functions", "values_fn"),
    }, {
        data: [0],
        check([data], { namesSort, namesFrom }, draft) {
            const from = (isVector(namesFrom) ? Array.from(namesFrom) : [namesFrom]).filter((n) => typeof n === "string");
            if (namesSort === true)
                noteLocale(isObject(data) ? from.map((n) => data[n]) : [data], from, draft);
            return true;
        },
    }),
    powerTransform: base("car::powerTransform", ["sample"], {
        family: oneOf("family", "bcPower", "yjPower"), confLevel: { refused: "car gives the interval by summary() of the result, at 95% only." },
    }, { notes: [{ message: "car finds lambda by a search with a coarse tolerance: the values agree to about 6 digits.", difference: "D1698" }] }),
    ppoints: base("ppoints", ["numbers"], { a: num("a") }),
    pretty: base("pretty", ["sample"], { n: num("n"), minN: num("min.n"), shrinkSml: num("shrink.sml"), highUBias: num("high.u.bias"), u5Bias: num("u5.bias") }),
    prod: base("prod", ["sample"], NA_RM),
    qqline: qqlineCode,
    qqnorm: base("qqnorm", ["sample"], undefined, { always: ["plot.it = FALSE"] }),
    range: base("range", ["sample"], NA_RM),
    rank: base("rank", ["sample"], {
        tiesMethod: oneOf("ties.method", "average", "first", "last", "random", "max", "min"),
        naLast: { ...oneOf("na.last", "last", "first", "keep"), code: (code) => ({ '"last"': "TRUE", '"first"': "FALSE" })[code] ?? code },
    }, {
        check(_args, { tiesMethod }, draft) {
            if (tiesMethod === "random")
                draft.note("random", "The order of the ties is random: the same values need the same seed, set.seed() and setSeed().", { option: "tiesMethod" });
            return true;
        },
    }),
    scale: base("scale", ["table"], { center: kinds("values", "center"), scale: kinds("values", "scale") }),
    split: splitCode,
    subset: base("subset", ["frame", "vector"], { select: kinds("vector", "select") }, { data: [0] }),
    sum: base("sum", ["sample"], NA_RM),
    tabulate: {
        ...base("tabulate", ["sample", { kind: "number", name: "nbins", optional: true }], { nbins: num("nbins") }),
    },
    tapply: tapplyCode,
    unique: base("unique", ["sample"]),
    weightedMean: base("weighted.mean", ["sample", "sample"], NA_RM),
    xtabs: xtabsCode,
    yjPower: base("car::yjPower", ["sample", "number"]),
    fromRows: none(2, ["columns"], "an array of records is a structure of JavaScript: a data frame of R has its columns already."),
    toRows: { ...none(1, [], "an array of records is a structure of JavaScript: a data frame of R has its rows already."), data: [0] },
    cusum: base("qcc::cusum", ["table"], { ...CHART, headStart: num("head.start"), decisionInterval: num("decision.interval"), seShift: num("se.shift") }, { always: QUIET, check: sizesOfVector }),
    ewma: base("qcc::ewma", ["table"], { ...CHART, lambda: num("lambda"), nsigmas: num("nsigmas") }, { always: QUIET, check: sizesOfVector }),
    qcc: base("qcc::qcc", ["table"], {
        type: oneOf("type", "xbar", "R", "S", "xbar.one", "p", "np", "c", "u", "g"), ...CHART, limits: kinds("sample", "limits"), labels: kinds("vector", "labels"), newlabels: kinds("vector", "newlabels"),
        nsigmas: num("nsigmas"), confidenceLevel: num("confidence.level"),
        runLength: { refused: "in R the run length is a setting of the session, qcc.options(run.length = ...).", difference: "D1513" },
        k: { refused: "qcc() of R does not use k.", code: "different-in-r", difference: "D1182" },
    }, {
        always: QUIET,
        check(_args, { type, newdata, confidenceLevel }, draft) {
            if (type === "p" && confidenceLevel !== undefined)
                return draft.refuse("different-in-r", "qcc() of R stops for the limits of a p chart by a confidence level.", { option: "confidenceLevel" });
            if (type === "np" && newdata !== undefined)
                draft.note("different-in-r", "for new groups of another size R keeps the center of the first ones.", { option: "newdata", difference: "D1679" });
            return true;
        },
    }),
    qccGroups: base("qcc::qcc.groups", ["sample", "vector"]),
    qccOverdispersionTest: base("qcc::qcc.overdispersion.test", ["sample"], { size: kinds("numbers", "size"), type: oneOf("type", "binomial", "poisson") }, { notes: [{ message: "R rounds the p-value to 5 significant digits.", difference: "D0778" }] }),
    ocCurves: base("qcc::oc.curves", ["fit"], { n: kinds("sample", "n"), c: kinds("sample", "c"), nsigmas: num("nsigmas") }, { data: [0], check: (_args, { c, n, nsigmas }, draft) => { if (c !== undefined || n !== undefined || nsigmas !== undefined)
            draft.note("different-in-r", "R takes these settings for the charts of measurements only, and stops for the others."); return true; } }),
    processCapability: base("qcc::process.capability", ["fit", kinds("sample", "spec.limits")], {
        target: num("target"), stdDev: num("std.dev"), nsigmas: num("nsigmas"), confidenceLevel: num("confidence.level"),
    }, { always: ["print = FALSE"], data: [0], notes: [{ message: "the interval of Cpm differs: R leaves out a square in its degrees of freedom.", difference: "D1678" }] }),
    paretoChart: paretoCode,
    mqcc: {
        ...base("qcc::mqcc", [], {}),
        arity: 2,
        options: Object.fromEntries(["type", "center", "cov", "predLimits", "newdata", "confidenceLevel"].map((k) => [k, "written"])),
        write([data, given], draft) {
            const options = optionsOf(given, draft);
            const matrices = (v, what) => {
                const groups = isVector(v) && isVector(v[0]) && (isVector(v[0][0]) || isRef(v[0][0]));
                if (!groups)
                    return kindCode(v, "matrix", what, draft);
                const codes = Array.from(v, (m) => kindCode(m, "matrix", what, draft));
                return codes.includes(undefined) ? undefined : rCall("list", codes);
            };
            if (options === undefined)
                return undefined;
            const { type, center, cov, predLimits, newdata, confidenceLevel } = options;
            if (type === "T2.single" && isVector(data) && isVector(data[0]) && isVector(data[0][0]))
                return draft.refuse("form", "R takes one matrix for the type \"T2.single\", not a list of them");
            const args = [
                ["", data, matrices(data, "data")],
                ["type", type, type === undefined ? "" : kindCode(type, ["T2", "T2.single"], "type", draft, "type")],
                ["center", center, center === undefined ? "" : kindCode(center, "sample", "center", draft, "center")],
                ["cov", cov, cov === undefined ? "" : kindCode(cov, "matrix", "cov", draft, "cov")],
                ["pred.limits", predLimits, predLimits === undefined ? "" : kindCode(predLimits, "boolean", "predLimits", draft, "predLimits")],
                ["newdata", newdata, newdata === undefined ? "" : matrices(newdata, "newdata")],
                ["confidence.level", confidenceLevel, confidenceLevel === undefined ? "" : kindCode(confidenceLevel, "number", "confidenceLevel", draft, "confidenceLevel")],
            ];
            if (args.some(([, , code]) => code === undefined))
                return undefined;
            draft.packages.add("qcc");
            if (newdata !== undefined)
                draft.note("different-in-r", "R stops for a few new groups (three or fewer) and for some charts of type T2 with new groups.", { option: "newdata", difference: "D1192" });
            const call = (first) => rCall("qcc::mqcc", [first, ...args.slice(1).filter(([, v]) => v !== undefined).map(([name, , code]) => rArg(name, code)), ...QUIET]);
            // (mqcc() takes the text of its argument as a name and stops for a long one)
            return isRef(data) ? call(data.text) : `local({ data <- ${args[0][2]}; ${call("data")} })`;
        },
    },
    shewhartRules: {
        arity: 4,
        options: { runLength: "written" },
        data: [2],
        write([statistics, center, limits, given], draft) {
            const options = optionsOf(given, draft);
            if (options === undefined)
                return undefined;
            const { runLength } = options;
            if (!isRef(limits) && !isObject(limits))
                return draft.refuse("form", "the limits must be { lcl, ucl } or an R expression");
            const s = kindCode(statistics, "sample", "statistics", draft);
            const m = kindCode(center, "numbers", "center", draft);
            const both = isRef(limits) ? limits.text : rCall("cbind", [kindCode(limits.lcl, "numbers", "lcl", draft), kindCode(limits.ucl, "numbers", "ucl", draft)]);
            const length = runLength === undefined ? undefined : kindCode(runLength, "number", "runLength", draft, "runLength");
            if (draft.unsupported.length > 0)
                return undefined;
            draft.packages.add("qcc");
            return rCall("qcc::shewhart.rules", [rCall("list", [rArg("statistics", s), rArg("center", m)]), rArg("limits", both), length && rArg("run.length", length)]);
        },
    },
    medianChart: none(2, [], "qcc has no median chart."),
};
