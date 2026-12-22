import { describe, expect, it, vi } from "vitest";
import { format, localeJa, print, toBlocks, translateWarning, type FormatLocale } from "../src/entries/format.js";

const warning = "glm.fit: algorithm did not converge";
const unknown = "a warning introduced by an application";

const locales: FormatLocale[] = [
  localeJa(),
  { tag: "zh-Hans", labels: {}, messages: {}, terms: {} },
  { tag: "ko", labels: {}, messages: {}, terms: {} },
  { tag: "es", labels: {}, messages: {}, terms: {} },
  { tag: "de", labels: {}, messages: {}, terms: {} },
  { tag: "fr", labels: {}, messages: {}, terms: {} },
  { tag: "pt-BR", labels: {}, messages: {}, terms: {} },
];

describe("translateWarning", () => {
  it("keeps the original message in English and for unknown messages", () => {
    expect(translateWarning(warning)).toBe(warning);
    expect(translateWarning(unknown, localeJa())).toBe(unknown);
    expect(translateWarning("", localeJa())).toBe("");
  });

  it("translates matching and mediation warnings in every built-in locale", () => {
    const messages = [
      "replace==FALSE, but there are more (weighted) treated obs than control obs.  Some treated obs will not be matched.  You may want to estimate ATC instead.",
      "replace==FALSE, but there are more (weighted) control obs than treated obs.  Some control obs will not be matched.  You may want to estimate ATT instead.",
      "'Match' object contains no valid matches (probably because of the caliper or the exact option).",
      "'robustSE' is ignored for nonparametric bootstrap",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        expect(translated.length).toBeGreaterThan(0);
      }
    }
  });

  it("translates the auto-ARIMA warnings in every built-in locale", () => {
    const messages = [
      "Guerrero's method for selecting a Box-Cox parameter (`lambda`) is given for strictly positive data.",
      "More than one seasonal difference is not recommended. Consider using only one seasonal difference.",
      "Three or more differences are not recommended. Consider reducing the total number of differences.",
      "Specified `alpha` value is less than the minimum, setting `alpha = 0.01`.",
      "Specified `alpha` value is larger than the maximum, setting `alpha = 0.1`.",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        expect(translated.length).toBeGreaterThan(0);
      }
    }
  });

  it("translates audited fixed IO warnings in every built-in locale", () => {
    const messages = ["the text was read as ISO-2022-JP (its escape sequences)","incomplete final line found","EOF within quoted string","header and 'col.names' are of different lengths"];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        expect(translated.length).toBeGreaterThan(0);
      }
    }
  });

  it("translates audited encoding and spreadsheet date warnings in every built-in locale", () => {
    const messages = ["the text is not UTF-8, Shift_JIS or EUC-JP (too many bytes invalid in each); it was read as windows-1252","incomplete final line found by readTableHeader","NA inserted for an unsupported date prior to 1900","NA inserted for impossible 1900-02-29 datetime","NA inserted for a date beyond the range of date-times","the strings are not UTF-8, Shift_JIS or EUC-JP (too many bytes invalid in each); they were read as windows-1252"];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        expect(translated.length).toBeGreaterThan(0);
      }
    }
  });

  it("translates audited clustering and class-interval warnings in every built-in locale", () => {
    const messages = ["Min number of clusters is greater than the unique number of elements in\nthe input vector, both k.min and k.max are set to the number of\nunique number of input values.\n","Max number of clusters is greater than the unique number of\nelements in the input vector, and k.max is set to the number of\nunique number of input values.\n","Min number of clusters used. Consider decreasing k!\n","Max number of clusters used. Consider increasing k!\n","var has missing values, omitted in finding classes","n greater than number of different finite values\\nn reset to number of different finite values","n same as number of different finite values\\neach different finite value is a separate class","variable range greater than fixedBreaks","N is large, and some styles will run very slowly; sampling imposed"];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        expect(translated.length).toBeGreaterThan(0);
      }
    }
  });

  it("translates audited smoothing and optimization warnings in every built-in locale", () => {
    const messages = ["both 'span' and 'enp.target' specified: 'span' will be used","cross-validation with non-unique 'x' values seems doubtful","gradient supplied is of the wrong length or mode, so ignored","bounds can only be used with method L-BFGS-B (or Brent)","one-dimensional optimization by Nelder-Mead is unreliable:\nuse \"Brent\" or optimize() directly","method L-BFGS-B uses 'factr' (and 'pgtol') instead of 'reltol' and 'abstol'","NAs introduced by coercion to integer range"];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        expect(translated.length).toBeGreaterThan(0);
      }
    }
  });

  it("translates audited causal and meta-analysis warnings in every built-in locale", () => {
    const messages = ["replace==FALSE, but there are more (weighted) control obs than treated obs.  Some obs will be dropped.  You may want to estimate ATC instead","Argument 'Q.Cochrane' only considered for Mantel-Haenszel method in combination with DerSimonian-Laird estimator.","Note, no continuity correction considered for method = \"Peto\".","Note, studies with non-positive values for sd.e or sd.c get no weight in meta-analysis.","Studies with non-positive standard deviation get no weight in meta-analysis.","Studies with NAs omitted from model fitting.","Not possible to fit RE/ME model='UM.RS' with nAGQ > 1 with glmer(). nAGQ automatically set to 1.","Cannot fit saturated model (set 'verbose=TRUE' to obtain further details).","Some yi/vi values are NA.","Argument 'R' specified, but list name(s) not in 'random'.","There are outcomes with non-positive sampling variances.","Inner factor has only a single level, so fixed value of rho to 0.","Arguments 'tau2.levels' and 'gamma2.levels' ignored when obtaining fitted values."];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        expect(translated.length).toBeGreaterThan(0);
      }
    }
  });

  it("translates audited GLM iteration and convergence warnings in every built-in locale", () => {
    const messages = ["step size truncated due to divergence","step size truncated: out of bounds","step size truncated due to increasing deviance","inner loop 3; cannot correct step size","glm.fit: the linear predictor was still changing at convergence: the data may be separated (no finite maximum likelihood estimates)","glm.fit: algorithm stopped at boundary value","fitting to calculate the null deviance did not converge -- increase 'maxit'?"];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        expect(translated.length).toBeGreaterThan(0);
      }
    }
  });

  it("translates audited Ansari-Bradley and ROC warnings in every built-in locale", () => {
    const messages = ["cannot compute exact p-value with ties","cannot compute exact confidence interval with ties","cannot compute confidence set, returning NA","samples differ in location: cannot compute confidence set, returning NA","cannot compute asymptotic confidence set or estimator","cannot compute estimate, returning NA","ci.auc() of a ROC curve with AUC == 1 is always 1-1 and can be misleading.","NA value(s) produced during bootstrap were ignored.","roc.test() of two ROC curves with AUC == 1 has always p.value = 1 and can be misleading.","The ROC curves seem to be paired. Consider performing a paired roc.test.","DeLong's test should not be applied to ROC curves with a different direction.","Venkatraman's test should not be applied to ROC curves with different directions."];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        expect(translated.length).toBeGreaterThan(0);
      }
    }
  });

  it("translates audited free1way, power, and ROC variance warnings in every built-in locale", () => {
    const messages = ["incompatible length of argument 'mu' in free1way","the penalised likelihood is flat or unbounded where two steps meet: the estimate depends on the optimiser (as R's)","the estimate is not finite (the groups are separated)","cannot compute exact permutation distribution in free1way","No significance level [0, 1] can be found to achieve the desired power","No p1 in [0, p2] can be found to achieve the desired power","No p2 in [p1, 1] can be found to achieve the desired power","var() of a ROC curve with AUC == 1 is always 0 and can be misleading.","ROC curves are unpaired.","cov() of two ROC curves with AUC == 1 is always 0 and can be misleading."];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        expect(translated.length).toBeGreaterThan(0);
      }
    }
  });

  it("translates audited glmnet, mixed-model, ANOVA, and ordinal-model warnings in every built-in locale", () => {
    const messages = ["Only deviance, class, mse, mae available as type.measure for Multinomial models; deviance used instead","Only mse, deviance, mae available as type.measure for Gaussian models; mse used instead","Only deviance, mse, mae available as type.measure for Poisson models; deviance used instead","Too few (< 10) observations per fold for type.measure='auc' in cv.lognet; changed to type.measure='deviance'. Alternatively, use smaller value for nfolds","NAs detected in profiling","the profile interval of the dispersion (.sigma) is not computed","Design is unbalanced - use se.contrast() for se's","SEs for type 'means' are not implemented","an intercept is needed and assumed in 'formula'","se.fit and interval set to FALSE for type = 'class'","predictions from column rank-deficient fit may be misleading"];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        expect(translated.length).toBeGreaterThan(0);
      }
    }
  });

  it("translates audited Cox, meta-analysis, spline, and survival warnings in every built-in locale", () => {
    const messages = ["cluster specified with robust=FALSE, cluster ignored","Ran out of iterations and did not converge","one or more coefficients may be infinite","Cannot estimate the sampling variance when ni <= 3.","Some 'yi' and/or 'vi' values equal to +-Inf. Recoded to NAs.","all interior knots match left boundary knot","shoving 'interior' knots matching boundary knots to inside","some 'x' values beyond boundary knots may cause ill-conditioned bases","Invalid status value, converted to NA","Invalid interval: start > stop, NA created"];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        expect(translated.length).toBeGreaterThan(0);
      }
    }
  });

  it("translates audited Bradley-Terry, GLM-family, mixed-model, and multinomial warnings in every built-in locale", () => {
    const messages = ["Player ability saturated - equivalent to fitting separate abilities.","Ability modelled by predictors but no random effects","non-integer counts in a binomial glm!","non-integer #successes in a binomial glm!","failed to find model names, assigning generic names","some models fit with REML = TRUE, some not","fitted probabilities numerically 0 or 1 occurred: the maximum of the likelihood does not exist (separated data)","the Newton iterations did not converge: the maximum of the likelihood may not exist (separated data)"];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        expect(translated.length).toBeGreaterThan(0);
      }
    }
  });

  it("translates audited density and quality-control chart warnings in every built-in locale", () => {
    const messages = ["sum(weights) != 1  -- will not get true density","Selecting bandwidth *not* using 'weights'","collapsing to unique 'x' values","Some computed values for the type II error have been rounded due to the discreteness of the binomial distribution. Thus, some ARL values might be meaningless.","Some computed values for the type II error have been rounded due to the discreteness of the Poisson distribution. Thus, some ARL values might be meaningless.","target value is not within specification limits...","chart 'type' not specified, assuming \"xbar\""];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        expect(translated.length).toBeGreaterThan(0);
      }
    }
  });

  it("translates concatenated warnings with typed placeholders in every built-in locale", () => {
    const cases = [
      ['accuracy loss in conversion from "1234567890123456" to numeric', "1234567890123456"],
      ["geeglm did not converge in 25 iterations", "25"],
      ["profile confidence limits are unavailable for parameter 'sigma'", "sigma"],
      ["profile confidence limit could not be found for 'beta[2]'", "beta[2]"],
      ["'rlm' failed to converge in 80 steps", "80"],
    ] as const;
    for (const [message, value] of cases) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        expect(translated).toContain(value);
      }
    }
    expect(translateWarning("geeglm did not converge in 2.5 iterations", localeJa())).toBe("geeglm did not converge in 2.5 iterations");
  });

  it("translates audited ANOVA, mixed-model, and regression warnings in every built-in locale", () => {
    const messages = ["HF eps > 1 treated as 1","Error() model is singular","the model contains only an intercept: Type III test substituted","a variance parameter is at its bound 0; it is left out of the covariance","the maximisation of the integrated likelihood did not converge","the response appeared on the right-hand side and was dropped","tests made without re-estimating 'theta'","alternation limit reached","Contrast is rank deficient and test may be affected","some parameters not specified in setParams()","start values do not satisfy constraints","quantile regression did not converge within the iteration limit","attempting model selection on an essentially perfect fit is nonsense"];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        expect(translated.length).toBeGreaterThan(0);
      }
    }
  });

  it("translates the complete WeightIt separation warning in every built-in locale", () => {
    const message = "Propensity scores numerically equal to 0 or 1 were estimated, indicating perfect separation. These may yield problems with inference. See `?method_glm` (`?WeightIt::method_glm()`) for details.";
    expect(translateWarning(message)).toBe(message);
    for (const locale of locales) {
      const translated = translateWarning(message, locale);
      expect(translated).not.toBe(message);
      expect(translated).toContain("0");
      expect(translated).toContain("1");
    }
  });

  it("translates audited agreement, ICC, and inference warnings in every built-in locale", () => {
    const messages = ["confidence intervals are unavailable for an exact fit","more than half of the observations lie exactly on the fitted line; scale and inference are undefined","Item =  had no variance and was deleted but still is counted in the score","the standard deviation of the differences is not positive at some of the means: the limits cross there","the between-subject variance of the differences is negative: set to 0","cannot compute simulated p-value with zero marginals","ci.coords() of a ROC curve with AUC == 1 is always a null interval and can be misleading.","essentially perfect fit for ‘1’: summary may be unreliable","the Passing-Bablok interval is not defined for so few points: its limits are -Inf and Inf","p-value is smaller than 7.37e-10, cannot be computed more accurately"];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        expect(translated.length).toBeGreaterThan(0);
      }
    }
  });

  it("translates audited encoding, ROC, equivalence, and rank-test warnings in every built-in locale", () => {
    const messages = ["the text was read as UTF-8, but it has no Japanese as UTF-8 and is also valid Shift_JIS: give encoding: \"CP932\" if it looks garbled","the strings were read as UTF-8, but they have no Japanese as UTF-8 and are also valid Shift_JIS: give encoding: \"CP932\" if they look garbled","the table has fewer than 2 rows","the table has fewer than 2 columns","'response' has more than two levels. Consider setting 'levels' explicitly or using 'multiclass.roc' instead","Unequal number of pairs; using smallest n","Equivalence interval does not include zero.","MET test may have higher error rates than a nil two-tailed test. Consider wider equivalence bounds.","cannot compute confidence interval when all observations are zero or tied","requested conf.level not achievable","As alternative is 'two.sided', method was set to 'boot'.","As method is 'boot', alternative was set to 'two.sided'."];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        expect(translated.length).toBeGreaterThan(0);
      }
    }
  });

  it("translates readxl cell warnings with typed cell and content placeholders", () => {
    const cases = [
      ["Coercing boolean to numeric in B4 / R4C2", "B4 / R4C2"],
      ["Expecting numeric in C7 / R7C3: got a date", "C7 / R7C3"],
      ["Expecting numeric in D2 / R2C4: got 'not numeric'", "D2 / R2C4"],
      ["Coercing text to numeric in E9 / R9C5: '123.45'", "E9 / R9C5"],
      ["Coercing numeric to date in F3 / R3C6", "F3 / R3C6"],
      ["Expecting date in G8 / R8C7: got boolean", "G8 / R8C7"],
      ["Expecting logical in H5 / R5C8: got 'unknown'", "H5 / R5C8"],
    ] as const;
    for (const [message, cell] of cases) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        expect(translated).toContain(cell);
      }
    }
  });

  it("translates meta vcalc cluster and ignored-argument templates", () => {
    const cases = [
      ["The var-cov matrix appears to be not positive definite in cluster study-A.", "study-A"],
      ["Arguments 'obs,type,rho' ignored for when 'rvars' is specified.", "obs,type,rho"],
      ["There are missing values in 'rvals' for cluster site.2.", "site.2"],
    ] as const;
    for (const [message, value] of cases) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        expect(translated).toContain(value);
      }
    }
  });

  it("translates automatic text-encoding selection warnings", () => {
    const messages = [
      "the text was read as UTF-16LE (its byte-order mark)",
      "the text was read as UTF-16BE (its byte-order mark)",
      'the text was read as Shift_JIS (it is not valid UTF-8); if the text is not Japanese (Chinese or Korean, say), give its encoding ("GB18030", "Big5", "EUC-KR")',
      'the text was read as EUC-JP (it is not valid UTF-8, and EUC-JP fits it better than Shift_JIS); if the text is not Japanese (Chinese or Korean, say), give its encoding ("GB18030", "Big5", "EUC-KR")',
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        expect(translateWarning(message, locale)).not.toBe(message);
      }
    }
  });

  it("translates multivariate meta-analysis term and omission-count warnings", () => {
    const messages = [
      "There are rows/columns in the 'R' matrix for 'study-group' for which there are no data.",
      "Single-level factor(s) found in 'random' argument. Corresponding 'sigma2' value(s) fixed to 0.",
      "1 row with NAs omitted from model fitting.",
      "3 rows with NAs omitted from model fitting.",
      "1 study with NAs omitted from model fitting.",
      "4 studies with NAs omitted from model fitting.",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        if (message.includes("study-group")) expect(translated).toContain("study-group");
        if (message.startsWith("3 rows") || message.startsWith("4 studies")) expect(translated).toContain(message[0]);
      }
    }
  });

  it("translates ANOVA and ordinal-model templates with lists, terms, and solver messages", () => {
    const messages = [
      "Missing values for 2 ID(s), which were removed before analysis:\nID-A, ID-B",
      "The Huynh-Feldt epsilon of group:time is undefined (d - p GG <= 0)",
      "The Huynh-Feldt epsilon of group:time is undefined (d - p GG <= 0): corrected with GG",
      "The error SSP matrix of group:time is singular: no Mauchly test (the epsilons are still defined)",
      "non-factors ignored: age, site",
      "(-1) step size truncated due to divergence",
      "(-1) step size truncated due to divergence\nIn addition: iteration limit reached",
      "the profile of threshold[1] does not reach the upper limit",
      "the profile of threshold[2] does not reach the lower limit",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        const intentionalOptimizerMessage = message.startsWith("(-1) ") &&
          !message.endsWith("\nIn addition: iteration limit reached");
        if (intentionalOptimizerMessage) expect(translated).toBe(message);
        else expect(translated).not.toBe(message);
        if (message.includes("group:time")) expect(translated).toContain("group:time");
        if (message.includes("ID-A")) expect(translated).toContain("ID-A");
        if (message.includes("age, site")) expect(translated).toContain("age, site");
      }
    }
  });

  it("translates multinomial, model-selection, causal, clustering, and smoothing templates", () => {
    const cases: readonly [string, readonly string[]][] = [
      ["group ‘case’ is empty", ["case"]],
      ["group ‘control’ has only rows of weight 0: its coefficients are not identified", ["control"]],
      ["design appears to be rank-deficient, so dropping some coefs: beta2, beta3", ["beta2", "beta3"]],
      ["using the 42/50 rows from a combined fit", ["42", "50"]],
      ["F test assumes 'quasiPoisson' family", ["Poisson"]],
      ["F test assumes quasiBinomial family", ["Binomial"]],
      ["`stabilize` cannot be used with CBPS and will be ignored.", ["CBPS"]],
      ["All weights are 1.25, possibly indicating an estimation failure.", ["1.25"]],
      ["Quick-TRANSfer stage steps exceeded maximum (= 100)", ["100"]],
      ["did not converge in 1 iteration", ["1"]],
      ["did not converge in 12 iterations", ["12"]],
      ["Type mismatch between training and new data for variable 'age'. Did you use factors with numeric labels for training, and numeric values for new data?", ["age"]],
      ["'k' must be odd!  Changing 'k' to 5", ["5"]],
      ["'k' is bigger than 'n'!  Changing 'k' to 7", ["7"]],
    ];
    for (const [message, preservedValues] of cases) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        for (const value of preservedValues) expect(translated).toContain(value);
      }
    }
  });

  it("translates Stata import warnings with alias and release placeholders", () => {
    const messages = [
      "an alias variable (weight_alias): Stata 18's links to a variable in another frame, whose values are not in the file; read as missing",
      "2 alias variables (weight_alias, id_alias): Stata 18's links to a variable in another frame, whose values are not in the file; read as missing",
      "the strL references are written as in format 118 (2 + 6 bytes, as haven 2.5.5 writes format 118), not as Stata's documentation of 118 says (3 + 5); read that way",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        if (message.includes("weight_alias")) expect(translated).toContain("weight_alias");
        if (message.includes("id_alias")) expect(translated).toContain("id_alias");
        if (message.includes("118")) expect(translated).toContain("118");
      }
    }
  });

  it("translates haven encoding and invalid-byte warnings with typed captures", () => {
    const messages = [
      "the file does not declare its character encoding; its strings were read as Shift_JIS (they are not valid UTF-8)",
      "its strings were read as Shift_JIS (they are not valid UTF-8)",
      "the file does not declare its character encoding; its strings were read as EUC-JP (they are neither valid UTF-8 nor valid Shift_JIS)",
      "its strings were read as EUC-JP (they are neither valid UTF-8 nor valid Shift_JIS)",
      'the strings were read as Shift_JIS, the encoding they fit best; 1 sequence is not valid in it: read as "�"',
      'the strings were read as EUC-JP, the encoding they fit best; 3 sequences are not valid in it: read as "�"',
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        if (message.includes("Shift_JIS")) expect(translated).toContain("Shift_JIS");
        if (message.includes("EUC-JP")) expect(translated).toContain("EUC-JP");
        if (message.includes("3 sequences")) expect(translated).toContain("3");
        if (message.includes("�")) expect(translated).toContain("�");
      }
    }
  });

  it("translates Cox, GLM, ANOVA, and formula templates with typed captures", () => {
    const messages = [
      "Loglik converged before variable  2,4 ; coefficient may be infinite. ",
      "Loglik converged before variable  3 ; beta may be infinite. ",
      "no observations informative at iteration 12",
      "non-finite coefficients at iteration 5",
      "model 2 has not converged: its deviance is not that of the maximum likelihood fit",
      "using F test with a 'quasipoisson' family is inappropriate",
      "problem with term 3 in model.matrix: no columns are assigned",
      "'df' was too small; have used 4",
      "non-integer x = 1.234567",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        for (const value of ["2,4", "3", "12", "5", "2", "quasipoisson", "4", "1.234567"]) {
          if (message.includes(value)) expect(translated).toContain(value);
        }
      }
    }
  });

  it("translates multiclass ROC, bootstrap, sample-size, and pivot templates", () => {
    const messages = [
      "You did not provide decision values for the following classes: classB, classC.",
      "The following classes were not found in 'response': unknown1, unknown2.",
      "3 NA value(s) produced during bootstrap were ignored.",
      "The following arguments were ignored: method,auc,focus",
      "  Optimal sample size too close to nmax. \n  Try increasing nmax (current value = 120)\n",
      "only 4 designs with n at most 30",
      "Expected 3 pieces. Additional pieces discarded in 2 rows [1, 3].",
      "Expected 2 pieces. Missing pieces filled with `NA` in 1 rows [4].",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        for (const value of ["classB", "classC", "unknown1", "unknown2", "3", "method,auc,focus", "120", "4", "30", "1, 3", "4"]) {
          if (message.includes(value)) expect(translated).toContain(value);
        }
      }
    }
  });

  it("translates time-series, plotting, spline, model, and test templates", () => {
    const messages = [
      "possible convergence problem: optim gave code = 1",
      "Comparison discrepancy in group \"dose\", low - high:\n    Target overlap = 0.1234, overlap on graph = 0.1200",
      "not using invalid df; must have 1 < df <= n := #{unique x} = 18",
      "models with response ‘y2’, ‘y3’ removed because response differs from model 1",
      "5 cases omitted due to missing values",
      "Nothing selected by 'which=\"beta[2]\"'",
      "'x' has been rounded to integer: 1.2, 2.8 -> 1, 3",
      "initial correlation inadmissible, 1.234, set to 0.999",
      "3 of the 20 replicates have no statistic (a resample with no spread at the observed difference): left out of the p-values",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        for (const value of ["1", "dose", "low", "high", "0.1234", "0.1200", "18", "y2", "y3", "5", "beta[2]", "1.2", "2.8", "0.999", "3", "20"]) {
          if (message.includes(value)) expect(translated).toContain(value);
        }
      }
    }
  });

  it("translates delimited-text parsing and shape warnings with row and column details", () => {
    const messages = [
      'the text was read as Shift_JIS, the encoding it fits best; 1 sequence is not valid Shift_JIS (2): read as "�"',
      'the text was read as EUC-JP, the encoding it fits best; 3 sequences are not valid EUC-JP (2, 4, 7): read as "�"',
      '1 sequence is not valid UTF-8 (3): read as "�"',
      '2 sequences are not valid UTF-8 (3, 5): read as "�"',
      "column '患者番号': full-width digits read as numbers",
      "a quote is never closed (3, 5): it was read as a character",
      "the first lines have 5 fields but there are 3 names: the other columns were named V4 to V5",
      "2 has more fields than the 4 columns: the columns V5 to V6 were added",
      "2, 4 have more fields than the 4 columns: the columns V5 to V6 were added",
      "7 has fewer than 4 fields: the others were read as missing (as fill does)",
      "7, 9 have fewer than 4 fields: the others were read as missing (as fill does)",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        for (const value of ["Shift_JIS", "EUC-JP", "UTF-8", "患者番号", "3, 5", "V4 to V5", "V5 to V6", "2, 4", "7, 9"]) {
          if (message.includes(value)) expect(translated).toContain(value);
        }
      }
    }
  });

  it("translates left and right spline boundary-knot warnings", () => {
    for (const message of [
      "all interior knots match left boundary knot",
      "all interior knots match right boundary knot",
    ]) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) expect(translateWarning(message, locale)).not.toBe(message);
    }
  });

  it("translates propagated constant warnings from helper and model layers", () => {
    const messages = [
      'prediction from rank-deficient fit; attr(*, "non-estim") has doubtful cases',
      'the file declares UTF-8 but its strings are not valid UTF-8; the encoding was found from the strings (encoding: "UTF-8" reads them as declared)',
      "Binning grid too coarse for current (small) bandwidth: consider increasing 'gridsize'",
      "Bias adjustment skipped: No valid 'sigma' provided\n(And perhaps bias.adjust should NOT be used; see ? summary.emmGrid)",
      "longer object length is not a multiple of shorter object length",
      "essentially perfect fit: summary may be unreliable",
      "Assuming constant prediction variance even though model fit is weighted\n",
      "extreme order statistics used as endpoints",
      "no overdispersion: the likelihood increases to the Poisson limit, and the estimate of theta is infinite",
      "estimate truncated at zero",
      "variance-covariance matrix computed from finite-difference Hessian is\nnot positive definite or contains NA values: falling back to var-cov estimated from RX",
      "glmer: fitted means numerically 0 or 1 occurred: the data may be separated (no finite maximum likelihood estimates)",
      "Option grouped=FALSE enforced in cv.glmnet, since < 3 observations per fold",
      "one multinomial or binomial class has fewer than 8  observations; dangerous ground",
      "Missing values detected. NAs dropped.",
      "'y' is numeric but has only 2 unique values.\n  If this is a grouping variable, convert it to a factor.",
      "Sample size > 100 or data with ties \n p-value based on normal approximation. Specify nperm for permutation p-value",
      "Sample data with ties \n p-value based on normal approximation. Specify nperm for permutation p-value.",
      "The Geometric distribution is quite skewed, it is better to set conf at the required confidence level (0 < conf < 1) instead of as a multiplier of sigma.",
      "Warning: setting bound type to SMD produces biased results!",
      "the restricted mean is NaN: the largest time is infinite (give a finite 'rmean')",
      "Invalid status value, converted to NA",
      "Weights are all the same and will not be trimmed.",
      "Weights are all the same in each treatment group and will not be trimmed.",
      "(from `glm()`): glm.fit: algorithm did not converge.",
      "The covariate balancing conditions could not be solved, so the covariates will not be exactly balanced.",
      "The optimization failed to converge; consider using fewer covariates or a different link function.",
      "The estimated weights do not balance the covariates, indicating the optimization arrived at a degenerate solution. Try decreasing the number of variables supplied to the optimization."
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) expect(translateWarning(message, locale)).not.toBe(message);
    }
  });

  it("translates propagated dynamic warnings while preserving numeric values", () => {
    const messages = [
      "`at` must be less than 50, the number of units. Weights will not be trimmed.",
      "from glmnet C++ code (error code -10003); Number of nonzero coefficients along the path exceeds pmax=20 at 3th lambda value; solutions for larger lambdas returned",
      "Ratio n0 / n3 is 7.25 and outside the range.\n\n                       Test results may not be accurate.",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        for (const value of ["50", "10003", "20", "3", "7.25"]) if (message.includes(value)) expect(translated).toContain(value);
      }
    }
  });

  it("translates remaining variable-origin warnings and polycor/CLM branches", () => {
    const messages = [
      "se.fit computation uses an approximation to estimate the sampling distribution of the parameters",
      "Solution may be nonunique",
      "no konvergence after 40 iterations",
      "1 row with zero marginal removed",
      "3 rows with zero marginals removed",
      "1 column with zero marginal removed",
      "2 columns with zero marginals removed",
      "inadmissible correlation set to 0.9999",
      "inadmissible correlation set to -0.9999",
      "(1) Hessian is numerically singular: parameters are not uniquely determined",
      "(1) Hessian is numerically singular: parameters are not uniquely determined \nIn addition: Absolute convergence criterion was met, but relative criterion was not met",
      "fitting to calculate the null deviance did not converge -- increase 'maxit'?",
      "alternation limit reached",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        if (message.includes("40")) expect(translated).toContain("40");
        if (message.includes("3 rows")) expect(translated).toContain("3");
        if (message.includes("2 columns")) expect(translated).toContain("2");
        if (message.includes("0.9999")) expect(translated).toContain("0.9999");
      }
    }
  });

  it("translates a catalogued warning in every built-in locale", () => {
    const translations = locales.map((locale) => translateWarning(warning, locale));
    expect(translations).toEqual([
      "glm.fit: アルゴリズムが収束しませんでした",
      "glm.fit: 算法未能收敛",
      "glm.fit: 알고리즘이 수렴하지 않았습니다",
      "glm.fit: el algoritmo no convergió",
      "glm.fit: Der Algorithmus ist nicht konvergiert",
      "glm.fit : l’algorithme n’a pas convergé",
      "glm.fit: o algoritmo não convergiu",
    ]);
    expect(new Set(translations).size).toBe(translations.length);
  });

  it("translates only warning lists in toBlocks and format, without mutating the result", () => {
    const result = { warnings: [warning, unknown, ""] };
    const before = { warnings: result.warnings.slice() };
    const blocks = toBlocks(result, { locale: localeJa() });
    const list = blocks.find((block) => block.type === "list" && typeof block.title === "object" && "label" in block.title && block.title.label === "warnings");
    expect(list?.type).toBe("list");
    if (list?.type === "list") expect(list.items).toEqual(["glm.fit: アルゴリズムが収束しませんでした", unknown]);
    expect(format(result, { locale: localeJa() })).toContain("glm.fit: アルゴリズムが収束しませんでした");
    expect(result).toEqual(before);
  });

  it("leaves warning lists in English when toBlocks has no locale", () => {
    const blocks = toBlocks({ warnings: [warning] });
    const list = blocks.find((block) => block.type === "list" && typeof block.title === "object" && "label" in block.title && block.title.label === "warnings");
    if (list?.type === "list") expect(list.items).toEqual([warning]);
  });

  it("translates warning items in print through the same display path as format", () => {
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    try {
      for (const locale of locales) {
        const result = { warnings: [warning] };
        const formatted = format(result, { locale });
        print(result, { locale });
        expect(log).toHaveBeenCalledTimes(1);
        expect(log).toHaveBeenCalledWith(formatted);
        log.mockClear();
      }
    } finally {
      log.mockRestore();
    }
  });

  it("does not translate messages lists or arbitrary text", () => {
    const blocks = toBlocks({ messages: [warning], note: warning }, { locale: localeJa() });
    expect(JSON.stringify(blocks)).toContain(warning);
  });
  it("translates the CLM invalid-threshold warning in every built-in locale", () => {
    const message = "Not all thresholds are increasing: fit is invalid";
    expect(translateWarning(message)).toBe(message);
    for (const locale of locales) {
      const translated = translateWarning(message, locale);
      expect(translated).not.toBe(message);
      expect(translated.length).toBeGreaterThan(0);
    }
  });


  it("validates numeric-text warning placeholders without changing their source text", () => {
    const validValues = ["1.234567890123456789e+12", "-Inf", "NaN", " 1.25 "];
    const invalid = 'accuracy loss in conversion from "not numeric" to numeric';
    for (const value of validValues) {
      const message = `accuracy loss in conversion from "${value}" to numeric`;
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        expect(translated).toContain(value);
      }
    }
    for (const locale of locales) expect(translateWarning(invalid, locale)).toBe(invalid);
  });


  it("translates both generic and focal-group weight trimming limits", () => {
    const messages = [
      "`at` must be less than 5, the number of units. Weights will not be trimmed.",
      "`at` must be less than 5, the number of units for which treat is not control group. Weights will not be trimmed.",
    ];
    for (const message of messages) {
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        expect(translated).toContain("5");
        if (message.includes("control group")) expect(translated).toContain("control group");
      }
    }
  });


  it("translates readxl text warnings when the captured cell content is empty", () => {
    const message = "Coercing text to numeric in A1: ''";
    for (const locale of locales) {
      const translated = translateWarning(message, locale);
      expect(translated).not.toBe(message);
      expect(translated).toContain("''");
    }
  });


  it("leaves GLMER messages and optimizer failure text outside warning translation", () => {
    const messages = [
      "glmer: the minimisation of the deviance did not converge",
    ];
    for (const message of messages) {
      for (const locale of locales) expect(translateWarning(message, locale)).toBe(message);
    }
    // (1.48.0: the singular-fit text is a message by default, which format() does not translate; with
    // control check.conv.singular = "warning" it is a warning, and so catalogued)
    for (const locale of locales) if (locale.tag !== "en") expect(translateWarning("boundary (singular) fit: see help('isSingular')", locale)).not.toBe("boundary (singular) fit: see help('isSingular')");
  });


  it("translates WA6 runtime warnings with exact dynamic-value preservation", () => {
    const cases = [
      "x1: Model failed to converge with max|grad| = 0.012549 (tol = 1e-06)",
      "levels has the key 'zz', which is not a column of the data (nor a variable of the formula): it is not used",
      "Chi-squared approximation may be incorrect",
      "'x' has been rounded to integer: Mean relative difference: 0.0625",
      "'x' has been rounded to integer: Mean absolute difference: 0.125",
    ];
    for (const message of cases) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        for (const value of ["x1", "0.012549", "1e-06", "zz", "0.0625", "0.125"]) {
          if (message.includes(value)) expect(translated).toContain(value);
        }
      }
    }
    const fisher = translateWarning("'x' has been rounded to integer: Mean relative difference: 0.0625", locales[0]);
    expect(fisher).not.toContain("Mean relative difference");
    expect(fisher).toContain("0.0625");
  });


  it("translates bootstrap failure counts and LAPACK singular-matrix details", () => {
    const cases = [
      "some bootstrap runs failed (2/10)",
      "LAPACK routine 'dgetrf': matrix is exactly singular, U[i,i]=0, i=3",
    ];
    for (const message of cases) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        for (const value of ["2", "10", "dgetrf", "0", "3"]) {
          if (message.includes(value)) expect(translated).toContain(value);
        }
      }
    }
  });


  it("translates counted warning wrappers and their nested warning text", () => {
    const messages = [
      "1 warning(s): Some predictor variables are on very different scales: consider rescaling. \nYou may also use (g)lmerControl(autoscale = TRUE) to improve numerical stability.",
      "1 warning(s): variance-covariance matrix computed from finite-difference Hessian is\nnot positive definite or contains NA values: falling back to var-cov estimated from RX",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        expect(translated).toContain("1");
        expect(translated).not.toContain("Some predictor variables");
        expect(translated).not.toContain("variance-covariance matrix computed");
        if (message.includes("(g)lmerControl")) expect(translated).toContain("(g)lmerControl");
      }
    }
  });


  it("translates matrix recycling and dimension warnings without changing integer values", () => {
    const messages = [
      "data length [14] is not a sub-multiple or multiple of the number of rows [4]",
      "data length [15] is not a sub-multiple or multiple of the number of columns [4]",
      "data length differs from size of matrix: [11 != 1 x 1]",
      "number of rows of result is not a multiple of vector length (arg 2)",
      "number of columns of result is not a multiple of vector length (arg 1)",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        for (const value of ["14", "15", "11", "4", "1", "2"]) {
          if (message.includes(value)) expect(translated).toContain(value);
        }
      }
    }
  });


  it("translates variable-prefixed warnings and preserves the prefix", () => {
    const messages = [
      "variable 'B' is absent, its contrast will be ignored",
      "g: Not all thresholds are increasing: fit is invalid",
      "x1: Model failed to converge: degenerate Hessian with negative eigenvalues",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        if (message.startsWith("variable")) expect(translated).toContain("'B'");
        if (message.startsWith("g:")) expect(translated).toMatch(/^g:/);
        if (message.startsWith("x1:")) expect(translated).toMatch(/^x1:/);
        expect(translated).not.toContain("Not all thresholds are increasing");
        expect(translated).not.toContain("degenerate Hessian with negative eigenvalues");
      }
    }
  });


  it("only translates variable-prefixed warnings when the suffix is catalogued", () => {
    const unknown = "x1: this suffix is not in the warning catalog";
    for (const locale of locales) expect(translateWarning(unknown, locale)).toBe(unknown);
    expect(translateWarning("glm.fit: algorithm did not converge", localeJa())).toBe("glm.fit: アルゴリズムが収束しませんでした");
  });

  it("translates HC covariance warnings and preserves observation lists", () => {
    const messages = [
      "HC0 covariances become (close to) singular if hat values are (close to) 1 as for observation(s) 1, 2",
      "HC5 covariances are numerically unstable for hat values close to 1 (and undefined if exactly 1) as for observation(s) 3, 4, 5",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        for (const value of ["HC0", "HC5", "1", "1, 2", "3, 4, 5"]) {
          if (message.includes(value)) expect(translated).toContain(value);
        }
      }
    }
  });


  it("translates LMM near-zero eigenvalue warnings and preserves eigenvalue text", () => {
    const messages = [
      "Model may not have converged with 2 eigenvalues close to zero: 0.0e+00 -7.4e-14",
      "Model may not have converged with 1 eigenvalue close to zero: -8.9e-16",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        for (const value of ["2", "1", "0.0e+00", "-7.4e-14", "-8.9e-16"]) {
          if (message.includes(value)) expect(translated).toContain(value);
        }
      }
    }
  });


  it("translates RQ, robust-regression, and meta count warnings", () => {
    const messages = [
      "2 non-positive fis",
      "deterministic S search examined 10000 of 30876 elemental subsets; a high-breakdown start is not certified",
      "3 observation(s) dropped due to missing values",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        for (const value of ["2", "10000", "30876", "3"]) {
          if (message.includes(value)) expect(translated).toContain(value);
        }
      }
    }
  });


  it("translates fixed linalg, multivariate, meta, and ETS warnings", () => {
    const messages = [
      "the matrix is either rank-deficient or not positive definite",
      "jittering in bclust",
      "Comparison with missing TE / seTE or zero seTE not considered in network meta-analysis.",
      "NAs introduced by coercion",
      "Seasonal models are not supported for data with frequency greater than 24, fitting a non-seasonal model. Try `stlf()` for seasonal forecasts.",
      "Not enough data to use damping.",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        if (message.includes("24")) expect(translated).toContain("24");
        if (message.includes("TE / seTE")) {
          expect(translated).toContain("TE");
          expect(translated).toContain("seTE");
        }
      }
    }
  });


  it("translates time-series, GLM, and rank-test warnings", () => {
    const messages = [
      "p-value greater than printed p-value",
      "p-value smaller than printed p-value",
      "essentially perfect fit: test may be unreliable",
      "failed to compute confidence interval in confint.free1way",
      "observations with zero weight not used for calculating dispersion",
      "using 1-norm approximation for approximate 2-norm",
      "p-value will be approximate in the presence of ties",
      "ties should not be present for the one-sample Kolmogorov-Smirnov test",
      "Ties are present. Quantiles were corrected for ties.",
      "Ties are present, p-values are not corrected.",
      "Ties are present. Chi-sq was corrected for ties.",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) expect(translateWarning(message, locale)).not.toBe(message);
    }
  });


  it("translates mcreg resampling, TOST, log-linear, and tie warnings", () => {
    const messages = [
      "Resampling Deming regression: all x coordinates in subsample identical - regression coefficients undetermined!",
      "Resampling PBequi regression: x or y coordinates of all data points in subsample identical - regression coefficients undetermined!",
      "the analytical interval of the intercept is not defined for these data (too few distinct points or slopes): its limits are -Inf and Inf",
      "the analytical interval of the slope is not defined for these data (too few distinct points or slopes): its limits are -Inf and Inf",
      "the standard error and interval of the standardised difference are NaN: the correlation of the pairs is undefined where x or y is constant",
      "algorithm did not converge",
      "Ties are present. z-quantiles were corrected for ties.",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        if (message.includes("Deming")) expect(translated).toContain("Deming");
        if (message.includes("PBequi")) expect(translated).toContain("PBequi");
        if (message.includes("-Inf")) expect(translated).toContain("-Inf");
        if (message.includes("Inf and Inf")) expect(translated).toContain("Inf");
      }
    }
  });


  it("translates LDA, zero-extent matrix, AOV-EZ, and Holt warnings", () => {
    const messages = [
      "group none is empty",
      "group z is empty",
      "non-empty data for zero-extent matrix",
      "The error SSP matrix of W is 0 (or at the rounding level of the data): no sphericity corrections (the p-values are uncorrected)",
      "The error SSP matrix of W:V is 0 (or at the rounding level of the data): no sphericity corrections (the p-values are uncorrected)",
      "The error SSP matrix of cond is 0 (or at the rounding level of the data): no sphericity corrections (the p-values are uncorrected)",
      "Damped Holt's method requires optimal initialization.",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        if (message.includes("W:V")) expect(translated).toContain("W:V");
        if (message.includes("cond")) expect(translated).toContain("cond");
        if (message.includes("group none")) expect(translated).toContain("none");
        if (message.includes("group z")) expect(translated).toContain("z");
      }
    }
  });


  it("translates kappa norm fallback and AOV-EZ aggregation warnings", () => {
    const messages = [
      'norm="E" not available here; using norm="1"',
      "More than one observation per design cell, aggregating data using `fun_aggregate = mean`.\nTo turn off this warning, pass `fun_aggregate = mean` explicitly.",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        if (message.includes('norm="E"')) expect(translated).toContain('norm="E"');
        if (message.includes("fun_aggregate")) expect(translated).toContain("fun_aggregate = mean");
      }
    }
  });


  it("translates nlminb and structural time-series optimizer warnings", () => {
    const messages = [
      "NA/NaN function evaluation",
      "possible convergence problem: 'optim' gave code = 52 and message ‘ERROR: ABNORMAL_TERMINATION_IN_LNSRCH’",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        if (message.includes("52")) expect(translated).toContain("52");
        if (message.includes("ABNORMAL_TERMINATION_IN_LNSRCH")) expect(translated).toContain("ABNORMAL_TERMINATION_IN_LNSRCH");
      }
    }
  });


  it("translates omega diagnostic warnings", () => {
    const messages = [
      "An ultra-Heywood case was detected.  Examine the results carefully",
      "Omega_h and Omega_asymptotic are not meaningful with one factor",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) expect(translateWarning(message, locale)).not.toBe(message);
    }
  });


  it("translates NLS, meta-analysis, and multivariate warnings", () => {
    const messages = [
      "Zero values in seTE replaced by NAs.",
      "number of iterations exceeded; nonlinear fit did not converge",
      "step factor reduced below minFactor",
      "both 'x' and 'covmat' were supplied: 'x' will be ignored",
      "design appears to be rank-deficient, so dropping some coefs",
      "'V' appears to be not positive definite.",
      "Exponential has a fixed scale, user specified value ignored",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) expect(translateWarning(message, locale)).not.toBe(message);
    }
  });


  it("translates multivariate, polyserial, XPT, RLM, and meta warnings", () => {
    const messages = [
      "both 'corr' and 'sigma' specified: ignoring 'sigma'",
      "y has fewer than 2 levels",
      "the blanks at the end of the file could be padding or rows of blank strings; they were read as padding",
      "'c' must be at least 1.548 and has been ignored",
      "Argument 'model' not relevant for this outcome measure.",
      "The use of this 'measure' is experimental - treat results with caution.",
      "There are outcomes with non-positive sampling variances.",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        if (message.includes("1.548")) expect(translated).toContain("1.548");
        if (message.includes("corr")) expect(translated).toContain("corr");
        if (message.includes("sigma")) expect(translated).toContain("sigma");
      }
    }
  });


  it("translates medpolish nonconvergence warnings", () => {
    const messages = [
      "medpolish() did not converge in 1 iteration",
      "medpolish() did not converge in 10 iterations",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) expect(translateWarning(message, locale)).not.toBe(message);
    }
  });


  it("translates meta regression and Cronbach warnings", () => {
    const messages = [
      "Redundant predictors dropped from the model.",
      "Must either include an intercept and/or moderators in the model.\nCoerced an intercept into the model.",
      "Some items were negatively correlated with the first principal component and probably \nshould be reversed.  \nTo do this, run the function again with the 'check.keys=TRUE' option",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        if (message.includes("check.keys=TRUE")) expect(translated).toContain("check.keys=TRUE");
      }
    }
  });


  it("translates the logTOST equivalence-interval note", () => {
    const message = "Equivalence interval does not include 1.";
    expect(translateWarning(message)).toBe(message);
    for (const locale of locales) expect(translateWarning(message, locale)).not.toBe(message);
  });


  it("translates ARIMA and smoothing preprocessing warnings", () => {
    const messages = [
      "NAs present: setting 'delta' to -1",
      "Seasonality is not supported for data with frequency less than 1, ignoring it.",
      "1 observation with NA, NaN or Inf deleted",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) expect(translateWarning(message, locale)).not.toBe(message);
    }
  });


  it("translates cmdscale eigenvalue and discomb component warnings", () => {
    const messages = [
      "only 0 of the first 2 eigenvalues are > 0",
      "only 2 of the first 3 eigenvalues are > 0",
      "The following components are not uniquely identifiable: 'A', 'P'",
      "The following components are not uniquely identifiable: 'C', 'D'",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        for (const value of ["0", "2", "3", "'A'", "'P'", "'C'", "'D'"]) {
          if (message.includes(value)) expect(translated).toContain(value);
        }
      }
    }
  });


  it("translates integrate non-finite replacement and convergence warnings", () => {
    const messages = [
      "NA/NaN replaced by maximum positive value",
      "Inf replaced by maximum positive value",
      "-Inf replaced by maximally negative value",
      "_NOT_ converged in 1 iteration",
      "_NOT_ converged in 3 iterations",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        if (message.includes("NA/NaN")) expect(translated).toContain("NA/NaN");
        if (message.includes("Inf")) expect(translated).toContain("Inf");
        if (message.includes("_NOT_")) expect(translated).toContain("_NOT_");
        if (message.includes("3")) expect(translated).toContain("3");
      }
    }
  });


  it("translates parameterized warning labels and preserves their names", () => {
    const cases: readonly [string, readonly string[]][] = [
      ["both 'corr' and 'sigma' specified: ignoring 'sigma'", ["corr", "sigma"]],
      ["y has fewer than 3 levels", ["y", "3"]],
      ["both 'x' and 'covmat' were supplied: 'x' will be ignored", ["x", "covmat"]],
      ["'c' must be at least 1.548 and has been ignored", ["c", "1.548"]],
      ["Argument 'model' not relevant for this outcome measure.", ["model"]],
      ["The use of this 'measure' is experimental - treat results with caution.", ["measure"]],
      ["'V' appears to be not positive definite.", ["V"]],
      ["possible convergence problem: 'optim' gave code = 52 and message ‘ERROR: ABNORMAL_TERMINATION_IN_LNSRCH’", ["optim", "52", "ABNORMAL_TERMINATION_IN_LNSRCH"]],
      ["_NOT_ converged in 1 iteration", ["1"]],
      ["medpolish() did not converge in 1 iteration", ["1"]],
      ["Seasonality is not supported for data with frequency less than 1, ignoring it.", ["1"]],
      ["spline: first and last y values differ - using y[1] for both", ["1"]],
      ["splinefun: first and last y values differ - using y[1L] for both", ["1L"]],
    ];
    for (const [message, preservedValues] of cases) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        for (const value of preservedValues) expect(translated).toContain(value);
      }
    }
  });

  it("translates lm and diagnostic warnings while retaining opaque single-letter tokens", () => {
    const messages = [
      "probable complete loss of accuracy in modulus",
      "no non-missing arguments to max; returning -Inf",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) expect(translateWarning(message, locale)).not.toBe(message);
    }
    for (const token of ["a", "b", "c"]) {
      expect(translateWarning(token)).toBe(token);
      for (const locale of locales) expect(translateWarning(token, locale)).toBe(token);
    }
  });


  it("translates cov2cor, equivalence, SMD, and Kendall warnings", () => {
    const messages = [
      "diag(V) had non-positive or NA entries; the non-finite result may be dubious",
      "the true difference is on the null side: no sample size reaches the power",
      "One or more SMD values are unusually large (i.e., abs(yi) > 5).\nMaybe SEs were used in place of SDs to compute them?",
      "Coefficient may be incorrect due to ties",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        if (message.includes("abs(yi)")) expect(translated).toContain("abs(yi)");
        if (message.includes("> 5")) expect(translated).toContain("5");
      }
    }
  });


  it("translates ANOVA perfect-fit and plural supsmu deletion warnings", () => {
    const messages = [
      "ANOVA F-tests on an essentially perfect fit are unreliable",
      "2 observations with NAs, NaNs and/or Infs deleted",
    ];
    for (const message of messages) {
      expect(translateWarning(message)).toBe(message);
      for (const locale of locales) {
        const translated = translateWarning(message, locale);
        expect(translated).not.toBe(message);
        if (message.includes("2")) expect(translated).toContain("2");
      }
    }
  });

});
