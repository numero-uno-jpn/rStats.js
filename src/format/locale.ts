// The dictionaries of format(): labels of result properties, messages, and terms (the English strings a result carries,
// such as a test's method or the name of its estimate). English is the default and the fallback of every other
// locale; a label in no dictionary is the property's name split into words. Written for rStats.js (no ported code).

/**
 * The words of one language for format() and print().
 *
 * @category Output
 */
export interface FormatLocale {
  /** The language's tag (BCP 47), e.g. `"en"`, `"ja"` */
  tag: string;
  /** Labels of result properties by their names (`pValue` -> `"p-value"`) */
  labels: Readonly<Record<string, string>>;
  /** Messages with `{name}` placeholders */
  messages: Readonly<Record<string, string>>;
  /** Translations of English strings carried by results (methods, names of estimates and null values) */
  terms: Readonly<Record<string, string>>;
  /** Explanations of the properties a family's layout shows (`{ htest: { pValue: "..." } }`), for `explain: true` */
  explain?: Readonly<Record<string, Readonly<Record<string, string>>>>;
}

/** Labels shared by the results of many functions */
const labels: Record<string, string> = {
  pValue: "p-value",
  pvalue: "p-value",
  pval: "p-value",
  p: "p-value",
  P: "p-value",
  statistic: "statistic",
  parameter: "parameter",
  estimate: "estimate",
  estimates: "estimates",
  confInt: "confidence interval",
  confLevel: "confidence level",
  ci: "confidence interval",
  lower: "lower",
  upper: "upper",
  df: "df",
  dfResidual: "residual df",
  dfNull: "null df",
  n: "n",
  nobs: "observations",
  nObs: "observations",
  se: "standard error",
  stdErr: "standard error",
  stdError: "standard error",
  sd: "standard deviation",
  stdDev: "standard deviation",
  mean: "mean",
  means: "means",
  mode: "mode",
  skewness: "skewness",
  kurtosis: "excess kurtosis",
  median: "median",
  variance: "variance",
  var: "variance",
  method: "method",
  alternative: "alternative",
  nullValue: "null value",
  coefficients: "coefficients",
  coef: "coefficients",
  residuals: "residuals",
  fitted: "fitted values",
  fittedValues: "fitted values",
  sigma: "residual standard error",
  rSquared: "R-squared",
  adjRSquared: "adjusted R-squared",
  fStatistic: "F statistic",
  fPValue: "p-value of F",
  value: "value",
  numdf: "numerator df",
  dendf: "denominator df",
  deviance: "deviance",
  nullDeviance: "null deviance",
  aic: "AIC",
  AIC: "AIC",
  bic: "BIC",
  BIC: "BIC",
  loglik: "log-likelihood",
  logLik: "log-likelihood",
  converged: "converged",
  iter: "iterations",
  iterations: "iterations",
  family: "family",
  link: "link",
  formula: "formula",
  response: "response",
  intercept: "intercept",
  weights: "weights",
  power: "power",
  sigLevel: "significance level",
  alpha: "alpha",
  beta: "beta",
  level: "level",
  levels: "levels",
  type: "type",
  rank: "rank",
  tValue: "t value",
  zValue: "z value",
  zval: "z value",
  auc: "AUC",
  correlation: "correlation",
  covariance: "covariance",
  ratio: "ratio",
  observed: "observed",
  expected: "expected",
  counts: "counts",
  frequency: "frequency",
  groups: "groups",
  group: "group",
  scale: "scale",
  center: "center",
  lambda: "lambda",
  tau2: "tau²",
  I2: "I²",
  Q: "Q",
  rss: "residual sum of squares",
  effects: "effects",
  "Df": "Df",
  "Sum Sq": "Sum Sq",
  "Mean Sq": "Mean Sq",
  "F value": "F value",
  "Pr(>F)": "Pr(>F)",
};

const messages: Record<string, string> = {
  pLess: "< {value}",
  "alternative.two.sided": "alternative hypothesis: true {name} is not equal to {value}",
  "alternative.less": "alternative hypothesis: true {name} is less than {value}",
  "alternative.greater": "alternative hypothesis: true {name} is greater than {value}",
  "alternative.two.sided.plain": "alternative hypothesis: two-sided",
  "alternative.less.plain": "alternative hypothesis: less",
  "alternative.greater.plain": "alternative hypothesis: greater",
  confInt: "{level} percent confidence interval:",
  estimates: "sample estimates:",
  coefficients: "Coefficients:",
  fStatistic: "F statistic: {value} on {numdf} and {dendf} df, p-value: {p}",
  formula: "Formula: {formula}",
  familyLink: "Family: {family} (link: {link})",
  warnings: "Warnings:",
  notShown: "Not shown: {names} (format(x, { full: true }) shows them)",
  values: "{n} values",
  yes: "yes",
  no: "no",
  explanations: "Explanations:",
};

/** English: the default locale, and the fallback of the others */
/** The explanations of the API reference (the TSDoc of HTest's properties) */
const explain = {
  htest: {
    alternative: "Alternative hypothesis.",
    confInt: "Confidence interval [lower, upper].",
    estimate: "Estimate(s) of the parameter being tested.",
    pValue: "p-value of the test.",
    parameter: "Parameter of the null distribution of the statistic, such as degrees of freedom.",
    statistic: "Value of the test statistic.",
  },
};

export const en: FormatLocale = { tag: "en", labels, messages, terms: {}, explain };
