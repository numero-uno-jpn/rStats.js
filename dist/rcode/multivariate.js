// The R code of the multivariate analyses (rCode): distances, clustering, scalings, correspondence analysis,
// discriminant analysis, naive Bayes, principal components, rotations and multivariate analysis of variance.
//
// Written for rStats.js (no ported code) from the help pages of stats (dist, hclust, cutree, kmeans, cmdscale, cancor,
// cov.wt, princomp, varimax, promax, manova, summary.manova, mahalanobis), MASS (lda, isoMDS, sammon), ca (ca, mjca,
// cacoord), cluster (silhouette), e1071 (naiveBayes), Ckmeans.1d.dp and classInt.
import { groupCode } from "./data.js";
import { FRAME_ARGUMENTS, modelFrameCode, newDataCode } from "./frame.js";
import { callOf, isObject, naActionOption, optionsOf } from "./options.js";
import { flag, kindCode, num, oneOf, simple } from "./simple.js";
import { matrixCode } from "./tables.js";
import { isRef, isVector, NotWritable, rArg, rCall, rName, ref, rVector } from "./text.js";
const isTable = (v) => isObject(v) && isVector(v.values) && ("rows" in v || "cols" in v);
/** A matrix as rows, as { rows, cols, values } or, where allowed, a vector or a data frame */
function tableCode(v, what, draft, more = "matrix") {
    if (isTable(v)) {
        const values = matrixCode(v.values, draft, `'${what}'`, () => true)?.code;
        const { rows, cols } = v;
        if (values === undefined || (!isVector(rows) && !isVector(cols)))
            return values;
        const names = (given) => (isVector(given) ? rVector(given) : "NULL");
        return `${values.slice(0, -1)}, dimnames = ${rCall("list", [names(rows), names(cols)])})`;
    }
    return kindCode(v, more === "frame" ? "columns" : more === "vector" ? "table" : "matrix", what, draft);
}
/** Functions whose first argument is a table; the others as in simple() */
const onTable = (spec, more = "matrix", positions = 1) => {
    const inner = simple(spec);
    return {
        ...inner,
        data: spec.data ?? Array.from({ length: positions }, (_, i) => i),
        write(args, draft) {
            const given = args.map((v, i) => {
                if (i >= positions || isRef(v) || v === undefined || v === null)
                    return v;
                const text = tableCode(v, i === 0 ? "x" : "y", draft, more);
                return text === undefined ? null : ref(text);
            });
            return draft.unsupported.length > 0 ? undefined : inner.write(given, draft);
        },
    };
};
const SCALING = "the coordinates are determined up to the sign of each column: R's signs can be the opposite ones.";
const signs = { message: SCALING };
const one = { kind: "numbers" };
const named = (name) => ({ kind: "numbers", name });
/** A dissimilarity: an object of R, or a symmetric matrix */
const dissimilarity = (r, options, more = {}) => onTable({ r, args: ["matrix"], options, ...more });
const naiveBayesColumns = (data, levels) => {
    // (a character column is a factor of its values: e1071 smooths it otherwise)
    if (!isObject(data))
        return levels;
    const strings = Object.entries(data).filter(([, c]) => isVector(c) && !isRef(c) && Array.prototype.some.call(c, (v) => typeof v === "string" && v !== ""));
    const own = Object.fromEntries(strings.map(([name, c]) => [name, [...new Set(Array.from(c).filter((v) => typeof v === "string"))].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0))]));
    return { ...own, ...(isObject(levels) ? levels : {}) };
};
const factorsOf = (data, levels) => rCall("data.frame", [...Object.entries(data).map(([name, c]) => {
        if (FRAME_ARGUMENTS.has(name))
            throw new NotWritable(`a column named '${name}' cannot be written in data.frame()`);
        const text = isRef(c) ? c.text : rVector(c);
        return rArg(rName(name), levels[name] === undefined ? text : rCall("factor", [text, rArg("levels", rVector(levels[name]))]));
    }), ...(Object.keys(data).some((name) => rName(name) !== name) ? ["check.names = FALSE"] : [])]);
const naiveBayes = {
    arity: 3,
    options: { laplace: "written", levels: "written", names: "written", naAction: "written" },
    data: [0, 1],
    optionsAt: () => 2,
    write([x, y, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { laplace, levels, names, naAction } = options;
        if (levels !== undefined && !isObject(levels))
            return draft.refuse("value", "the levels must be given as an object", { option: "levels" });
        draft.packages.add("e1071");
        const smooth = laplace === undefined ? "" : ((c) => c && rArg("laplace", c))(kindCode(laplace, "number", "laplace", draft, "laplace"));
        if (typeof x === "string") {
            if (names !== undefined)
                return draft.refuse("option", "with a formula, 'names' is not an option", { option: "names" });
            if (laplace !== undefined && isRef(y))
                draft.note("factor-column", "with 'laplace' a character column of the data must be a factor in R: e1071 smooths a character column otherwise.", { option: "laplace", difference: "D1391" });
            const frame = modelFrameCode(x, y, { levels: naiveBayesColumns(y, levels), factorResponse: true }, draft);
            return frame && callOf("e1071::naiveBayes", [frame.formula, rArg("data", frame.data), smooth, naActionOption(naAction, draft)]);
        }
        if (naAction !== undefined && naAction !== null)
            return draft.refuse("option", "'na.action' belongs to the form with a formula in R", { option: "naAction" });
        const classes = groupCode(y, isObject(levels) && levels.y !== undefined ? { g: levels.y } : undefined, draft);
        let columns;
        if (isRef(x))
            columns = x.text;
        else if (isObject(x))
            columns = factorsOf(x, naiveBayesColumns(x, levels));
        else {
            columns = tableCode(x, "x", draft);
            if (names !== undefined && columns !== undefined)
                columns = `${columns.slice(0, -1)}, dimnames = list(NULL, ${rVector(names)}))`;
        }
        // (e1071 names the tables by the text of the argument, and stops where it is long)
        return classes && columns && smooth !== undefined ? `local({ x <- ${columns}; y <- ${classes}; ${rCall("e1071::naiveBayes", ["x", "y", ...(smooth === "" ? [] : [smooth])])} })` : undefined;
    },
};
const lda = {
    arity: 3,
    options: { method: "written", prior: "written", tol: "written", CV: "written", xNames: "written", groupLevels: "written", levels: "written", naAction: "written" },
    data: [0, 1],
    optionsAt: () => 2,
    write([x, g, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { method, prior, tol, CV, xNames, groupLevels, levels, naAction } = options;
        draft.packages.add("MASS");
        if (tol === undefined)
            draft.note("different-in-r", "for variables of a very small scale (a standard deviation within groups under 1e-4) R stops without 'tol'.", { difference: "D1617" });
        draft.note("different-in-r", "each column of the scaling has its largest coefficient positive in rStats.js: R's signs can be the opposite ones.", { difference: "D1205" });
        if (method !== undefined && method !== "moment")
            return draft.refuse("value", "'method' must be \"moment\"", { option: "method" });
        const shared = [
            prior === undefined ? "" : ((c) => c && rArg("prior", c))(kindCode(prior, "sample", "prior", draft, "prior")),
            tol === undefined ? "" : ((c) => c && rArg("tol", c))(kindCode(tol, "number", "tol", draft, "tol")),
            method === undefined ? "" : 'method = "moment"', CV === undefined ? "" : ((c) => c && rArg("CV", c))(kindCode(CV, "boolean", "CV", draft, "CV")),
        ];
        if (prior !== undefined && (levels !== undefined || groupLevels !== undefined))
            draft.note("different-in-r", "with a declared level that has no rows R does not renormalise the other priors, and fits one dimension too many.", { option: "prior", difference: "D1209" });
        if (typeof x === "string") {
            if (xNames !== undefined || groupLevels !== undefined)
                return draft.refuse("option", "with a formula, the levels are given in 'levels' and the names in the data", { option: xNames !== undefined ? "xNames" : "groupLevels" });
            const frame = modelFrameCode(x, g, { levels, factorResponse: true }, draft);
            return frame && callOf("MASS::lda", [frame.formula, rArg("data", frame.data), ...shared, naActionOption(naAction, draft)]);
        }
        if (levels !== undefined)
            return draft.refuse("option", "'levels' belongs to the form with a formula: give 'groupLevels'", { option: "levels" });
        if (naAction !== undefined && naAction !== null && naAction !== "fail")
            return draft.refuse("different-in-r", "MASS's lda of a matrix stops with rows left out.", { option: "naAction", difference: "D1449" });
        if (groupLevels !== undefined)
            draft.note("different-in-r", "R stops where an observed class is not among the levels.", { option: "groupLevels", difference: "D1484" });
        const flat = isVector(x) && !isRef(x) && !isVector(x[0]);
        const code = tableCode(x, "x", draft, "vector");
        const groups = groupCode(g, groupLevels === undefined ? undefined : { g: groupLevels }, draft);
        if (code === undefined || groups === undefined)
            return undefined;
        const matrix = flat ? rCall("matrix", [code, "ncol = 1"]) : code;
        const names = xNames === undefined ? matrix : `\`colnames<-\`(${matrix}, ${rVector(xNames)})`;
        return callOf("MASS::lda", [names, rArg("grouping", groups), ...shared, naAction === "fail" ? "na.action = na.fail" : ""]);
    },
};
const ldaPredict = {
    arity: 2,
    options: { method: "written", newdata: "written", prior: "written", dimen: "written" },
    write([fit, given], draft) {
        const options = optionsOf(given, draft);
        const name = kindCode(fit, "fit", "fit", draft);
        if (options === undefined || name === undefined)
            return undefined;
        const { method, newdata, prior, dimen } = options;
        if (method !== undefined && method !== "plug-in")
            return draft.refuse("value", "'method' must be \"plug-in\"", { option: "method" });
        draft.packages.add("MASS");
        draft.setup.push("library(MASS)");
        draft.note("different-in-r", "the scores have the signs of the fit's scaling: R's can be the opposite ones.", { difference: "D1205" });
        let data = "";
        if (newdata !== undefined) {
            if (isRef(newdata))
                data = newdata.text;
            else if (isObject(newdata) && !isTable(newdata))
                data = newDataCode(newdata, draft);
            else
                data = isVector(newdata) && !isVector(newdata[0]) ? ((c) => c && rCall("matrix", [c, "ncol = 1"]))(kindCode(newdata, "sample", "newdata", draft)) : tableCode(newdata, "newdata", draft);
        }
        return callOf("predict", [
            name, data && rArg("newdata", data), prior === undefined ? "" : ((c) => c && rArg("prior", c))(kindCode(prior, "sample", "prior", draft, "prior")),
            dimen === undefined ? "" : ((c) => c && rArg("dimen", c))(kindCode(dimen, "number", "dimen", draft, "dimen")), method === undefined ? "" : 'method = "plug-in"',
        ]);
    },
};
const mjca = {
    arity: 2,
    data: [0],
    options: { lambda: "written", nd: "written", supcol: "written", subsetcat: "refused", reti: "written", ps: "written" },
    write([x, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { lambda, supcol, subsetcat } = options;
        if (typeof lambda === "string" && lambda === "JCA")
            return draft.refuse("value", "rStats.js has no joint correspondence analysis", { option: "lambda", difference: "D1213" });
        if (subsetcat !== undefined)
            return draft.refuse("different-in-r", "the ca package's analysis of a subset of the categories gives other singular values, or mixes the results of two analyses.", { option: "subsetcat", ...(lambda === "Burt" ? { difference: "D1559" } : lambda === "indicator" ? { difference: "D1558" } : {}) });
        if (supcol !== undefined && lambda === "indicator")
            return draft.refuse("different-in-r", "the ca package multiplies the coordinates of supplementary categories by the singular value once more.", { option: "supcol", difference: "D1668" });
        if (supcol !== undefined && isTable(x) && isVector(x.cols) && !isRef(supcol)) {
            const last = x.cols.length;
            const active = Array.from({ length: last }, (_, i) => i + 1).filter((i) => !(typeof supcol === "number" ? [supcol] : Array.from(supcol)).includes(i));
            if (Array.prototype.some.call(typeof supcol === "number" ? [supcol] : supcol, (i) => i < Math.max(...active)))
                return draft.refuse("different-in-r", "the ca package reads the wrong counts for a supplementary variable before an active one.", { option: "supcol", difference: "D1529" });
        }
        else if (supcol !== undefined)
            draft.note("different-in-r", "the ca package reads the wrong counts for a supplementary variable before an active one.", { option: "supcol", difference: "D1529" });
        if (supcol !== undefined && lambda !== "Burt")
            draft.note("different-in-r", "the ca package can stop with an internal error (\"non-conformable arguments\") on a table of few rows; with lambda \"Burt\" it does not.", { option: "supcol", difference: "D1215" });
        draft.note("different-in-r", "the distances and inertias of the rows are other quantities in the ca package.", { difference: "D1616" });
        draft.note("different-in-r", "the ca package keeps rows with missing values, and numerically zero dimensions; it stops for some small tables.", { difference: "D1214" });
        let data;
        if (isRef(x)) {
            data = x.text;
            draft.note("factor-column", "every column must be a factor in R.");
        }
        else if (isTable(x) && isVector(x.cols) && isVector(x.values)) {
            // (every column a factor, its levels in the order of rStats.js)
            const factor = (column) => rCall("factor", [rVector(column), rArg("levels", rVector([...new Set(column.filter((v) => v !== null && v !== undefined).map(String))].sort()))]);
            const names = Array.from(x.cols);
            const reserved = names.find((name) => FRAME_ARGUMENTS.has(name));
            if (reserved !== undefined)
                return draft.refuse("value", `a column named '${reserved}' cannot be written in data.frame()`);
            const columns = names.map((name, j) => rArg(rName(name), factor(Array.from(x.values, (row) => row[j]))));
            data = rCall("data.frame", [...columns, ...(names.some((name) => rName(name) !== name) ? ["check.names = FALSE"] : [])]);
        }
        else
            return draft.refuse("form", "the data must be { rows, cols, values } or an R expression");
        draft.packages.add("ca");
        const table = {
            lambda: oneOf("lambda", "adjusted", "indicator", "Burt"), nd: num("nd"), supcol: named("supcol"), reti: flag("reti"), ps: { kind: "string", name: "ps" },
        };
        return callOf("ca::mjca", [data, ...Object.entries(table).filter(([k]) => options[k] !== undefined).map(([k, a]) => ((c) => c && rArg(a.name, c))(kindCode(options[k], a.kind, k, draft, k)))]);
    },
};
const manova = {
    arity: 3,
    options: { tol: "written", singularResiduals: "written", naAction: "written" },
    write([formula, data, given], draft) {
        const options = optionsOf(given, draft);
        if (options === undefined)
            return undefined;
        const { tol, singularResiduals, naAction } = options;
        if (singularResiduals !== undefined)
            draft.note("different-in-r", "R's manova() always fits; only its summary stops without residual degrees of freedom enough.", { option: "singularResiduals" });
        const frame = modelFrameCode(formula, data, {}, draft);
        return frame && callOf("manova", [frame.formula, rArg("data", frame.data), tol === undefined ? "" : ((c) => c && rArg("tol", c))(kindCode(tol, "number", "tol", draft, "tol")), naActionOption(naAction, draft)]);
    },
};
const kmeans = onTable({
    r: "kmeans", args: ["table", { kind: "operand", name: "centers" }], optionsAt: () => 2,
    options: { algorithm: oneOf("algorithm", "Hartigan-Wong", "Lloyd", "Forgy", "MacQueen"), iterMax: num("iter.max"), nstart: num("nstart") },
    check([, centers], { nstart }, draft) {
        if (typeof centers === "number" || isRef(centers) || nstart !== undefined)
            draft.note("random", "The starting centers are drawn at random: set.seed() before the call and setSeed() of rStats.js with the same number give the same clusters.");
        return true;
    },
}, "frame");
const ca = { packages: ["ca"], setup: ["library(ca)"] };
const RANDOM_STYLES = new Set(["kmeans", "bclust"]);
/** The options of classIntervals that belong to one style: rStats.js leaves them out for the others, R stops */
const OF_STYLE = {
    sdM: ["sd"], type: ["quantile"], thr: ["headtails"], iqrMult: ["box"], method: ["hclust"], algorithm: ["kmeans"], iterMax: ["kmeans"], nstart: ["kmeans"], rtimes: ["kmeans", "bclust"], iterBase: ["bclust"], baseCenters: ["bclust"], hclustMethod: ["bclust"],
    level: ["dpih"], scalest: ["dpih"], gridsize: ["dpih"], rangeX: ["dpih"], truncate: ["dpih"], fixedBreaks: ["fixed"],
};
const ofStyle = (entry) => ({
    ...entry,
    write([x, n, given], draft) {
        if (!isObject(given) || isRef(given) || isRef(given.style))
            return entry.write([x, n, given], draft);
        const { style = "quantile" } = given;
        return entry.write([x, n, Object.fromEntries(Object.entries(given).filter(([k]) => OF_STYLE[k]?.includes(style) ?? true))], draft);
    },
});
export const MULTIVARIATE = {
    dist: onTable({
        r: "dist", args: ["table"],
        options: { method: oneOf("method", "euclidean", "maximum", "manhattan", "canberra", "binary", "minkowski"), p: num("p"), diag: flag("diag"), upper: flag("upper"), labels: { ignored: true } },
        check(_args, { labels }, draft) {
            if (labels !== undefined)
                draft.note("different-in-r", "R takes the labels from the row names of the matrix.", { option: "labels" });
            return true;
        },
    }, "frame"),
    asDist: onTable({
        r: "as.dist", args: ["matrix"], options: { diag: flag("diag"), upper: flag("upper"), labels: { ignored: true } },
        check(_args, { labels }, draft) {
            if (labels !== undefined)
                draft.note("different-in-r", "R takes the labels from the row names of the matrix.", { option: "labels" });
            return true;
        },
    }),
    hclust: simple({ r: "hclust", args: ["fit"], data: [0], options: { method: oneOf("method", "complete", "single", "average", "mcquitty", "median", "centroid", "ward.D", "ward.D2"), members: named("members") } }),
    cutree: simple({
        r: "cutree", args: ["fit"], data: [0], options: { k: named("k"), h: named("h") },
        check(_args, { k, h }, draft) {
            if (k !== undefined && h !== undefined && !(typeof k === "number" && typeof h === "number"))
                return draft.refuse("different-in-r", "with both 'k' and 'h' R stops where their numbers differ: give 'k' only", { option: "h", difference: "D1198" }) ?? false;
            return true;
        },
    }),
    kmeans,
    ckmeans: simple({
        r: "Ckmeans.1d.dp::Ckmeans.1d.dp", args: ["sample", { ...one, optional: true }], optionsAt: () => 2,
        options: { y: { kind: "numbers", name: "y" }, method: oneOf("method", "linear", "loglinear", "quadratic"), estimateK: oneOf("estimate.k", "BIC", "BIC 3.4.12") },
        check([, k], { y }, draft) {
            if (y !== undefined && typeof k !== "number")
                draft.note("different-in-r", "with weights of 0 R can choose another number of clusters.", { option: "y", difference: "D1667" });
            return true;
        },
    }),
    classIntervals: ofStyle(simple({
        r: "classInt::classIntervals", args: ["vector", { kind: "number", name: "n", optional: true }], optionsAt: () => 2, nullable: ["dataPrecision"],
        options: {
            style: oneOf("style", "fixed", "sd", "equal", "pretty", "quantile", "kmeans", "hclust", "bclust", "fisher", "jenks", "dpih", "headtails", "maximum", "box"), intervalClosure: oneOf("intervalClosure", "left", "right"), dataPrecision: num("dataPrecision"),
            fixedBreaks: named("fixedBreaks"), sdM: named("sd_m"), thr: num("thr"), iqrMult: num("iqr_mult"), type: num("type"), method: { kind: "string", name: "method" }, algorithm: { kind: "string", name: "algorithm" }, iterMax: num("iter.max"), nstart: num("nstart"),
            rtimes: num("rtimes"), largeN: num("largeN"), sampProp: num("samp_prop"), warnLargeN: flag("warnLargeN"), warnSmallN: flag("warnSmallN"), level: num("level"), scalest: oneOf("scalest", "minim", "stdev", "iqr"), gridsize: num("gridsize"),
            rangeX: named("range.x"), truncate: flag("truncate"), iterBase: num("iter.base"), baseCenters: num("base.centers"), hclustMethod: { kind: "string", name: "hclust.method" },
        },
        check([x, n], { style, largeN }, draft) {
            if (RANDOM_STYLES.has(style))
                draft.note("random", "The classes are drawn at random: set.seed() before the call and setSeed() of rStats.js with the same number give the same breaks.", { option: "style" });
            if ((style === "fisher" || style === "jenks") && (isRef(x) || (isVector(x) && x.length > 3000)))
                draft.note("random", "For more than 'largeN' distinct values both use a random sample: set the same seed in both.", { option: "style" });
            if (largeN !== undefined || isRef(x) || (isVector(x) && x.length > 30000))
                draft.note("different-in-r", "classInt draws at most 'largeN' values for that sample, rStats.js the whole share 'sampProp'.", { option: "largeN" });
            if (style === "maximum")
                draft.note("different-in-r", "gaps that are equal in the decimals of the data are ties in rStats.js; R compares them with their rounding errors.", { option: "style", difference: "D1635" });
            if (style === "fixed" && n === undefined)
                draft.note("different-in-r", "R drops the breaks given where the default number of classes reaches the number of distinct values.", { option: "style", difference: "D1636" });
            return true;
        },
    })),
    cmdscale: dissimilarity("cmdscale", { k: num("k"), add: flag("add"), xRet: flag("x.ret") }, { always: ["list. = TRUE", "eig = TRUE"], notes: [signs] }),
    isoMDS: dissimilarity("MASS::isoMDS", { y: { kind: "matrix", name: "y" }, k: num("k"), maxit: num("maxit"), tol: num("tol"), p: num("p") }, {
        always: ["trace = FALSE"], notes: [{ message: "without 'y' the start is that of cmdscale, whose signs can be the opposite ones in R; on data of rounded or tied distances the iterations can part.", difference: "D1535" }],
    }),
    sammon: dissimilarity("MASS::sammon", { y: { kind: "matrix", name: "y" }, k: num("k"), niter: num("niter"), magic: num("magic"), tol: num("tol") }, { always: ["trace = FALSE"], notes: [{ message: "without 'y' the start is that of cmdscale, whose signs can be the opposite ones in R." }] }),
    silhouette: simple({ r: "cluster::silhouette", args: ["sample", "fit"], data: [1] }),
    cancor: onTable({
        r: "cancor", args: ["table", "table"], optionsAt: () => 2, options: { xcenter: { kind: "values", name: "xcenter" }, ycenter: { kind: "values", name: "ycenter" }, tol: { refused: "cancor has no tolerance", code: "not-in-r" }, xNames: { ignored: true }, yNames: { ignored: true } },
        notes: [{ message: "R's coefficient matrices have further columns, and the signs of its columns can be the opposite ones.", difference: "D1205" }],
    }, "vector", 2),
    covWt: onTable({ r: "cov.wt", args: ["columns"], options: { wt: named("wt"), cor: flag("cor"), center: { kind: "values", name: "center" }, method: oneOf("method", "unbiased", "ML") } }, "frame"),
    cov2cor: onTable({ r: "cov2cor", args: ["matrix"] }),
    mahalanobis: onTable({ r: "mahalanobis", args: ["table", "values", "matrix"], optionsAt: () => 3, options: { inverted: flag("inverted") } }, "vector"),
    ca: onTable({
        r: "ca::ca", args: ["matrix"], options: { nd: num("nd"), suprow: named("suprow"), supcol: named("supcol") }, notes: [signs],
        check(_args, { nd }, draft) {
            if (typeof nd === "number" && nd < 1)
                return draft.refuse("different-in-r", "R keeps one dimension", { option: "nd", difference: "D1211" }) ?? false;
            return true;
        },
    }),
    caCoord: simple({
        r: "ca::cacoord", args: ["fit"], data: [0],
        options: {
            type: oneOf("type", "standard", "principal", "symmetric", "rowprincipal", "colprincipal", "symbiplot", "rowgab", "colgab", "rowgreen", "colgreen"), dim: named("dim"), rows: flag("rows"), cols: flag("cols"),
        },
        notes: [{ message: "a scaled map of one dimension stops in R.", difference: "D1211" }],
    }),
    caSummary: simple({ r: "summary", args: ["fit"], data: [0], ...ca, notes: [{ message: "R stops for a table without row and column names, and for a fit with fewer dimensions than the table has.", difference: "D1471" }] }),
    mjca,
    lda,
    ldaPredict,
    naiveBayes,
    naiveBayesPredict: onTable({
        r: "predict", args: ["fit", "columns"], data: [0, 1], optionsAt: () => 2, options: { type: oneOf("type", "class", "raw"), threshold: num("threshold"), eps: num("eps") },
        packages: ["e1071"], setup: ["library(e1071)"], notes: [{ message: "where the density of a row underflows R replaces it by 'threshold', and can choose another class; exact ties are broken by rounding.", difference: "D1666" }],
    }, "frame", 0),
    princomp: ((entry) => ({ ...entry, write: ([x, options], draft) => entry.write([x ?? undefined, options], draft) }))(onTable({
        r: "princomp", args: [{ kind: "columns", optional: true }], optionsAt: () => 1, options: { cor: flag("cor"), covmat: { kind: "matrix", name: "covmat" }, scores: flag("scores") },
        notes: [{ message: "each column of the loadings has its largest element positive in rStats.js: R's signs, and those of the scores, can be the opposite ones.", difference: "D0896" }],
    }, "frame")),
    princompSummary: simple({ r: "summary", args: ["fit"], data: [0] }),
    princompPredict: onTable({ r: "predict", args: ["fit", "table"], data: [0, 1], notes: [{ message: "the scores have the signs of the fit's loadings: R's can be the opposite ones.", difference: "D0896" }] }, "vector", 0),
    varimax: onTable({ r: "varimax", args: ["matrix"], options: { normalize: flag("normalize"), eps: num("eps") } }),
    promax: onTable({ r: "promax", args: ["matrix"], options: { m: num("m") } }),
    manova,
    manovaSummary: simple({
        r: "summary", args: ["fit"], data: [0], options: { tol: num("tol"), intercept: flag("intercept") }, always: ["test = test"],
        wrap: (call) => `sapply(c("Pillai", "Wilks", "Hotelling-Lawley", "Roy"), function(test) ${call}$stats, simplify = FALSE)`,
    }),
};
