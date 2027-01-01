// rCode: the R code of a call of rStats.js (briefs/r-code-1.51.ja.md; claude-code-work #35). The code of every
// function here is run in R and its results compared with those of rStats.js (oracle/r-code.R, test/rCode.test.ts).
//
// Written for rStats.js (no ported code).
// generated: na-normalize.mjs (import)
import { naLabels } from "../internal/missing.js";
import { contrastCode, emmConfintCode, emmeansCode, emmSummaryCode, emmTestCode, emtrendsCode, jointTestsCode, pairsCode, refGridCode, regridCode, } from "./emmeans.js";
import { SURVIVAL } from "./survival.js";
import { DISTRIBUTIONS, SPECIAL } from "./distributions.js";
import { DATA_TOOLS } from "./dataTools.js";
import { DESCRIPTIVE } from "./descriptive.js";
import { glmCode } from "./glm.js";
import { coefciCode, glmAnovaCode, glmConfintCode, glmPredictCode, glmResidualsCode, glmSummaryCode } from "./glmMethods.js";
import { POWER } from "./power.js";
import { TESTS } from "./tests.js";
import { ROC } from "./roc.js";
import { META_MORE } from "./metaMore.js";
import { SURVIVAL_MORE } from "./survivalMore.js";
import { MULTIVARIATE } from "./multivariate.js";
import { CAUSAL } from "./causal.js";
import { MIXED_MORE } from "./mixedMore.js";
import { REGRESSION } from "./regression.js";
import { SMOOTHING } from "./smoothing.js";
import { TIMESERIES } from "./timeseries.js";
import { DRAWN } from "./drawn.js";
import { FILES } from "./files.js";
import { LINALG, NUMERICS } from "./linalg.js";
import { LINEAR } from "./linear.js";
import { allPairsCode, anovaEffectCode, aovEzCode, dunnettTestCode, onewayTestCode, pairwiseTTestCode, standardizedDifferenceCode, tTestCode, } from "./means.js";
import { baujatCode, metabiasCode, metabinCode, metacontCode, metacorCode, metacumCode, metagenCode, metaincCode, metainfCode, metameanCode, metapropCode, metarateCode, metaregCode, trimfillCode, } from "./meta.js";
import { confintRmaCode, escalcCode, predictRmaCode, ranktestCode, regtestCode, rmaCode, rmaMhCode, rmaPetoCode } from "./metafor.js";
import { confintGlmerCode, confintLmerCode, glmerAnovaCode, glmerCode, glmerSummaryCode, lmerAnovaCode, lmerCode, lmerContestCode, lmerStepCode, lmerSummaryCode, lsMeansCode, mixedPredictCode, ranovaCode, } from "./mixed.js";
import { binomCICode, binomDiffCICode, binomRatioCICode, diagnosticTestsCode, esHCode, esW2Code, goodmanKruskalGammaCode, kappa2Code, kappamFleissCode, oddsRatioCode, polychorCode, } from "./tables.js";
import { binomTestCode, boschlooTestCode, chisqTestCode, fisherTestCode, lblTestCode, mantelhaenTestCode, mcnemarTestCode, propTrendTestCode, stuartMaxwellTestCode, } from "./proportions.js";
import { allPairsRanksCode, blockTestCode, brunnerMunzelTestCode, jonckheereTestCode, kSampleCode, nemenyiTestCode, pageTestCode, pairwiseWilcoxTestCode, wilcoxTestCode, } from "./ranks.js";
import { none } from "./simple.js";
import { NotWritable } from "./text.js";
import { Draft } from "./types.js";
/** The functions with R code (for the tests; rCode reads it) */
export const R_CODE_FUNCTIONS = {
    glm: { ...glmCode, arity: 3 },
    glmSummary: { ...glmSummaryCode, arity: 2 },
    glmAnova: { ...glmAnovaCode, arity: 2 },
    glmPredict: { ...glmPredictCode, arity: 2 },
    glmResiduals: { ...glmResidualsCode, arity: 2 },
    glmConfint: { ...glmConfintCode, arity: 2 },
    coefci: { ...coefciCode, arity: 2 },
    binomCI: { ...binomCICode, arity: 3 },
    binomDiffCI: { ...binomDiffCICode, arity: 5 },
    binomRatioCI: { ...binomRatioCICode, arity: 5 },
    oddsRatio: { ...oddsRatioCode, arity: 2 },
    diagnosticTests: { ...diagnosticTestsCode, arity: 2 },
    goodmanKruskalGamma: { ...goodmanKruskalGammaCode, arity: 2 },
    kappa2: { ...kappa2Code, arity: 2 },
    kappamFleiss: { ...kappamFleissCode, arity: 2 },
    polychor: { ...polychorCode, arity: 3 },
    esH: { ...esHCode, arity: 2 },
    esW2: { ...esW2Code, arity: 1 },
    escalc: { ...escalcCode, arity: 2 },
    rma: { ...rmaCode, arity: 3 },
    confintRma: { ...confintRmaCode, arity: 2 },
    predictRma: { ...predictRmaCode, arity: 2 },
    regtest: { ...regtestCode, arity: 3 },
    ranktest: { ...ranktestCode, arity: 2 },
    rmaMh: { ...rmaMhCode, arity: 1 },
    rmaPeto: { ...rmaPetoCode, arity: 1 },
    metagen: { ...metagenCode, arity: 3 },
    metabin: { ...metabinCode, arity: 5 },
    metacont: { ...metacontCode, arity: 7 },
    metainc: { ...metaincCode, arity: 5 },
    metacor: { ...metacorCode, arity: 3 },
    metamean: { ...metameanCode, arity: 4 },
    metarate: { ...metarateCode, arity: 3 },
    metaprop: { ...metapropCode, arity: 3 },
    metainf: { ...metainfCode, arity: 2 },
    metacum: { ...metacumCode, arity: 2 },
    metabias: { ...metabiasCode, arity: 2 },
    metareg: { ...metaregCode, arity: 2 },
    baujat: { ...baujatCode, arity: 1 },
    trimfill: { ...trimfillCode, arity: 2 },
    refGrid: { ...refGridCode, arity: 2 },
    emmeans: { ...emmeansCode, arity: 3 },
    contrast: { ...contrastCode, arity: 3 },
    pairs: { ...pairsCode, arity: 2 },
    emmSummary: { ...emmSummaryCode, arity: 2 },
    emmConfint: { ...emmConfintCode, arity: 2 },
    emmTest: { ...emmTestCode, arity: 2 },
    emtrends: { ...emtrendsCode, arity: 3 },
    jointTests: { ...jointTestsCode, arity: 2 },
    regrid: { ...regridCode, arity: 2 },
    lmer: { ...lmerCode, arity: 3 },
    glmer: { ...glmerCode, arity: 3 },
    lmerSummary: { ...lmerSummaryCode, arity: 2 },
    glmerSummary: { ...glmerSummaryCode, arity: 2 },
    lmerAnova: { ...lmerAnovaCode, arity: 2 },
    glmerAnova: { ...glmerAnovaCode, arity: 2 },
    lmerContest: { ...lmerContestCode, arity: 3 },
    lsMeans: { ...lsMeansCode, arity: 2 },
    ranova: { ...ranovaCode, arity: 2 },
    lmerStep: { ...lmerStepCode, arity: 2 },
    lmerPredict: { ...mixedPredictCode, arity: 2 },
    glmerPredict: { ...mixedPredictCode, arity: 2 },
    confintLmer: { ...confintLmerCode, arity: 2 },
    confintGlmer: { ...confintGlmerCode, arity: 2 },
    tTest: { ...tTestCode, arity: 3 },
    onewayTest: { ...onewayTestCode, arity: 3 },
    aovEz: { ...aovEzCode, arity: 2 },
    tukeyTest: { ...allPairsCode("tukeyTest"), arity: 3 },
    gamesHowellTest: { ...allPairsCode("gamesHowellTest"), arity: 3 },
    gamesHowellIntervals: none(3, ["confLevel", "levels"], "no R function of these packages: the limits are the difference of the means +- qtukey(confLevel, k, df) * se / sqrt(2), with the standard error and the degrees of freedom of t.test for the pair; PMCMRplus::gamesHowellTest gives the p-values."),
    dunnettTest: { ...dunnettTestCode, arity: 3 },
    pairwiseTTest: { ...pairwiseTTestCode, arity: 3 },
    cohensD: { ...standardizedDifferenceCode("cohens_d"), arity: 3 },
    hedgesG: { ...standardizedDifferenceCode("hedges_g"), arity: 3 },
    etaSquared: { ...anovaEffectCode("eta_squared"), arity: 2 },
    omegaSquared: { ...anovaEffectCode("omega_squared"), arity: 2 },
    epsilonSquared: { ...anovaEffectCode("epsilon_squared"), arity: 2 },
    wilcoxTest: { ...wilcoxTestCode, arity: 3 },
    brunnerMunzelTest: { ...brunnerMunzelTestCode, arity: 3 },
    kruskalTest: { ...kSampleCode("kruskal.test"), arity: 3 },
    friedmanTest: { ...blockTestCode("friedman.test"), arity: 3 },
    jonckheereTest: { ...jonckheereTestCode, arity: 3 },
    pageTest: { ...pageTestCode, arity: 4 },
    kwAllPairsDunnTest: { ...allPairsRanksCode("kwAllPairsDunnTest"), arity: 3 },
    kwAllPairsConoverTest: { ...allPairsRanksCode("kwAllPairsConoverTest", ["single-step"]), arity: 3 },
    kwAllPairsNemenyiTest: { ...nemenyiTestCode, arity: 3 },
    pairwiseWilcoxTest: { ...pairwiseWilcoxTestCode, arity: 3 },
    chisqTest: { ...chisqTestCode, arity: 3 },
    fisherTest: { ...fisherTestCode, arity: 2 },
    boschlooTest: { ...boschlooTestCode, arity: 2 },
    binomTest: { ...binomTestCode, arity: 3 },
    mcnemarTest: { ...mcnemarTestCode, arity: 3 },
    pairedPropDiffCI: none(3, ["confLevel", "levels"], "no R function of these packages: PropCIs::scoreci.mp(b, c, n, conf.level) gives the interval of the second proportion minus the first (the signs turned), to about 1e-7; b and c are the discordant counts of the n pairs."),
    stuartMaxwellTest: { ...stuartMaxwellTestCode, arity: 1 },
    mantelhaenTest: { ...mantelhaenTestCode, arity: 2 },
    propTrendTest: { ...propTrendTestCode, arity: 3 },
    lblTest: { ...lblTestCode, arity: 2 },
    ...DESCRIPTIVE,
    ...LINEAR,
    ...SURVIVAL,
    ...DISTRIBUTIONS,
    ...SPECIAL,
    ...DATA_TOOLS,
    ...POWER,
    ...TESTS,
    ...ROC,
    ...META_MORE,
    ...SURVIVAL_MORE,
    ...MULTIVARIATE,
    ...CAUSAL,
    ...MIXED_MORE,
    ...REGRESSION,
    ...SMOOTHING,
    ...TIMESERIES,
    ...FILES,
    ...DRAWN,
    ...LINALG,
    ...NUMERICS,
};
const isPlainObject = (v) => typeof v === "object" && v !== null && !Array.isArray(v) && !ArrayBuffer.isView(v);
/**
 * The R code of a call of rStats.js: the code that computes the same in R. The arguments are those of the call, in the
 * same places; {@link ref} puts an R expression in the place of any of them, so that the code reads `data = data`
 * instead of holding all the values.
 *
 * It knows every public function of rStats.js. Code whose result would differ is not given: `call` is null and
 * `unsupported` says why. That is so for settings with which R computes something else or stops, for the few functions
 * whose R counterpart gives other results (`glmConfint`, whose limits R interpolates, `trimfill`, `ppr`, `bootTTOST`,
 * `powerStratify`), and for what R does not have (`"not-in-r"`: the data of plots, readable output, `sobelTest` and
 * others). Differences that depend on the data, which the code does not show, are in `notes`.
 *
 * What takes an earlier result, such as a fit, needs its name in R: `ref("fit")`. So do functions of JavaScript
 * (`optim`, `integrate`), which have no R code, and the bytes of a file, for which R needs the name:
 * `rCode("readSav", [ref('"survey.sav"')])`. The code sets R's convergence limits where its defaults stop too early, and
 * leaves the seed of random numbers to you (note `"random"`).
 * Not an R function.
 *
 * @param name The name of the function of rStats.js.
 * @param args The arguments of the call, the options object among them.
 *
 * @example
 * ```ts
 * const code = rCode("glm", ["y ~ age", ref("data"), { family: "binomial", levels: { y: ["No", "Yes"] } }]);
 * code.setup; // ['data$y <- factor(data$y, levels = c("No", "Yes"))']
 * code.call; // "glm(y ~ age, data = data, family = binomial())"
 * rCode("glmPredict", [ref("fit"), { type: "response" }]).call; // 'predict(fit, type = "response", se.fit = TRUE)'
 * ```
 *
 * @category R code
 */
export function rCode(name, args) {
    args = naLabels(args); // generated: na-normalize.mjs
    if (typeof name !== "string")
        throw new TypeError("rCode: the name of the function must be a string");
    if (!Array.isArray(args))
        throw new TypeError("rCode: the arguments must be an array");
    const draft = new Draft();
    let call;
    if (!Object.hasOwn(R_CODE_FUNCTIONS, name))
        draft.refuse("function", `rStats.js has no function ${name}`);
    else {
        const fn = R_CODE_FUNCTIONS[name];
        const at = fn.optionsAt?.(args) ?? fn.arity - 1;
        const options = fn.data?.includes(at) === true ? undefined : args[at];
        if (args.length > fn.arity)
            draft.refuse("form", `${name} takes at most ${fn.arity} arguments`);
        if (isPlainObject(options) && options.kind !== "r-expression") {
            for (const key of Object.keys(options)) {
                if (!Object.hasOwn(fn.options, key))
                    draft.refuse("option", `unknown option '${key}' of ${name}`, { option: key });
                else if (options[key] === null && fn.nullable?.includes(key) !== true)
                    draft.refuse("value", `option '${key}' is null`, { option: key });
            }
        }
        if (draft.unsupported.length === 0) {
            try {
                call = fn.write(args, draft);
            }
            catch (e) {
                if (!(e instanceof NotWritable))
                    throw e;
                draft.refuse("value", e.message);
            }
        }
    }
    if (call === undefined && draft.unsupported.length === 0)
        draft.refuse("form", `an argument of ${name} is missing`);
    if (call === undefined || draft.unsupported.length > 0)
        return { setup: [], call: null, packages: [], unsupported: draft.unsupported, notes: [] };
    return { setup: draft.setup, call, packages: [...draft.packages], unsupported: [], notes: draft.notes };
}
