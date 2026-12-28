// The functions of rStats.js that R has nothing for (rCode): the data of plots, which R draws and does not return, and
// the texts of rStats.js.
//
// Written for rStats.js.

import { emmipCode, emmPlotCode } from "./emmeans.js";
import { none } from "./simple.js";
import type { RCodeFunction } from "./types.js";

type Entry = RCodeFunction & { arity: number };
const LOCALE = ["locale", "locale.tag", "locale.labels", "locale.messages", "locale.terms", "locale.explain"];
const TEXT = ["as", "digits", "full", "explain", "exponentiate", "backtransf", ...LOCALE];
const WORDS = ["tag", "labels", "messages", "terms", "explain"];

/** Data of a plot: what draws it in R, and the function of rStats.js whose R code gives its numbers */
const plot = (arity: number, options: readonly string[], drawn: string, numbers?: string): Entry =>
  none(arity, options, `R draws this${drawn === "" ? "" : ` (${drawn})`} and does not return its data${numbers === undefined ? "" : `; the numbers are those of ${numbers}`}`);
const text = (arity: number, options: readonly string[]): Entry => none(arity, options, "this is a text of rStats.js: R prints its results in its own words");

export const DRAWN: Record<string, Entry> = {
  emmipData: emmipCode,
  emmPlotData: emmPlotCode,
  acfPlotData: plot(1, [], "plot(acf(x))", "acf"),
  baujatPlotData: plot(1, [], "metafor::baujat(fit)"),
  biplotData: plot(2, ["choices", "scale", "pcBiplot", "variableNames"], "biplot(fit)", "prcomp"),
  blandAltmanPlotData: plot(1, [], "", "blandAltman"),
  boxplotData: plot(2, ["coef", "doConf", "doOut"], "boxplot(x)", "boxplotStats"),
  coefPlotData: plot(2, ["level", "intercept"], "", "confint"),
  coxphForestData: plot(1, [], "survminer::ggforest(fit)", "coxph"),
  cumincPlotData: plot(1, [], "plot(fit)", "cuminc"),
  cusumPlotData: plot(1, [], "plot(qcc::cusum(x))", "cusum"),
  dendrogramData: plot(2, ["hang"], "plot(fit)", "hclust"),
  densityPlotData: plot(2, ["bw", "adjust", "kernel", "weights", "n", "from", "to", "cut", "naRm"], "plot(density(x))", "density"),
  ecdfPlotData: plot(1, [], "plot(ecdf(x))", "ecdf"),
  ewmaPlotData: plot(1, [], "plot(qcc::ewma(x))", "ewma"),
  forecastPlotData: plot(3, ["start", "frequency"], "plot(forecast)", "forecast"),
  forestPlotData: plot(2, ["labels", "level", "transform", "common", "random", "prediction"], "meta::forest(fit)", "metagen"),
  funnelPlotData: plot(2, ["level", "reference", "contours", "contourCentre", "n"], "meta::funnel(fit)"),
  histPlotData: plot(2, ["breaks", "right", "includeLowest"], "hist(x)", "hist"),
  labbePlotData: plot(2, ["flip", "plim"], "metafor::labbe(fit)"),
  lmDiagnosticsData: plot(2, ["idN", "cookLevels", "span"], "plot(fit)", "lmRstandard, lmCooksDistance and lmHatvalues"),
  netgraphData: plot(1, [], "netmeta::netgraph(fit)", "netmeta"),
  ordinalProbData: plot(3, ["at", "n", "from", "to", "type", "level"], "", "clmPredict and polrPredict"),
  predictionBandData: plot(3, ["level"], "", "predict"),
  qccPlotData: plot(1, [], "plot(qcc::qcc(x, type))", "qcc"),
  qqPlotData: plot(1, [], "qqnorm(y); qqline(y)", "qqnorm and qqline"),
  rocPlotData: plot(1, [], "plot(pROC::roc(...))", "roc"),
  survPlotData: plot(2, ["fun", "riskTimes"], "plot(fit)", "survfit"),
  survTableData: plot(2, ["times"], "survminer::ggsurvplot(fit, risk.table = TRUE)", "survfit"),
  format: text(2, TEXT),
  print: text(2, TEXT),
  toBlocks: text(2, TEXT),
  report: text(2, ["style", "as", "digits", "pDigits", "pooled", "effectSize", "exponentiate", ...LOCALE]),
  resolveText: { ...text(2, WORDS), data: [0] },
  translateWarning: text(2, WORDS),
  ...Object.fromEntries(["localeEn", "localeJa", "localeDe", "localeEs", "localeFr", "localeKo", "localePt", "localeZh"].map((k) => [k, text(0, [])])),
  rCode: none(2, [], "this writes the R code of the other functions"),
  ref: none(1, [], "this names an object of R for rCode()"),
};
