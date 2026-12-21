// The public functions whose results carry dataUsage (1.46.0 b), with the class of each (test, fit, derived) and the
// functions left out with the reason. Written from classify.tsv (the types) and the decisions of the work log
// (experiments/levels146-log.md, "# 1.46.0 段階 (b)"); output: targets.json and a count per class and area.
import { readFileSync, writeFileSync } from "node:fs";
const rows = readFileSync("experiments/levels146/06-datausage/classify.tsv", "utf8").trim().split("\n").map((l) => l.split("\t"));
const list = (s) => new Set(s.trim().split(/\s+/));
const TESTS = list(`
  ansariTest zTest TukeyHSD binomTest boschlooTest brunnerMunzelTest chisqTest corTest binomDiffEquivalenceTest tost
  fisherTest grubbsTest ksTest mantelhaenTest mcnemarTest dscfAllPairsTest dunnettTest dunnTest gamesHowellTest glhtDunnett
  kwAllPairsDunnTest kwManyOneDunnTest manyOneUTest tamhaneT2Test tukeyTest frdAllPairsConoverTest frdAllPairsNemenyiTest
  frdManyOneNemenyiTest kwAllPairsConoverTest kwAllPairsNemenyiTest kwManyOneConoverTest adTest cvmTest lillieTest
  pearsonTest sfTest onewayTest shapiroTest pairwisePropTest pairwiseTTest pairwiseWilcoxTest poissonTest propTest
  cochranQTest flignerTest friedmanTest kruskalTest moodTest pageTest quadeTest kendallW scheffePostHoc scheffeTest
  gTest lblTest stuartMaxwellTest goodmanKruskalGamma bootTTOST logTOST wilcoxTOST jonckheereTest propTrendTest tTest
  tTOST oddsRatio binomDiffCI binomRatioCI binomCI bartlettTest varTest wilcoxTest shirleyWilliamsTest williamsTest
  leveneTest cohensD hedgesG cronbachAlpha icc ICC kappa2 kappamFleiss blandAltman blandAltmanRegression
  blandAltmanRepeated mcreg polychor polyserial diagnosticTests roc multiclassRoc free1way timeROC survivalROC seSpPPVNPV
  survdiff mauchlyTest qccOverdispersionTest metabias
  boxTest adfTest kpssTest ppTest poTest jarqueBeraTest runsTest terasvirtaTest whiteTest dmTest checkresiduals`);
const FITS = list(`
  lm glm aov aovEz glmNb rlm rq nls polr multinom clm betareg tobit geeglm svyglm glmnet cvGlmnet btm loglm
  lmer glmer clmm coxme coxph survreg survfit cuminc crr rmst2 clogit
  lda manova naiveBayes loess ppr
  metagen metabin metacont metacor metainc metamean metaprop metapropGlmm metarate rma rmaGlmm rmaMh rmaPeto rmaMv
  metareg netmeta discomb match weightit balTab`);
const DERIVED = list(`
  anova aovSummary Anova alias proj modelTables replications confint predict coefci coeftest vcovHC vcovCL
  lmInfluence lmInfluenceMeasures glmInfluence glmInfluenceMeasures glmSummary glmAnova glmConfint glmPredict
  glmNbAnova betaregSummary betaregConfint clmAnova clmConfint clmNominalTest clmPredict clmScaleTest clmSummary clmVcov
  clmmAnova clmmPredict clmmSummary clmmVcov coxmeAnova  geeAnova geeQIC geeSummary geeVcov 
  glmerAnova glmerSummary glmerPredict lmerAnova lmerSummary lmerContest lmerPredict confintLmer confintGlmer
  bootMerLmer bootMerGlmer simulateLmer simulateGlmer kenwardRoger multinomAnova multinomConfint multinomSummary
  multinomVcov nlsAnova nlsConfint nlsSummary  polrAnova polrConfint polrPredict polrSummary polrVcov rlmSummary
  rlmVcov rqAnova rqPredictInterval rqSummary tobitSummary loglmAnova
  add1 drop1 step stepAIC coxZph survfitCoxph timepoints
  emmeans emtrends contrast pairs regrid refGrid emmSummary emmConfint emmTest jointTests emmprep
  ldaPredict manovaSummary predictLoess anovaLoess
  epsilonSquared etaSquared omegaSquared free1waySummary auc coords ciAuc ciCoords covRoc varRoc rocTest smoothRoc
  timeROCAucCurve timeROCAucDiff timeROCCompare timeROCConfint
  confintRma predictRma regtest ranktest robustRma metainf metacum trimfill metaSubgroup profileRmaMv confintRmaMv
  predictRmaMv netsplit netmeasures decompDesign netcomb
  mediate mediationMonteCarlo moderatedMediation sobelTest johnsonNeyman simSlopes weightSummary trimWeights`);
const out = [];
const seen = new Set();
for (const [name, , file, ret] of rows) {
  seen.add(name);
  const cls = TESTS.has(name) ? "test" : FITS.has(name) ? "fit" : DERIVED.has(name) ? "derived" : null;
  if (cls !== null) out.push({ name, class: cls, file, returns: ret });
}
for (const n of [...TESTS, ...FITS, ...DERIVED]) if (!seen.has(n)) console.error("unknown:", n);
writeFileSync("experiments/levels146/06-datausage/targets.json", JSON.stringify(out, null, 1) + "\n");
const count = {};
for (const o of out) count[o.class] = (count[o.class] ?? 0) + 1;
console.log(out.length, JSON.stringify(count));
