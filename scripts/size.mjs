// Measures the bundled size (minified and gzipped) for a set of representative imports, to check that tree-shaking
// works (only the functions used are included), and the size of each area (subpath export) on its own.
//
//   npm run build && node scripts/size.mjs

import { build } from "esbuild";
import { gzipSync } from "node:zlib";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../dist/index.js", import.meta.url));
const cases = [
  ["pnorm", "pnorm"],
  ["pt, qt", "pt, qt"],
  ["qbeta", "qbeta"],
  ["setSeed, rnorm", "setSeed, rnorm"],
  ["tTest", "tTest"],
  ["fisherTest", "fisherTest"],
  ["wilcoxTest", "wilcoxTest"],
  ["solve", "solve"],
  ["svd", "svd"],
  ["eigen", "eigen"],
  ["glm, glmSummary", "glm, glmSummary"],
  ["glm with all its methods", "glm, glmSummary, glmResiduals, glmHatvalues, glmRstandard, glmCooksDistance, glmPredict, glmConfint, glmAnova"],
  ["everything", "*"],
];

const areas = ["distributions", "tests", "linalg", "descriptive", "numerics", "special", "mixed", "regression", "multivariate", "timeseries", "smoothing", "causal", "plot", "emmeans"];
for (const a of areas) cases.push([`rStats.js/${a} (all of it)`, "*", fileURLToPath(new URL(`../dist/entries/${a}.js`, import.meta.url))]);
const mixedEntry = fileURLToPath(new URL("../dist/entries/mixed.js", import.meta.url));
cases.push(["lmer (from /mixed)", "lmer", mixedEntry]);
cases.push(["lmer, lmerSummary, lmerContest, lmerAnova (from /mixed)", "lmer, lmerSummary, lmerContest, lmerAnova", mixedEntry]);
cases.push(["glmer (from /mixed)", "glmer", mixedEntry]);
cases.push(["glmer, glmerSummary, glmerAnova, glmerPredict (from /mixed)", "glmer, glmerSummary, glmerAnova, glmerPredict", mixedEntry]);
cases.push(["clmm with all its methods (from /mixed)", "clmm, clmmSummary, clmmVcov, clmmPredict, clmmAnova", mixedEntry]);
cases.push(["coxme with all its methods (from /mixed)", "coxme, coxmePredict, coxmeAnova", mixedEntry]);
const testsEntry = fileURLToPath(new URL("../dist/entries/tests.js", import.meta.url));
cases.push(["rmaMh, rmaPeto (from /tests)", "rmaMh, rmaPeto", testsEntry]);
cases.push(["rmaMv with its methods (from /tests)", "rmaMv, profileRmaMv, confintRmaMv, predictRmaMv, robustRma, vcalc", testsEntry]);
cases.push(["rmaGlmm (from /tests)", "rmaGlmm", testsEntry]);
cases.push(["the Conover and Nemenyi tests (from /tests)", "kwAllPairsConoverTest, kwManyOneConoverTest, kwAllPairsNemenyiTest, frdAllPairsConoverTest, frdAllPairsNemenyiTest, frdManyOneNemenyiTest", testsEntry]);
cases.push(["varRoc, covRoc, powerRocTest (from /tests)", "varRoc, covRoc, powerRocTest", testsEntry]);
cases.push(["the influence diagnostics of lm and glm (from /tests)", "lmInfluenceMeasures, glmInfluenceMeasures, lmDfbeta, glmDfbeta, glmRstudent", testsEntry]);

const regressionEntry = fileURLToPath(new URL("../dist/entries/regression.js", import.meta.url));
cases.push(["polr (from /regression)", "polr", regressionEntry]);
cases.push(["polr with all its methods (from /regression)", "polr, polrSummary, polrVcov, polrPredict, polrConfint, polrAnova", regressionEntry]);
cases.push(["clm (from /regression)", "clm", regressionEntry]);
cases.push(["clm with all its methods (from /regression)", "clm, clmSummary, clmVcov, clmPredict, clmAnova, clmConfint, clmNominalTest, clmScaleTest", regressionEntry]);
cases.push(["rlm (from /regression)", "rlm", regressionEntry]);
cases.push(["rlm with all its methods (from /regression)", "rlm, rlmSummary, rlmVcov, psiHuber, psiHampel, psiBisquare", regressionEntry]);
cases.push(["nls (from /regression)", "nls", regressionEntry]);
cases.push(["nls with all its methods (from /regression)", "nls, nlsSummary, nlsVcov, nlsPredict, nlsConfint, nlsAnova", regressionEntry]);
cases.push(["rq (from /regression)", "rq", regressionEntry]);
cases.push(["rq with all its methods (from /regression)", "rq, rqSummary, rqPredict, rqPredictInterval, rqAnova", regressionEntry]);
cases.push(["geeglm (from /regression)", "geeglm", regressionEntry]);
cases.push(["geeglm with all its methods (from /regression)", "geeglm, geeSummary, geeVcov, geePredict, geeAnova, geeQIC", regressionEntry]);
cases.push(["glmnet (from /regression)", "glmnet", regressionEntry]);
cases.push(["glmnet with all its methods (from /regression)", "glmnet, glmnetCoef, glmnetPredict, cvGlmnet", regressionEntry]);
const multivariateEntry = fileURLToPath(new URL("../dist/entries/multivariate.js", import.meta.url));
cases.push(["manova with its summary (from /multivariate)", "manova, manovaSummary", multivariateEntry]);
cases.push(["lda with its predictions (from /multivariate)", "lda, ldaPredict", multivariateEntry]);
cases.push(["cancor (from /multivariate)", "cancor", multivariateEntry]);
const smoothingEntry = fileURLToPath(new URL("../dist/entries/smoothing.js", import.meta.url));
cases.push(["loess with its methods (from /smoothing)", "loess, predictLoess, anovaLoess, loessSmooth", smoothingEntry]);
cases.push(["smoothSpline with its predictions (from /smoothing)", "smoothSpline, predictSmoothSpline", smoothingEntry]);
cases.push(["nlm, nlminb and constrOptim (from /numerics)", "nlm, nlminb, constrOptim", fileURLToPath(new URL("../dist/entries/numerics.js", import.meta.url))]);
cases.push(["mle with its methods (from /regression)", "mle, mleSummary, mleProfile, mleConfint", regressionEntry]);
const timeseriesEntry = fileURLToPath(new URL("../dist/entries/timeseries.js", import.meta.url));
cases.push(["fft and specPgram (from /timeseries)", "fft, specPgram", timeseriesEntry]);
cases.push(["structTS with tsSmooth (from /timeseries)", "structTS, tsSmooth", timeseriesEntry]);
cases.push(["bs, ns and interpSpline (from /smoothing)", "bs, ns, interpSpline, predictSpline", smoothingEntry]);
cases.push(["free1way with its summary, intervals and power (from /tests)", "free1way, free1waySummary, free1wayConfint, powerFree1wayTest", testsEntry]);

const rows = [];
for (const [label, names, from = dist] of cases) {
  const contents = names === "*" ? `export * from ${JSON.stringify(from)};` : `export { ${names} } from ${JSON.stringify(from)};`;
  const result = await build({
    stdin: { contents, resolveDir: process.cwd(), loader: "js" },
    bundle: true,
    minify: true,
    format: "esm",
    write: false,
    target: "es2022",
  });
  const code = result.outputFiles[0].contents;
  rows.push([label, code.length, gzipSync(code).length]);
}
const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
console.log("| import | minified | gzip |");
console.log("|---|---|---|");
for (const [label, min, gz] of rows) console.log(`| \`${label}\` | ${kb(min)} | ${kb(gz)} |`);

