// The R code of the other meta-analyses (rCode): the multilevel and logistic models of metafor and what follows them,
// meta's metaprop with a logistic model, and the network meta-analyses of netmeta.
//
// Written for rStats.js (no ported code) from the help pages of metafor (rma.mv, rma.glmm, confint.rma, predict.rma,
// profile.rma, robust, vcalc, cumul, leave1out), meta (metaprop, update.meta, pairwise) and netmeta.

import { columnsCode, factorColumns, noteLocale } from "./data.js";
import { formulaOption } from "./frame.js";
import { moderatorArguments } from "./metafor.js";
import { callOf, isObject, optionsOf } from "./options.js";
import { flag, kindCode, none, num, oneOf, simple, type Argument, type SimpleOption, type SimpleSpec } from "./simple.js";
import { matrixCode } from "./tables.js";
import { isRef, isVector, rArg, rCall, rName, rString, rVector } from "./text.js";
import type { Draft, RCodeFunction } from "./types.js";

type Entry = RCodeFunction & { arity: number };
type Written = Readonly<Record<string, Argument>>;
const vector = (name: string): Argument => ({ kind: "vector", name });
const values = (name: string): Argument => ({ kind: "values", name });

function written(table: Written, options: Record<string, unknown>, draft: Draft): (string | undefined)[] {
  return Object.entries(table).filter(([key]) => options[key] !== undefined).map(([key, a]) => {
    const code = kindCode(options[key], a.kind, key, draft, key);
    return code === undefined ? undefined : rArg(a.name!, a.code === undefined ? code : a.code(code, options[key]));
  });
}
const keys = (...tables: Readonly<Record<string, unknown>>[]): Record<string, "written"> => Object.fromEntries(tables.flatMap((t) => Object.keys(t)).map((k) => [k, "written" as const]));

/** A correlation or distance matrix { names, values } */
function namedMatrix(m: unknown, what: string, option: string, draft: Draft): string | undefined {
  if (isRef(m)) return m.text;
  if (!isObject(m) || !isVector(m.names) || !isVector(m.values)) return draft.refuse("form", `${what} must be { names, values } or an R expression`, { option });
  const code = matrixCode(m.values, draft, what, () => true)?.code;
  const names = rVector(m.names);
  return code && `structure(${code}, dimnames = ${rCall("list", [names, names])})`;
}

const STRUCT = ["CS", "HCS", "UN", "AR", "HAR", "CAR", "ID", "DIAG", "SPEXP", "SPGAU", "SPLIN", "SPRAT", "SPSPH", "GEN", "GDIAG"];
const MV: Written = {
  method: oneOf("method", "REML", "ML"), test: oneOf("test", "z", "t"), dfs: values("dfs"), level: num("level"), btt: values("btt"), sigma2: values("sigma2"), tau2: values("tau2"), rho: values("rho"),
  gamma2: values("gamma2"), phi: values("phi"), slab: vector("slab"), sparse: flag("sparse"), cvvc: { kind: "scalar", name: "cvvc" }, Rscale: { kind: "scalar", name: "Rscale" },
};
const MV_CONTROL: Written = { maxiter: num("iter.max"), sigma2Init: values("sigma2.init"), tau2Init: values("tau2.init"), rhoInit: values("rho.init"), gamma2Init: values("gamma2.init"), phiInit: values("phi.init") };

const rmaMv: Entry = {
  arity: 3,
  options: { ...keys(MV), ...Object.fromEntries(["mods", "data", "intercept", "random", "struct", "dist", "R", "control", ...Object.keys(MV_CONTROL).map((k) => `control.${k}`), "dist.names", "dist.values"].map((k) => [k, "written" as const])) },
  write([yi, V, given], draft) {
    const options = optionsOf(given, draft);
    if (options === undefined) return undefined;
    const { data, random, struct, dist, R, control, ...rest } = options;
    const estimates = kindCode(yi, "sample", "yi", draft);
    const variances = kindCode(V, "table", "V", draft);
    const terms = random === undefined ? [] : isVector(random) && typeof random !== "string" ? Array.from(random) : [random];
    const formulas = terms.map((f) => (typeof f !== "string" ? draft.refuse("form", "'random' must be a formula or an array of them", { option: "random" }) : formulaOption(f, "random", true, draft)));
    // (the data of the moderators and of the random effects are one frame)
    const moderators = moderatorArguments({ ...rest, data }, draft, true).filter((a) => a?.startsWith("data = ") !== true);
    const frame = data === undefined ? undefined : isObject(data) ? columnsCode(factorColumns(data), Object.keys(data), draft) : kindCode(data, "frame", "data", draft, "data");
    if (terms.length > 0 && data === undefined) return draft.refuse("form", "the formulas of the random effects need their data", { option: "data" });
    const structs = struct === undefined ? undefined : kindCode(struct, isVector(struct) && typeof struct !== "string" ? "vector" : STRUCT, "struct", draft, "struct");
    let distance: string | undefined;
    if (dist !== undefined) {
      distance = typeof dist === "string" ? rString(dist) : namedMatrix(dist, "the distance matrix", "dist", draft);
      if (dist === "gcd") draft.note("different-in-r", "metafor's great-circle distances differ from those on the ellipsoid by up to 3e-5 of the distance.", { option: "dist", difference: "D1586" });
    }
    let correlations: string | undefined;
    if (isRef(R)) correlations = R.text;
    else if (isObject(R)) correlations = callOf("list", Object.entries(R).map(([k, m]) => { const code = namedMatrix(m, `the matrix '${k}'`, "R", draft); return code && rArg(rName(k), code); }));
    else if (R !== undefined) draft.refuse("form", "'R' must be an object of matrices by the names of the terms", { option: "R" });
    if (control !== undefined && !isObject(control)) return draft.refuse("form", "'control' must be an object", { option: "control" });
    const settings = written(MV_CONTROL, control ?? {}, draft);
    if (struct !== undefined && (isVector(struct) ? Array.from(struct) : [struct]).some((s) => typeof s === "string" && s.startsWith("SP")) && (control as Record<string, unknown> | undefined)?.rhoInit === undefined) {
      draft.note("different-in-r", "metafor starts its search for the range once and can stop at a lower maximum of the likelihood; rStats.js starts from seven values.", { option: "struct", difference: "D1061" });
    }
    draft.note("different-in-r", "metafor's search stops at the tolerance of nlminb: the components agree to about 5 digits.", { difference: "D1342" });
    draft.packages.add("metafor");
    return callOf("metafor::rma.mv", [
      estimates, variances, ...moderators,
      terms.length === 0 ? "" : formulas.includes(undefined) ? undefined : rArg("random", formulas.length === 1 ? formulas[0]! : rCall("list", formulas as string[])),
      structs === undefined ? "" : rArg("struct", structs), distance === undefined ? "" : rArg("dist", distance), correlations === undefined ? "" : rArg("R", correlations),
      ...written(MV, options, draft),
      frame === undefined ? "" : rArg("data", frame),
      settings.includes(undefined) ? undefined : settings.length === 0 ? "" : rArg("control", rCall("list", settings)),
    ]);
  },
};

const GLMM: Written = {
  measure: oneOf("measure", "OR", "RR", "RD", "IRR", "PLO", "PLN", "PR", "IRLN"),
  ...Object.fromEntries(["ai", "bi", "ci", "di", "n1i", "n2i", "x1i", "t1i", "x2i", "t2i", "xi", "mi", "ni", "ti"].map((k) => [k, { kind: "sample", name: k } as const])),
  model: oneOf("model", "UM.FS", "UM.RS", "CM.EL", "CM.AL"), method: oneOf("method", "ML", "EE"), coding: num("coding"), cor: flag("cor"), test: oneOf("test", "z", "t"), level: num("level"), btt: values("btt"), nAGQ: num("nAGQ"),
  add: num("add"), to: oneOf("to", "only0", "all", "if0all", "none"), drop00: flag("drop00"),
};
const GLMM_CONTROL = 'control = list(glmerCtrl = list(optimizer = "bobyqa", optCtrl = list(rhoend = 1e-12, maxfun = 1e5)), glmCtrl = list(epsilon = 1e-14, maxit = 200))';
const rmaGlmm: Entry = {
  arity: 1,
  options: { ...keys(GLMM), mods: "written", data: "written", intercept: "written" },
  write([given], draft) {
    const options = optionsOf(given, draft);
    if (options === undefined) return undefined;
    if (options.model === "CM.EL" || options.method !== "EE") draft.note("different-in-r", "the searches of R stop near the maximum: tau^2 agrees to about 5 digits.");
    if (options.model === "UM.RS") draft.note("different-in-r", "R's fit of this model stops a little below the maximum of the likelihood: the standard errors differ by up to about 1%.", { option: "model" });
    draft.note("different-in-r", "the Wald test of heterogeneity with a study without events: the estimate of the study is infinite, and R's value depends on where its iterations stop.", { difference: "D1517" });
    draft.packages.add("metafor");
    return callOf("metafor::rma.glmm", [...written(GLMM, options, draft), ...moderatorArguments(options, draft, true), GLMM_CONTROL]);
  },
};

const COMPONENT: Written = { sigma2: num("sigma2"), tau2: num("tau2"), rho: num("rho"), gamma2: num("gamma2"), phi: num("phi") };
const ofFit = (r: string, options: Written, more: Partial<SimpleSpec> = {}): Entry => simple({ r, args: ["fit"], options, data: [0], packages: ["metafor"], ...more });

const metapropGlmm: Entry = {
  arity: 3,
  options: keys({ studlab: 0, methodRandomCi: 0, level: 0, levelMa: 0, levelPredict: 0, levelHetstat: 0 }),
  write([event, n, given], draft) {
    const options = optionsOf(given, draft);
    if (options === undefined) return undefined;
    draft.packages.add("meta");
    draft.note("different-in-r", "where all studies have the same proportion R's fit fails, and meta gives the common effect.", { difference: "D1693" });
    if (options.methodRandomCi === "HK") draft.note("different-in-r", "in that case meta keeps the normal interval too.", { option: "methodRandomCi", difference: "D1693" });
    return callOf("meta::metaprop", [
      sampleCode2(event, "event", draft), sampleCode2(n, "n", draft), 'method = "GLMM"',
      ...written({ studlab: vector("studlab"), methodRandomCi: oneOf("method.random.ci", "classic", "HK"), level: num("level"), levelMa: num("level.ma"), levelPredict: num("level.predict"), levelHetstat: num("level.hetstat") }, options, draft),
      GLMM_CONTROL,
    ]);
  },
};
const sampleCode2 = (v: unknown, what: string, draft: Draft): string | undefined => kindCode(v, "sample", what, draft);

const KEPT = ["methodTau", "methodRandomCi", "methodTauCi", "level", "levelMa", "levelPredict", "levelHetstat"];
const metaSubgroup: Entry = {
  arity: 4,
  data: [0],
  options: { tauCommon: "written", ...Object.fromEntries(KEPT.map((k) => [k, "refused" as const])) },
  write([overall, subgroup, , given], draft) {
    const options = optionsOf(given, draft);
    const fit = kindCode(overall, "fit", "overall", draft);
    const groups = kindCode(subgroup, "vector", "subgroup", draft);
    if (options === undefined || fit === undefined || groups === undefined) return undefined;
    const other = KEPT.find((k) => options[k] !== undefined);
    if (other !== undefined) return draft.refuse("option", `R's update() keeps the settings of the fit: give '${other}' there`, { option: other });
    draft.packages.add("meta");
    draft.note("different-in-r", "R fits the subgroups as it fitted 'overall': the function 'refit' is not read.");
    draft.note("different-in-r", "the fit is made again with its own control: made in R without that of rCode's code, it gives slightly other values where tau^2 is estimated by REML, ML, EB or PM.", { difference: "D0829" });
    return callOf("update", [fit, rArg("subgroup", groups), ...written({ tauCommon: flag("tau.common") }, options, draft)]);
  },
};

const vcalc: Entry = {
  arity: 2,
  options: { ...keys({ cluster: 0, subgroup: 0, obs: 0, type: 0, time1: 0, time2: 0, grp1: 0, grp2: 0, w1: 0, w2: 0, rho: 0, phi: 0, checkpd: 0, rvars: 0 }) },
  write([vi, given], draft) {
    const options = optionsOf(given, draft);
    if (options === undefined) return undefined;
    const { rvars } = options;
    const plain: Written = {
      ...Object.fromEntries(["cluster", "subgroup", "obs", "type", "time1", "time2", "grp1", "grp2", "w1", "w2"].map((k) => [k, vector(k)])), rho: values("rho"), phi: num("phi"), checkpd: flag("checkpd"),
    };
    let columns: string[] = [];
    if (rvars !== undefined) {
      if (!isVector(rvars)) return draft.refuse("form", "'rvars' must be an array of columns", { option: "rvars" });
      const names = Array.from(rvars, (_, i) => `r${i + 1}`);
      const frame = columnsCode(Object.fromEntries(names.map((name, i) => [name, rvars[i]])), names, draft);
      if (frame === undefined) return undefined;
      columns = [rArg("rvars", rCall("c", names)), rArg("data", frame)];
    }
    draft.packages.add("metafor");
    return callOf("metafor::vcalc", [kindCode(vi, "sample", "vi", draft), ...written(plain, options, draft), ...columns]);
  },
};

const net = (r: string, args: SimpleSpec["args"], options?: Readonly<Record<string, SimpleOption>>, more: Partial<SimpleSpec> = {}): Entry =>
  simple({ r: `netmeta::${r}`, args, ...(options === undefined ? {} : { options }), ...more });
/** netmeta sorts the treatments */
const treatments = (args: readonly unknown[], _options: unknown, draft: Draft): true => {
  noteLocale([args[2], args[3]], ["treat1", "treat2"], draft);
  return true;
};
const NETWORK = ["sample", "sample", "vector", "vector", "vector"] as const;
const SEPARATOR = { inactive: { kind: "string", name: "inactive" }, sep: { kind: "string", name: "sep.comps" } } as const;
/** The model asked for: common and random */
const MODEL: Argument = { kind: "boolean", name: "random" };
const model = (call: string, { random }: Record<string, unknown>): string => {
  const own = random === undefined ? `${call.slice(0, -1)}, random = TRUE)` : call;
  return `${own.slice(0, -1)}, common = ${random === false ? "TRUE" : "FALSE"})`;
};

const pairwise: Entry = {
  arity: 2,
  data: [0],
  options: { sm: "written", incr: "written" },
  write([data, given], draft) {
    const options = optionsOf(given, draft);
    if (options === undefined) return undefined;
    if (!isObject(data)) return draft.refuse("form", "the data must be an object of columns, { treat, studlab, n, ... }");
    const columns = Object.entries(data).filter(([, v]) => v !== undefined).map(([k, v]) => { const code = kindCode(v, "vector", k, draft); return code && rArg(k, code); });
    draft.packages.add("meta");
    const sm = options.sm ?? (data.event === undefined ? "MD" : "RR");
    return callOf("meta::pairwise", [...columns, ...written({ sm: oneOf("sm", "OR", "RR", "RD", "MD"), incr: num("incr") }, { ...options, sm }, draft)]);
  },
};

/** The result of robust(), the option `robust`, is a fit with the new covariance: it takes the place of the fit */
const onRobust = (entry: Entry): Entry => ({
  ...entry,
  write([given, options, ...more], draft) {
    if (!isObject(options) || !isRef(options.robust)) return entry.write([given, options, ...more], draft);
    const { robust, ...rest } = options;
    return kindCode(given, "fit", "fit", draft) && entry.write([robust, rest, ...more], draft);
  },
});

export const META_MORE: Record<string, Entry> = {
  rmaMv,
  rmaGlmm,
  confintRmaMv: ofFit("confint", { ...COMPONENT, level: num("level") }, {
    notes: [
      { message: "metafor finds the limits with uniroot's default tolerance (about 1.2e-4).", difference: "D1342" },
      { message: "metafor's search for an upper limit stops at max(10, 100 times the estimate), and gives that end.", difference: "D1343" },
      { message: "the lower limit of a correlation: metafor can go below -1 / (J - 1).", difference: "D1344" },
    ],
  }),
  predictRmaMv: onRobust(ofFit("predict", { newmods: { kind: "table", name: "newmods" }, tau2Levels: vector("tau2.levels"), gamma2Levels: vector("gamma2.levels"), level: num("level"), robust: { kind: "fit", name: "robust" } })),
  profileRmaMv: ofFit("profile", { ...COMPONENT, xlim: { kind: "sample", name: "xlim" }, steps: { kind: "numbers", name: "steps" } }, { always: ["plot = FALSE", "progbar = FALSE"], notes: [{ message: "metafor refits with nlminb's default tolerance.", difference: "D1342" }] }),
  robustRma: simple({
    r: "metafor::robust", args: ["fit", { kind: "vector", name: "cluster" }], data: [0],
    options: { adjust: flag("adjust"), clubSandwich: { refused: "metafor needs the package clubSandwich for it, with which rStats.js was not compared.", difference: "D1058" } },
  }),
  vcalc,
  cumulRmaMh: ofFit("metafor::cumul", { order: { kind: "sample", name: "order" } }),
  leave1outRmaMh: simple({ r: "metafor::leave1out", args: ["fit"] }),
  metapropGlmm,
  metaSubgroup,
  genqInterval: none(4, [], "a step of the interval of tau^2 of rma with method \"GENQ\", not a function of R."),
  heterogeneityIntervals: none(3, [], "a step of meta's functions (the intervals of H and I^2), not a function of R."),
  pWeightedChisq: none(2, [], "no package used here has the distribution of a weighted sum of chi-squared variables."),

  netmeta: net("netmeta", NETWORK, {
    referenceGroup: { kind: "string", name: "reference.group" }, level: num("level"), levelMa: num("level.ma"), levelPredict: num("level.predict"), tau2: num("tau.preset", (code) => `sqrt(${code})`), sm: { kind: "string", name: "sm" },
  }, {
    notes: [{ message: "a study with three or more arms whose contrasts do not close exactly: R's Q for the inconsistency changes with the order of the treatments.", difference: "D1533" }], check: treatments,
  }),
  netrank: net("netrank", ["fit"], { random: MODEL, smallValues: oneOf("small.values", "desirable", "undesirable") }, { data: [0], wrap: (call, options) => `${model(call, options)}$ranking.${options.random === false ? "common" : "random"}` }),
  netleague: net("netleague", ["fit"], {
    random: MODEL, digits: num("digits"), bracket: { kind: "string", name: "bracket" }, separator: { kind: "string", name: "separator" },
    exponentiate: { kind: ["auto", "always", "never"], name: "backtransf", code: (code) => (code === '"never"' ? "FALSE" : "TRUE") },
  }, {
    data: [0],
    check: (_args, { exponentiate }, draft) => exponentiate !== "always" || draft.refuse("not-in-r", "netmeta transforms the ratio measures only.", { option: "exponentiate", difference: "D1566" }) !== undefined,
    wrap: (call, options) => {
      const own = `${call.slice(0, -1)}${options.bracket === undefined ? ', bracket = "("' : ""}${options.separator === undefined ? ', separator = " to "' : ""}${options.digits === undefined ? ", digits = 2" : ""})`;
      return `${model(own, options)}$${options.random === false ? "common" : "random"}`;
    },
  }),
  netsplit: net("netsplit", ["fit"]),
  decompDesign: net("decomp.design", ["fit"]),
  netmeasures: net("netmeasures", ["fit"], { random: MODEL }, { data: [0], wrap: model }),
  netposet: {
    ...net("netposet", ["matrix"]),
    write([P], draft) {
      const code = kindCode(P, "matrix", "P", draft);
      if (code === undefined) return undefined;
      draft.packages.add("netmeta");
      // (it needs the names of the treatments and of the outcomes)
      return `local({ P <- ${code}; dimnames(P) <- list(paste0("t", seq_len(nrow(P))), paste0("o", seq_len(ncol(P)))); netmeta::netposet(P) })`;
    },
  },
  netconnection: net("netconnection", ["vector", "vector", { kind: "vector", name: "studlab", optional: true }], undefined, {
    notes: [{ message: "the treatments of a network in several parts can be in another order.", difference: "D1348" }],
  }),
  netcomb: net("netcomb", ["fit"], SEPARATOR, { data: [0] }),
  discomb: net("discomb", NETWORK, SEPARATOR, { check: treatments }),
  pairwise,
};
