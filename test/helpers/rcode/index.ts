// The areas of the cases of rCode (area.ts).
//
// Written for rStats.js.

import type { Area } from "./area.js";
import { dataToolsCases } from "./dataTools.js";
import { descriptiveCases } from "./descriptive.js";
import { linearCases } from "./linear.js";
import { meansCases } from "./means.js";
import { proportionsCases } from "./proportions.js";
import { survivalCases } from "./survival.js";
import { distributionsCases, specialCases } from "./distributions.js";
import { linalgCases, numericsCases } from "./numeric.js";
import { powerCases, powerFree1wayCases, trialSizeCases } from "./power.js";
import { testsCases } from "./tests.js";
import { rocCases } from "./roc.js";
import { metaCases } from "./meta.js";
import { survivalMoreCases } from "./survivalMore.js";
import { multivariateCases } from "./multivariate.js";
import { causalCases } from "./causal.js";
import { mixedMoreCases } from "./mixedMore.js";
import { regressionCases, regressionMoreCases } from "./regression.js";
import { smoothingCases } from "./smoothing.js";
import { timeseriesCases, timeseriesModelCases } from "./timeseries.js";
import { filesCases } from "./files.js";
import { ranksCases } from "./ranks.js";

export { areaFile, flat, resolved, type Area, type AreaCase } from "./area.js";

/** forecast 9.1.0, as the other fixtures of its functions */
const FORECAST = { platform: "amd64", image: "rstats-oracle-amd64:4.6.2-w147b" } as const;
export const AREAS: Area[] = [
  { name: "means", cases: meansCases },
  { name: "ranks", cases: ranksCases },
  { name: "proportions", cases: proportionsCases },
  { name: "linear", cases: linearCases },
  { name: "survival", cases: survivalCases },
  { name: "distributions", cases: distributionsCases },
  { name: "special", cases: specialCases },
  { name: "data-tools", cases: dataToolsCases },
  { name: "power", cases: powerCases },
  { name: "power-free1way", cases: powerFree1wayCases },
  { name: "trial-size", platform: "amd64", cases: trialSizeCases },
  { name: "tests", cases: testsCases },
  { name: "roc", cases: rocCases },
  { name: "meta", cases: metaCases },
  { name: "survival-more", cases: survivalMoreCases },
  { name: "multivariate", cases: multivariateCases },
  { name: "causal", cases: causalCases },
  { name: "mixed-more", cases: mixedMoreCases },
  { name: "regression", cases: regressionCases },
  { name: "regression-more", cases: regressionMoreCases },
  { name: "smoothing", cases: smoothingCases },
  { name: "timeseries", ...FORECAST, cases: timeseriesCases },
  { name: "timeseries-models", ...FORECAST, cases: timeseriesModelCases },
  { name: "files", cases: filesCases },
  { name: "linalg", cases: linalgCases },
  { name: "numerics", cases: numericsCases },
  { name: "descriptive", cases: descriptiveCases },
];
