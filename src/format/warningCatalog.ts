// Exact-match warning catalogue. IDs are stable; source warnings remain English in results and handlers.
import { enWarnings } from "./warnings/en.js";
import { jaWarnings } from "./warnings/ja.js";
import { zhWarnings } from "./warnings/zh.js";
import { koWarnings } from "./warnings/ko.js";
import { esWarnings } from "./warnings/es.js";
import { deWarnings } from "./warnings/de.js";
import { frWarnings } from "./warnings/fr.js";
import { ptWarnings } from "./warnings/pt.js";
import type { FormatLocale } from "./locale.js";

export const warningTemplates = {
  "timeseries.arima.fixed-parameters": "some AR parameters were fixed: setting transform.pars = FALSE",
  "optim.glm-fit.non-convergence": "glm.fit: algorithm did not converge",
  "optim.glm-fit.probabilities-boundary": "glm.fit: fitted probabilities numerically 0 or 1 occurred",
  "optim.glm-fit.rates-zero": "glm.fit: fitted rates numerically 0 occurred",
  "models.fisher-scoring.non-convergence": "the Fisher scoring did not converge",
  "models.newton-raphson.non-convergence": "the Newton-Raphson iterations did not converge: a coefficient may be infinite",
  "multivariate.lda.collinear": "variables are collinear",
  "multivariate.kmeans.empty-cluster": "empty cluster: try a better set of initial centers",
  "numerics.non-finite-as-na": "treating non-finite values as NA",
  "meta.nan-produced": "NaNs produced",
  "statistics.zero-standard-deviation": "the standard deviation is zero",
  "timeseries.dm.negative-variance": "Variance is negative, proceeding with horizon `h = 1`. Try `varestimator = \"bartlett\"`.",
  "timeseries.auto-arima.guerrero-positive": "Guerrero's method for selecting a Box-Cox parameter (`lambda`) is given for strictly positive data.",
  "timeseries.auto-arima.multiple-seasonal-differences": "More than one seasonal difference is not recommended. Consider using only one seasonal difference.",
  "timeseries.auto-arima.excessive-differences": "Three or more differences are not recommended. Consider reducing the total number of differences.",
  "timeseries.auto-arima.alpha-below-minimum": "Specified `alpha` value is less than the minimum, setting `alpha = 0.01`.",
  "timeseries.auto-arima.alpha-above-maximum": "Specified `alpha` value is larger than the maximum, setting `alpha = 0.1`.",
  "causal.match.unequal-treated-control": "replace==FALSE, but there are more (weighted) treated obs than control obs.  Some treated obs will not be matched.  You may want to estimate ATC instead.",
  "causal.match.unequal-control-treated": "replace==FALSE, but there are more (weighted) control obs than treated obs.  Some control obs will not be matched.  You may want to estimate ATT instead.",
  "causal.match.no-valid-matches": "'Match' object contains no valid matches (probably because of the caliper or the exact option).",
  "causal.mediate.robust-se-ignored": "'robustSE' is ignored for nonparametric bootstrap",
  "io.delim.iso2022jp": "the text was read as ISO-2022-JP (its escape sequences)",
  "io.delim.incomplete-final-line": "incomplete final line found",
  "io.delim.eof-in-quoted-string": "EOF within quoted string",
  "io.delim.header-colnames-length": "header and 'col.names' are of different lengths",
  "io.delim.windows1252-fallback": "the text is not UTF-8, Shift_JIS or EUC-JP (too many bytes invalid in each); it was read as windows-1252",
  "io.delim.incomplete-header-line": "incomplete final line found by readTableHeader",
  "io.readxl.date-before-1900": "NA inserted for an unsupported date prior to 1900",
  "io.readxl.impossible-1900-leap-day": "NA inserted for impossible 1900-02-29 datetime",
  "io.readxl.date-out-of-range": "NA inserted for a date beyond the range of date-times",
  "io.haven.windows1252-fallback": "the strings are not UTF-8, Shift_JIS or EUC-JP (too many bytes invalid in each); they were read as windows-1252",
  "multivariate.ckmeans.min-exceeds-unique": "Min number of clusters is greater than the unique number of elements in\nthe input vector, both k.min and k.max are set to the number of\nunique number of input values.\n",
  "multivariate.ckmeans.max-exceeds-unique": "Max number of clusters is greater than the unique number of\nelements in the input vector, and k.max is set to the number of\nunique number of input values.\n",
  "multivariate.ckmeans.min-at-bound": "Min number of clusters used. Consider decreasing k!\n",
  "multivariate.ckmeans.max-at-bound": "Max number of clusters used. Consider increasing k!\n",
  "multivariate.class-intervals.missing-values": "var has missing values, omitted in finding classes",
  "multivariate.class-intervals.n-exceeds-distinct": "n greater than number of different finite values\\nn reset to number of different finite values",
  "multivariate.class-intervals.n-equals-distinct": "n same as number of different finite values\\neach different finite value is a separate class",
  "multivariate.class-intervals.range-exceeds-breaks": "variable range greater than fixedBreaks",
  "multivariate.class-intervals.large-n-sampling": "N is large, and some styles will run very slowly; sampling imposed",
  "smoothing.loess.span-and-enp-target": "both 'span' and 'enp.target' specified: 'span' will be used",
  "smoothing.spline.cv-nonunique-x": "cross-validation with non-unique 'x' values seems doubtful",
  "optim.nlm.gradient-ignored": "gradient supplied is of the wrong length or mode, so ignored",
  "optim.optim.bounds-method": "bounds can only be used with method L-BFGS-B (or Brent)",
  "optim.optim.nelder-mead-1d": "one-dimensional optimization by Nelder-Mead is unreliable:\nuse \"Brent\" or optimize() directly",
  "optim.optim.lbfgsb-control-ignored": "method L-BFGS-B uses 'factr' (and 'pgtol') instead of 'reltol' and 'abstol'",
  "optim.optim.integer-range-na": "NAs introduced by coercion to integer range",
  "causal.match.unequal-control-dropped": "replace==FALSE, but there are more (weighted) control obs than treated obs.  Some obs will be dropped.  You may want to estimate ATC instead",
  "meta.metabin.q-cochrane-ignored": "Argument 'Q.Cochrane' only considered for Mantel-Haenszel method in combination with DerSimonian-Laird estimator.",
  "meta.metabin.peto-no-continuity-correction": "Note, no continuity correction considered for method = \"Peto\".",
  "meta.metacont.nonpositive-sd-e-c": "Note, studies with non-positive values for sd.e or sd.c get no weight in meta-analysis.",
  "meta.metamean.nonpositive-sd": "Studies with non-positive standard deviation get no weight in meta-analysis.",
  "meta.rma-glmm.na-studies-omitted": "Studies with NAs omitted from model fitting.",
  "meta.rma-glmm.umrs-nagq": "Not possible to fit RE/ME model='UM.RS' with nAGQ > 1 with glmer(). nAGQ automatically set to 1.",
  "meta.rma-glmm.saturated-model-failed": "Cannot fit saturated model (set 'verbose=TRUE' to obtain further details).",
  "meta.rma-mh.some-yi-vi-na": "Some yi/vi values are NA.",
  "meta.rma-mv.r-not-in-random": "Argument 'R' specified, but list name(s) not in 'random'.",
  "meta.rma-mv.nonpositive-sampling-variance": "There are outcomes with non-positive sampling variances.",
  "meta.rma-mv.inner-factor-single-level": "Inner factor has only a single level, so fixed value of rho to 0.",
  "meta.rma-mv.combinations-never-occurred": "Some combinations of the levels of the inner factor never occurred. Corresponding {parameter} value(s) fixed to 0.",
  "meta.rma-mv.fixed-correlation-shrunk": "No correlation matrix has the fixed value(s) of {parameter}. They were multiplied by {value}.",
  "meta.rma-mv.spatial-likelihood-flat": "The likelihood is flat or still rising towards large values of the variance and range of the {type} structure. They have no definite estimates: those given are values at which the likelihood is close to its limit.",
  "meta.rma-robust.levels-ignored": "Arguments 'tau2.levels' and 'gamma2.levels' ignored when obtaining fitted values.",
  "optim.glm.irls-step-divergence": "step size truncated due to divergence",
  "optim.glm.irls-step-out-of-bounds": "step size truncated: out of bounds",
  "optim.glm.irls-step-increasing-deviance": "step size truncated due to increasing deviance",
  "optim.glm.irls-inner-loop-3": "inner loop 3; cannot correct step size",
  "optim.glm.separation-at-convergence": "glm.fit: the linear predictor was still changing at convergence: the data may be separated (no finite maximum likelihood estimates)",
  "optim.glm.boundary-stop": "glm.fit: algorithm stopped at boundary value",
  "optim.glm.null-deviance-nonconvergence": "fitting to calculate the null deviance did not converge -- increase 'maxit'?",
  "htest.ansari.exact-p-ties": "cannot compute exact p-value with ties",
  "htest.ansari.exact-ci-ties": "cannot compute exact confidence interval with ties",
  "htest.ansari.no-confidence-set": "cannot compute confidence set, returning NA",
  "htest.ansari.location-difference-no-set": "samples differ in location: cannot compute confidence set, returning NA",
  "htest.ansari.no-asymptotic-set-estimate": "cannot compute asymptotic confidence set or estimator",
  "htest.ansari.no-estimate": "cannot compute estimate, returning NA",
  "htest.roc.ci-perfect-auc": "ci.auc() of a ROC curve with AUC == 1 is always 1-1 and can be misleading.",
  "htest.roc.bootstrap-na-ignored": "NA value(s) produced during bootstrap were ignored.",
  "htest.roc.test-perfect-auc": "roc.test() of two ROC curves with AUC == 1 has always p.value = 1 and can be misleading.",
  "htest.roc.curves-seem-paired": "The ROC curves seem to be paired. Consider performing a paired roc.test.",
  "htest.roc.delong-different-direction": "DeLong's test should not be applied to ROC curves with a different direction.",
  "htest.roc.venkatraman-different-direction": "Venkatraman's test should not be applied to ROC curves with different directions.",
  "htest.free1way.mu-length": "incompatible length of argument 'mu' in free1way",
  "htest.free1way.penalized-flat-unbounded": "the penalised likelihood is flat or unbounded where two steps meet: the estimate depends on the optimiser (as R's)",
  "htest.free1way.separated-groups": "the estimate is not finite (the groups are separated)",
  "htest.free1way.exact-permutation-unavailable": "cannot compute exact permutation distribution in free1way",
  "htest.power.no-significance-level": "No significance level [0, 1] can be found to achieve the desired power",
  "htest.power.no-p1": "No p1 in [0, p2] can be found to achieve the desired power",
  "htest.power.no-p2": "No p2 in [p1, 1] can be found to achieve the desired power",
  "htest.roc.variance-perfect-auc": "var() of a ROC curve with AUC == 1 is always 0 and can be misleading.",
  "htest.roc.unpaired-curves": "ROC curves are unpaired.",
  "htest.roc.cov-perfect-auc": "cov() of two ROC curves with AUC == 1 is always 0 and can be misleading.",
  "models.glmnet.multinomial-measure": "Only deviance, class, mse, mae available as type.measure for Multinomial models; deviance used instead",
  "models.glmnet.gaussian-measure": "Only mse, deviance, mae available as type.measure for Gaussian models; mse used instead",
  "models.glmnet.poisson-measure": "Only deviance, mse, mae available as type.measure for Poisson models; deviance used instead",
  "models.glmnet.auc-fold-size": "Too few (< 10) observations per fold for type.measure='auc' in cv.lognet; changed to type.measure='deviance'. Alternatively, use smaller value for nfolds",
  "models.mixed-confint.profile-na": "NAs detected in profiling",
  "models.mixed-confint.dispersion-profile-unavailable": "the profile interval of the dispersion (.sigma) is not computed",
  "models.aov.unbalanced-se": "Design is unbalanced - use se.contrast() for se's",
  "models.aov.means-se-unimplemented": "SEs for type 'means' are not implemented",
  "models.clm.intercept-assumed": "an intercept is needed and assumed in 'formula'",
  "models.clm.class-se-interval-disabled": "se.fit and interval set to FALSE for type = 'class'",
  "models.clm.rank-deficient-prediction": "predictions from column rank-deficient fit may be misleading",
  "models.coxph.cluster-ignored-robust-false": "cluster specified with robust=FALSE, cluster ignored",
  "models.coxph.no-events": "No events were observed, so no coefficients could be estimated.",
  "models.survival.iteration-nonconvergence": "Ran out of iterations and did not converge",
  "models.coxph.infinite-coefficients": "one or more coefficients may be infinite",
  "models.meta-analysis.variance-ni-small": "Cannot estimate the sampling variance when ni <= 3.",
  "models.meta-analysis.infinite-yi-vi-recoded": "Some 'yi' and/or 'vi' values equal to +-Inf. Recoded to NAs.",
  "models.splines.all-knots-left-boundary": "all interior knots match left boundary knot",
  "models.splines.shoved-boundary-knots": "shoving 'interior' knots matching boundary knots to inside",
  "models.splines.outside-boundary-knots": "some 'x' values beyond boundary knots may cause ill-conditioned bases",
  "models.survreg.invalid-status-na": "Invalid status value, converted to NA",
  "models.survreg.invalid-interval-na": "Invalid interval: start > stop, NA created",
  "models.bradley-terry.saturated-abilities": "Player ability saturated - equivalent to fitting separate abilities.",
  "models.bradley-terry.predictors-no-random-effects": "Ability modelled by predictors but no random effects",
  "models.glm-family.noninteger-binomial-counts": "non-integer counts in a binomial glm!",
  "models.glm-family.noninteger-binomial-successes": "non-integer #successes in a binomial glm!",
  "models.lmer-anova.generic-names": "failed to find model names, assigning generic names",
  "models.lmer-anova.mixed-reml": "some models fit with REML = TRUE, some not",
  "models.multinom.separation-no-maximum": "fitted probabilities numerically 0 or 1 occurred: the maximum of the likelihood does not exist (separated data)",
  "models.multinom.newton-nonconvergence": "the Newton iterations did not converge: the maximum of the likelihood may not exist (separated data)",
  "descriptive.density.weights-not-normalized": "sum(weights) != 1  -- will not get true density",
  "descriptive.density.bandwidth-ignores-weights": "Selecting bandwidth *not* using 'weights'",
  "descriptive.density.collapse-duplicate-grid": "collapsing to unique 'x' values",
  "descriptive.qcc.binomial-rounded-arl": "Some computed values for the type II error have been rounded due to the discreteness of the binomial distribution. Thus, some ARL values might be meaningless.",
  "descriptive.qcc.poisson-rounded-arl": "Some computed values for the type II error have been rounded due to the discreteness of the Poisson distribution. Thus, some ARL values might be meaningless.",
  "descriptive.qcc.target-outside-specification": "target value is not within specification limits...",
  "descriptive.qcc.default-chart-type": "chart 'type' not specified, assuming \"xbar\"",
  "causal.weightit.perfect-separation": "Propensity scores numerically equal to 0 or 1 were estimated, indicating perfect separation. These may yield problems with inference. See `?method_glm` (`?WeightIt::method_glm()`) for details.",
  "io.delim.lossy-numeric-conversion": "accuracy loss in conversion from \"{value}\" to numeric",
  "models.gee.nonconvergence-iterations": "geeglm did not converge in {iterations} iterations",
  "models.nls.profile-limits-unavailable": "profile confidence limits are unavailable for parameter '{parameter}'",
  "models.nls.profile-limit-not-found": "profile confidence limit could not be found for '{parameter}'",
  "models.rlm.nonconvergence-steps": "'rlm' failed to converge in {iterations} steps",
  "models.aov.hf-epsilon-clamped": "HF eps > 1 treated as 1",
  "models.aov-strata.singular-error-model": "Error() model is singular",
  "models.car-anova.intercept-type3": "the model contains only an intercept: Type III test substituted",
  "models.clmm.variance-bound-zero": "a variance parameter is at its bound 0; it is left out of the covariance",
  "models.coxme.integrated-likelihood-nonconvergence": "the maximisation of the integrated likelihood did not converge",
  "models.formula.response-dropped": "the response appeared on the right-hand side and was dropped",
  "models.glm-anova.theta-not-reestimated": "tests made without re-estimating 'theta'",
  "models.lmer-test.rank-deficient-contrast": "Contrast is rank deficient and test may be affected",
  "models.mixed-simulate.parameters-unspecified": "some parameters not specified in setParams()",
  "models.mle.start-outside-constraints": "start values do not satisfy constraints",
  "models.rq.nonconvergence-limit": "quantile regression did not converge within the iteration limit",
  "models.step.perfect-fit-selection": "attempting model selection on an essentially perfect fit is nonsense",
  "models.nls.exact-fit-ci-unavailable": "confidence intervals are unavailable for an exact fit",
  "models.rlm.majority-exact-fit": "more than half of the observations lie exactly on the fitted line; scale and inference are undefined",
  "htest.agreement.constant-item": "Item =  had no variance and was deleted but still is counted in the score",
  "htest.bland-altman.nonpositive-sd": "the standard deviation of the differences is not positive at some of the means: the limits cross there",
  "htest.bland-altman.negative-between-variance": "the between-subject variance of the differences is negative: set to 0",
  "htest.chisq.zero-marginal-simulation": "cannot compute simulated p-value with zero marginals",
  "htest.roc.coords-perfect-auc": "ci.coords() of a ROC curve with AUC == 1 is always a null interval and can be misleading.",
  "htest.icc.perfect-fit": "essentially perfect fit for ‘1’: summary may be unreliable",
  "htest.mcreg.passing-bablok-too-few-points": "the Passing-Bablok interval is not defined for so few points: its limits are -Inf and Inf",
  "htest.normality.pvalue-floor": "p-value is smaller than 7.37e-10, cannot be computed more accurately",
  "io.delim.ambiguous-utf8-shift-jis": "the text was read as UTF-8, but it has no Japanese as UTF-8 and is also valid Shift_JIS: give encoding: \"CP932\" if it looks garbled",
  "io.haven.ambiguous-utf8-shift-jis": "the strings were read as UTF-8, but they have no Japanese as UTF-8 and are also valid Shift_JIS: give encoding: \"CP932\" if they look garbled",
  "htest.polycor.fewer-than-two-rows": "the table has fewer than 2 rows",
  "htest.polycor.fewer-than-two-columns": "the table has fewer than 2 columns",
  "htest.roc.response-more-than-two-levels": "'response' has more than two levels. Consider setting 'levels' explicitly or using 'multiclass.roc' instead",
  "htest.ttost.unequal-pairs": "Unequal number of pairs; using smallest n",
  "htest.tost.equivalence-interval-excludes-zero": "Equivalence interval does not include zero.",
  "htest.tost.met-higher-error-rate": "MET test may have higher error rates than a nil two-tailed test. Consider wider equivalence bounds.",
  "htest.wilcox.zero-or-tied-ci-unavailable": "cannot compute confidence interval when all observations are zero or tied",
  "htest.wilcox.conf-level-unachievable": "requested conf.level not achievable",
  "htest.williams.two-sided-for-lookup": "As alternative is 'two.sided', method was set to 'boot'.",
  "htest.williams.two-sided-for-bootstrap": "As method is 'boot', alternative was set to 'two.sided'.",
  "io.readxl.coerce-boolean-to-numeric": "Coercing boolean to numeric in {cell}",
  "io.readxl.expect-numeric-date": "Expecting numeric in {cell}: got a date",
  "io.readxl.expect-numeric-other": "Expecting numeric in {cell}: got {value}",
  "io.readxl.coerce-text-to-numeric": "Coercing text to numeric in {cell}: '{text}'",
  "io.readxl.coerce-numeric-to-date": "Coercing numeric to date in {cell}",
  "io.readxl.expect-date-other": "Expecting date in {cell}: got {value}",
  "io.readxl.expect-logical-other": "Expecting logical in {cell}: got {value}",
  "meta.vcalc.nonpositive-definite-cluster": "The var-cov matrix appears to be not positive definite in cluster {cluster}.",
  "meta.vcalc.rvars-ignored-arguments": "Arguments '{arguments}' ignored for when 'rvars' is specified.",
  "meta.vcalc.missing-rvals-cluster": "There are missing values in 'rvals' for cluster {cluster}.",
  "io.delim.utf16-bom-encoding": "the text was read as {encoding} (its byte-order mark)",
  "io.delim.shift-jis-read-auto": "the text was read as Shift_JIS (it is not valid UTF-8); if the text is not Japanese (Chinese or Korean, say), give its encoding (\"GB18030\", \"Big5\", \"EUC-KR\")",
  "io.delim.euc-jp-read-auto": "the text was read as EUC-JP (it is not valid UTF-8, and EUC-JP fits it better than Shift_JIS); if the text is not Japanese (Chinese or Korean, say), give its encoding (\"GB18030\", \"Big5\", \"EUC-KR\")",
  "meta.rma-mv.r-matrix-extra-levels": "There are rows/columns in the 'R' matrix for '{term}' for which there are no data.",
  "meta.rma-mv.single-level-random-factor": "Single-level factor(s) found in 'random' argument. Corresponding 'sigma2' value(s) fixed to 0.",
  "meta.rma-mv.one-row-na-omitted": "1 row with NAs omitted from model fitting.",
  "meta.rma-mv.rows-na-omitted": "{count} rows with NAs omitted from model fitting.",
  "meta.rma-mh.one-study-na-omitted": "1 study with NAs omitted from model fitting.",
  "meta.rma-mh.studies-na-omitted": "{count} studies with NAs omitted from model fitting.",
  "models.aov-ez.missing-ids": "Missing values for {count} ID(s), which were removed before analysis:\n{ids}",
  "models.aov-ez.hf-epsilon-undefined": "The Huynh-Feldt epsilon of {term} is undefined (d - p GG <= 0)",
  "models.aov-ez.hf-epsilon-undefined-corrected": "The Huynh-Feldt epsilon of {term} is undefined (d - p GG <= 0): corrected with GG",
  "models.aov-ez.error-ssp-singular": "The error SSP matrix of {term} is singular: no Mauchly test (the epsilons are still defined)",
  "models.aov-tables.non-factors-ignored": "non-factors ignored: {variables}",
  "models.clm.iteration-warning": "(-1) {message}",
  "models.clm.iteration-limit-warning": "(-1) {message}\nIn addition: iteration limit reached",
  "models.clm.profile-upper-limit": "the profile of {term} does not reach the upper limit",
  "models.clm.profile-lower-limit": "the profile of {term} does not reach the lower limit",
  "models.multinom.empty-group": "group ‘{group}’ is empty",
  "models.multinom.zero-weight-group": "group ‘{group}’ has only rows of weight 0: its coefficients are not identified",
  "models.multinom.rank-deficient-design": "design appears to be rank-deficient, so dropping some coefs: {coefficients}",
  "models.step.combined-fit-rows": "using the {complete}/{total} rows from a combined fit",
  "models.step.drop1-quasi-family": "F test assumes 'quasi{family}' family",
  "models.step.add1-quasi-family": "F test assumes quasi{family} family",
  "causal.weightit.stabilize-unsupported-method": "`stabilize` cannot be used with {method} and will be ignored.",
  "causal.weightit.constant-weights": "All weights are {weight}, possibly indicating an estimation failure.",
  "causal.weightit.too-many-trim-focal-units": "`at` must be less than {count}, the number of units for which treat is not {focal}. Weights will not be trimmed.",
  "multivariate.kmeans.quick-transfer-limit": "Quick-TRANSfer stage steps exceeded maximum (= {steps})",
  "multivariate.kmeans.nonconvergence-one": "did not converge in 1 iteration",
  "multivariate.kmeans.nonconvergence-many": "did not converge in {iterations} iterations",
  "multivariate.naive-bayes.type-mismatch": "Type mismatch between training and new data for variable '{variable}'. Did you use factors with numeric labels for training, and numeric values for new data?",
  "smoothing.runmed.k-made-odd": "'k' must be odd!  Changing 'k' to {k}",
  "smoothing.runmed.k-larger-than-n": "'k' is bigger than 'n'!  Changing 'k' to {k}",
  "io.stata.alias-variable-singular": "an alias variable ({names}): Stata 18's links to a variable in another frame, whose values are not in the file; read as missing",
  "io.stata.alias-variables-plural": "{count} alias variables ({names}): Stata 18's links to a variable in another frame, whose values are not in the file; read as missing",
  "io.stata.strl-format-release": "the strL references are written as in format 118 (2 + 6 bytes, as haven 2.5.5 writes format {release}), not as Stata's documentation of {release} says (3 + 5); read that way",
  "io.haven.shift-jis-undeclared": "the file does not declare its character encoding; its strings were read as Shift_JIS (they are not valid UTF-8)",
  "io.haven.shift-jis-declared": "its strings were read as Shift_JIS (they are not valid UTF-8)",
  "io.haven.euc-jp-undeclared": "the file does not declare its character encoding; its strings were read as EUC-JP (they are neither valid UTF-8 nor valid Shift_JIS)",
  "io.haven.euc-jp-declared": "its strings were read as EUC-JP (they are neither valid UTF-8 nor valid Shift_JIS)",
  "io.haven.invalid-sequence-singular": "the strings were read as {encoding}, the encoding they fit best; 1 sequence is not valid in it: read as \"�\"",
  "io.haven.invalid-sequences-plural": "the strings were read as {encoding}, the encoding they fit best; {count} sequences are not valid in it: read as \"�\"",
  "models.coxph.infinite-coefficient-list": "Loglik converged before variable  {variables} ; coefficient may be infinite. ",
  "models.coxph.infinite-coefficient-kind": "Loglik converged before variable  {variables} ; beta may be infinite. ",
  "models.glm.no-informative-observations": "no observations informative at iteration {iteration}",
  "models.glm.nonfinite-coefficients-iteration": "non-finite coefficients at iteration {iteration}",
  "models.glm-anova.model-nonconvergence": "model {model} has not converged: its deviance is not that of the maximum likelihood fit",
  "models.glm-anova.f-test-family-inappropriate": "using F test with a '{family}' family is inappropriate",
  "models.formula.term-no-columns": "problem with term {term} in model.matrix: no columns are assigned",
  "models.formula-expr.df-too-small": "'df' was too small; have used {df}",
  "models.glm-family.noninteger-poisson-response": "non-integer x = {value}",
  "htest.multiclass-roc.missing-decision-values": "You did not provide decision values for the following classes: {classes}.",
  "htest.multiclass-roc.unknown-response-classes": "The following classes were not found in 'response': {classes}.",
  "htest.roc-var.bootstrap-na-count": "{count} NA value(s) produced during bootstrap were ignored.",
  "htest.roc-var.ignored-arguments": "The following arguments were ignored: {arguments}",
  "htest.sample-size.optimal-near-nmax": "  Optimal sample size too close to nmax. \n  Try increasing nmax (current value = {nmax})\n",
  "htest.sample-size.too-few-designs": "only {count} designs with n at most {nmax}",
  "descriptive.pivot.extra-pieces-discarded": "Expected {count} pieces. Additional pieces discarded in {rows}.",
  "descriptive.pivot.missing-pieces-filled": "Expected {count} pieces. Missing pieces filled with `NA` in {rows}.",
  "timeseries.arima.optim-code": "possible convergence problem: optim gave code = {code}",
  "plot.emmeans.comparison-discrepancy": "Comparison discrepancy in group \"{group}\", {first} - {second}:\n    Target overlap = {target}, overlap on graph = {graph}",
  "smoothing.spline.invalid-df": "not using invalid df; must have 1 < df <= n := #{unique x} = {n}",
  "models.anova-sequential.removed-responses": "models with response {responses} removed because response differs from model 1",
  "models.competing-risks.omitted-cases": "{count} cases omitted due to missing values",
  "models.mixed-confint.nothing-selected": "Nothing selected by 'which=\"{which}\"'",
  "htest.fisher.rounded-counts": "'x' has been rounded to integer: {rounding}",
  "models.warning.counted": "{count} warning(s): {message}",
  "models.mixed.predictor-scale-warning": "Some predictor variables are on very different scales: consider rescaling. \nYou may also use (g)lmerControl(autoscale = TRUE) to improve numerical stability.",
  "htest.polycor.initial-correlation-bounded": "initial correlation inadmissible, {initial}, set to {bounded}",
  "htest.tost-extra.bootstrap-no-statistic": "{omitted} of the {total} replicates have no statistic (a resample with no spread at the observed difference): left out of the p-values",
  "io.delim.invalid-sequence-auto-one": "the text was read as {encoding}, the encoding it fits best; 1 sequence is not valid {encoding} ({lines}): read as \"�\"",
  "io.delim.invalid-sequence-auto-many": "the text was read as {encoding}, the encoding it fits best; {count} sequences are not valid {encoding} ({lines}): read as \"�\"",
  "io.delim.invalid-sequence-manual-one": "1 sequence is not valid {encoding} ({lines}): read as \"�\"",
  "io.delim.invalid-sequence-manual-many": "{count} sequences are not valid {encoding} ({lines}): read as \"�\"",
  "io.delim.fullwidth-column-digits": "column '{column}': full-width digits read as numbers",
  "io.delim.unclosed-quote-lines": "a quote is never closed ({lines}): it was read as a character",
  "io.delim.header-field-count": "the first lines have {fields} fields but there are {namesCount} names: the other columns were named {missing}",
  "io.delim.wide-record-one": "{lines} has more fields than the {columns} columns: the columns {added} were added",
  "io.delim.wide-record-many": "{lines} have more fields than the {columns} columns: the columns {added} were added",
  "io.delim.short-record-one": "{lines} has fewer than {columns} fields: the others were read as missing (as fill does)",
  "io.delim.short-record-many": "{lines} have fewer than {columns} fields: the others were read as missing (as fill does)",
  "io.delim.bad-column-value-one": "column {column}: 1 value is not {type} ({lines}): read as NA",
  "io.delim.bad-column-values-many": "column {column}: {count} values are not {type} ({lines}): read as NA",
  "io.delim.missing-row-names": "the row names of {lines} are missing: read as \"NA\"",
  "io.delim.repeated-row-names-no-more": "row names are repeated: made unique ({changes})",
  "io.delim.repeated-row-names-more": "row names are repeated: made unique ({changes}, and {more} more)",
  "io.delim.unicode-twin-column-names": "column names that look the same differ in their Unicode form (NFC and NFD): {names}; they are kept apart",
  "io.delim.unicode-twin-column-values": "column '{column}': values that look the same differ in their Unicode form (NFC and NFD): {values}; they are kept apart",
  "models.splines.interior-knots-right-boundary": "all interior knots match right boundary knot",
  "causal.mediate.rank-deficient-prediction": "prediction from rank-deficient fit; attr(*, \"non-estim\") has doubtful cases",
  "io.haven.declared-utf8-invalid": "the file declares UTF-8 but its strings are not valid UTF-8; the encoding was found from the strings (encoding: \"UTF-8\" reads them as declared)",
  "multivariate.class-intervals.coarse-grid": "Binning grid too coarse for current (small) bandwidth: consider increasing 'gridsize'",
  "models.emmeans.no-valid-sigma": "Bias adjustment skipped: No valid 'sigma' provided\n(And perhaps bias.adjust should NOT be used; see ? summary.emmGrid)",
  "models.emmeans.recycle-length": "longer object length is not a multiple of shorter object length",
  "models.lm.perfect-fit": "essentially perfect fit: summary may be unreliable",
  "models.lm.weighted-prediction-variance": "Assuming constant prediction variance even though model fit is weighted\n",
  "models.mixed-bootstrap.extreme-order-statistics": "extreme order statistics used as endpoints",
  "models.glm-nb.no-overdispersion": "no overdispersion: the likelihood increases to the Poisson limit, and the estimate of theta is infinite",
  "models.glm-nb.truncated-at-zero": "estimate truncated at zero",
  "models.glmer.vcov-fallback": "variance-covariance matrix computed from finite-difference Hessian is\nnot positive definite or contains NA values: falling back to var-cov estimated from RX",
  "models.glmer.separation-warning": "glmer: fitted means numerically 0 or 1 occurred: the data may be separated (no finite maximum likelihood estimates)",
  "models.glmnet.grouped-enforced": "Option grouped=FALSE enforced in cv.glmnet, since < 3 observations per fold",
  "models.glmnet.few-in-class": "one multinomial or binomial class has fewer than 8  observations; dangerous ground",
  "htest.effect-size.missing-values": "Missing values detected. NAs dropped.",
  "htest.effect-size.two-unique-values": "'y' is numeric but has only 2 unique values.\n  If this is a grouping variable, convert it to a factor.",
  "htest.trend.not-exact": "Sample size > 100 or data with ties \n p-value based on normal approximation. Specify nperm for permutation p-value",
  "htest.trend.ties": "Sample data with ties \n p-value based on normal approximation. Specify nperm for permutation p-value.",
  "descriptive.qcc.geometric-skew": "The Geometric distribution is quite skewed, it is better to set conf at the required confidence level (0 < conf < 1) instead of as a multiplier of sigma.",
  "htest.tost.smd-bound-warning": "Warning: setting bound type to SMD produces biased results!",
  "models.survival.infinite-restricted-mean": "the restricted mean is NaN: the largest time is infinite (give a finite 'rmean')",
  "causal.weightit.all-same-weights": "Weights are all the same and will not be trimmed.",
  "causal.weightit.all-same-group-weights": "Weights are all the same in each treatment group and will not be trimmed.",
  "causal.weightit.not-converged-glm": "(from `glm()`): glm.fit: algorithm did not converge.",
  "causal.weightit.not-converged-cbps": "The covariate balancing conditions could not be solved, so the covariates will not be exactly balanced.",
  "causal.weightit.not-converged-ipt": "The optimization failed to converge; consider using fewer covariates or a different link function.",
  "causal.weightit.not-converged-ebal": "The estimated weights do not balance the covariates, indicating the optimization arrived at a degenerate solution. Try decreasing the number of variables supplied to the optimization.",
  "causal.weightit.too-many-trim-units": "`at` must be less than {count}, the number of units. Weights will not be trimmed.",
  "models.glmnet.pmax-exceeded": "from glmnet C++ code (error code -{errorCode}); Number of nonzero coefficients along the path exceeds pmax={pmax} at {lambda}th lambda value; solutions for larger lambdas returned",
  "htest.williams.ratio-outside-range": "Ratio n0 / n{dose} is {ratio} and outside the range.\n\n                       Test results may not be accurate.",
  "models.mixed-predict.se-approximation": "se.fit computation uses an approximation to estimate the sampling distribution of the parameters",
  "models.rq.nonunique-solution": "Solution may be nonunique",
  "htest.mcreg.nonconvergence-iterations": "no konvergence after {iterations} iterations",
  "htest.polycor.one-row-zero-marginal": "1 row with zero marginal removed",
  "htest.polycor.rows-zero-marginals": "{count} rows with zero marginals removed",
  "htest.polycor.one-column-zero-marginal": "1 column with zero marginal removed",
  "htest.polycor.columns-zero-marginals": "{count} columns with zero marginals removed",
  "htest.polycor.inadmissible-positive-correlation": "inadmissible correlation set to 0.9999",
  "htest.polycor.inadmissible-negative-correlation": "inadmissible correlation set to -0.9999",
  "models.clm.singular-hessian": "(1) Hessian is numerically singular: parameters are not uniquely determined",
  "models.clm.singular-hessian-relative-not-met": "(1) Hessian is numerically singular: parameters are not uniquely determined \nIn addition: Absolute convergence criterion was met, but relative criterion was not met",
  "models.glm-nb.alternation-limit": "alternation limit reached",
  "models.clm.non-increasing-thresholds": "Not all thresholds are increasing: fit is invalid",
  "models.clm.scale-gradient-nonconvergence": "{term}: Model failed to converge with max|grad| = {value} (tol = {ratio})",
  "models.levels.unknown-key": "levels has the key '{parameter}', which is not a column of the data (nor a variable of the formula): it is not used",
  "htest.chisq.approximation-may-be-incorrect": "Chi-squared approximation may be incorrect",
  "htest.fisher.mean-relative-difference": "Mean relative difference: {value}",
  "htest.fisher.mean-absolute-difference": "Mean absolute difference: {value}",
  "models.mixed.bootstrap-runs-failed": "some bootstrap runs failed ({count}/{total})",
  "linalg.lu.exact-singular-matrix": "LAPACK routine '{method}': matrix is exactly singular, U[i,i]={value}, i={iteration}",
  "linalg.matrix.length-rows": "data length [{value}] is not a sub-multiple or multiple of the number of rows [{count}]",
  "linalg.matrix.length-columns": "data length [{value}] is not a sub-multiple or multiple of the number of columns [{count}]",
  "linalg.matrix.length-dimensions": "data length differs from size of matrix: [{value} != {count} x {total}]",
  "linalg.bind.rows-length-mismatch": "number of rows of result is not a multiple of vector length (arg {iteration})",
  "linalg.bind.columns-length-mismatch": "number of columns of result is not a multiple of vector length (arg {iteration})",
  "models.contrasts.variable-absent": "variable '{parameter}' is absent, its contrast will be ignored",
  "models.warning.prefixed": "{variable}: {message}",
  "models.clm.gradient-nonconvergence": "Model failed to converge with max|grad| = {value} (tol = {ratio})",
  "models.clm.degenerate-hessian": "Model failed to converge: degenerate Hessian with negative eigenvalues",
  "models.sandwich.hc-singular-hat-values": "{type} covariances become (close to) singular if hat values are (close to) {value} as for observation(s) {observations}",
  "models.sandwich.hc-unstable-hat-values": "{type} covariances are numerically unstable for hat values close to {value} (and undefined if exactly {value}) as for observation(s) {observations}",
  "models.lmer.zero-eigenvalues": "Model may not have converged with {count} eigenvalues close to zero: {message}",
  "models.lmer.zero-eigenvalue": "Model may not have converged with {count} eigenvalue close to zero: {message}",
  "models.rq.non-positive-fis": "{count} non-positive fis",
  "models.rlm.deterministic-search-incomplete": "deterministic S search examined {fields} of {total} elemental subsets; a high-breakdown start is not certified",
  "meta.observations-dropped-missing": "{count} observation(s) dropped due to missing values",
  "linalg.chol.rank-deficient-not-positive": "the matrix is either rank-deficient or not positive definite",
  "multivariate.class-intervals.jittering": "jittering in bclust",
  "meta.netmeta.missing-te": "Comparison with missing TE / seTE or zero seTE not considered in network meta-analysis.",
  "multivariate.dist.na-coercion": "NAs introduced by coercion",
  "timeseries.ets.frequency-too-high": "Seasonal models are not supported for data with frequency greater than {count}, fitting a non-seasonal model. Try `stlf()` for seasonal forecasts.",
  "timeseries.ets.not-enough-data-for-damping": "Not enough data to use damping.",
  "timeseries.pvalue-greater-than-printed": "p-value greater than printed p-value",
  "timeseries.pvalue-smaller-than-printed": "p-value smaller than printed p-value",
  "timeseries.essentially-perfect-fit": "essentially perfect fit: test may be unreliable",
  "htest.free1way.confidence-interval-failed": "failed to compute confidence interval in confint.free1way",
  "models.glm.zero-weight-dispersion": "observations with zero weight not used for calculating dispersion",
  "linalg.kappa.one-norm-approximation": "using 1-norm approximation for approximate 2-norm",
  "htest.ks.approximate-pvalue-ties": "p-value will be approximate in the presence of ties",
  "htest.ks.ties-not-allowed-one-sample": "ties should not be present for the one-sample Kolmogorov-Smirnov test",
  "htest.conover.ties-quantiles-corrected": "Ties are present. Quantiles were corrected for ties.",
  "htest.nemenyi.ties-pvalues-uncorrected": "Ties are present, p-values are not corrected.",
  "htest.nemenyi.ties-chisq-corrected": "Ties are present. Chi-sq was corrected for ties.",
  "htest.mcreg.resampling-x-identical": "Resampling {method} regression: all x coordinates in subsample identical - regression coefficients undetermined!",
  "htest.mcreg.resampling-x-or-y-identical": "Resampling {method} regression: x or y coordinates of all data points in subsample identical - regression coefficients undetermined!",
  "htest.mcreg.analytical-intercept-undefined": "the analytical interval of the intercept is not defined for these data (too few distinct points or slopes): its limits are -Inf and Inf",
  "htest.mcreg.analytical-slope-undefined": "the analytical interval of the slope is not defined for these data (too few distinct points or slopes): its limits are -Inf and Inf",
  "htest.mcreg.resamples-zero-covariance": "the covariance of x and y is 0 in {count} of the {total} resamples: the Deming slope is not defined there, and they are left out",
  "htest.tost.standardized-difference-undefined": "the standard error and interval of the standardised difference are NaN: the correlation of the pairs is undefined where x or y is constant",
  "models.loglin.nonconvergence": "algorithm did not converge",
  "htest.multiple-comparisons.ties-z-quantiles-corrected": "Ties are present. z-quantiles were corrected for ties.",
  "multivariate.lda.empty-group": "group {group} is empty",
  "linalg.matrix.nonempty-zero-extent": "non-empty data for zero-extent matrix",
  "models.aov-ez.singular-error-ssp": "The error SSP matrix of {term} is {value} (or at the rounding level of the data): no sphericity corrections (the p-values are uncorrected)",
  "timeseries.holt.damped-requires-optimal-init": "Damped Holt's method requires optimal initialization.",
  "linalg.kappa.norm-fallback": "norm=\"{norm}\" not available here; using norm=\"1\"",
  "models.aov-ez.multiple-observations-aggregated": "More than one observation per design cell, aggregating data using `fun_aggregate = mean`.\nTo turn off this warning, pass `fun_aggregate = mean` explicitly.",
  "optim.nlminb.na-function-evaluation": "NA/NaN function evaluation",
  "timeseries.structts.optim-convergence-problem": "possible convergence problem: '{method}' gave code = {code} and message ‘{message}’",
  "descriptive.omega.ultra-heywood": "An ultra-Heywood case was detected.  Examine the results carefully",
  "descriptive.omega.one-factor-not-meaningful": "Omega_h and Omega_asymptotic are not meaningful with one factor",
  "meta.metagen.zero-seTE-replaced": "Zero values in seTE replaced by NAs.",
  "models.nls.iteration-limit": "number of iterations exceeded; nonlinear fit did not converge",
  "models.nls.step-factor-minimum": "step factor reduced below minFactor",
  "multivariate.princomp.x-and-covmat": "both '{first}' and '{second}' were supplied: '{ignored}' will be ignored",
  "models.polr.rank-deficient-design": "design appears to be rank-deficient, so dropping some coefs",
  "meta.rma.mv.v-not-positive-definite": "'{matrix}' appears to be not positive definite.",
  "models.survreg.exponential-fixed-scale": "Exponential has a fixed scale, user specified value ignored",
  "distributions.multivariate.corr-and-sigma": "both '{first}' and '{second}' specified: ignoring '{ignored}'",
  "htest.polyserial.y-fewer-than-two-levels": "y has fewer than {count} levels",
  "io.sasxpt.trailing-blanks-padding": "the blanks at the end of the file could be padding or rows of blank strings; they were read as padding",
  "models.rlm.minimum-c": "'{argument}' must be at least {value} and has been ignored",
  "meta.rma-glmm.model-not-relevant": "Argument '{argument}' not relevant for this outcome measure.",
  "meta.rma-glmm.experimental-measure": "The use of this '{measure}' is experimental - treat results with caution.",
  "descriptive.medpolish.nonconvergence-one-iteration": "medpolish() did not converge in {count} iteration",
  "descriptive.medpolish.nonconvergence-iterations": "medpolish() did not converge in {count} iterations",
  "meta.rma.redundant-predictors-dropped": "Redundant predictors dropped from the model.",
  "meta.rma.intercept-coerced": "Must either include an intercept and/or moderators in the model.\nCoerced an intercept into the model.",
  "htest.cronbach.items-negatively-correlated": "Some items were negatively correlated with the first principal component and probably \nshould be reversed.  \nTo do this, run the function again with the 'check.keys=TRUE' option",
  "htest.logtost.equivalence-interval-excludes-one": "Equivalence interval does not include 1.",
  "timeseries.arima.na-delta-disabled": "NAs present: setting 'delta' to -1",
  "timeseries.nsdiffs.frequency-too-low": "Seasonality is not supported for data with frequency less than {count}, ignoring it.",
  "smoothing.supsmu.nonfinite-observation-deleted": "1 observation with NA, NaN or Inf deleted",
  "multivariate.cmdscale.insufficient-positive-eigenvalues": "only {count} of the first {total} eigenvalues are > {value}",
  "meta.discomb.components-not-identifiable": "The following components are not uniquely identifiable: {names}",
  "numerics.integrate.nan-replaced-positive": "NA/NaN replaced by maximum positive value",
  "numerics.integrate.inf-replaced-positive": "Inf replaced by maximum positive value",
  "numerics.integrate.neg-inf-replaced-negative": "-Inf replaced by maximally negative value",
  "numerics.integrate.not-converged-one-iteration": "_NOT_ converged in {count} iteration",
  "numerics.integrate.not-converged-iterations": "_NOT_ converged in {count} iterations",
  "smoothing.spline.endpoint-y-mismatch": "{function}: first and last y values differ - using y[{index}] for both",
  "models.lm.complete-loss-accuracy-modulus": "probable complete loss of accuracy in modulus",
  "htest.diagnostic.no-nonmissing-max": "no non-missing arguments to max; returning -Inf",
  "linalg.cov2cor.nonfinite-diagonal": "diag(V) had non-positive or NA entries; the non-finite result may be dubious",
  "htest.equivalence.true-difference-null-side": "the true difference is on the null side: no sample size reaches the power",
  "meta.escalc.large-smd": "One or more SMD values are unusually large (i.e., abs(yi) > {value}).\nMaybe SEs were used in place of SDs to compute them?",
  "htest.kendallw.coefficient-ties": "Coefficient may be incorrect due to ties",
  "models.anova.perfect-fit-unreliable": "ANOVA F-tests on an essentially perfect fit are unreliable",
  "smoothing.supsmu.nonfinite-observations-deleted": "{count} observations with NAs, NaNs and/or Infs deleted",
  "models.coxph.tolerance-eps": "For numerical accuracy, tolerance should be < eps",
  "models.survreg.rayleigh-fixed-scale": "Rayleigh has a fixed scale, user specified value ignored",
  "timeseries.thetaf.missing-values-deleted": "{count} missing values deleted",
  "models.lmer.reml-one-residual-df": "REML with one residual degree of freedom: the criterion does not depend on the random-effect parameters, so they, sigma and the fixed effects are not uniquely determined",
  "timeseries.nsdiffs.test-failed": "The chosen seasonal unit root test encountered an error when testing for the {nth} difference.\nFrom {function}(): {message}\n{count} seasonal differences will be used. Consider using a different unit root test.",
  "models.mixed.single-level-grouping": "grouping factors must have > 1 sampled level",
  "models.mixed.levels-not-below-observations": "number of levels of each grouping factor must be < number of observations (problems: {names})",
  "models.lmer.observations-not-above-random-effects": "number of observations (={n}) <= number of random effects (={count}) for term ({term}); the random-effects parameters and the residual variance (or scale parameter) are probably unidentifiable",
  "models.glmer.observations-below-random-effects": "number of observations (={n}) < number of random effects (={count}) for term ({term}); the random-effects parameters are probably unidentifiable",
  "models.mixed.few-grouping-levels": "grouping factors with < 5 sampled levels may give unreliable estimates",
  "models.lmer.observations-not-above-rank-z": "number of observations (={n}) <= rank(Z) (={count}); the random-effects parameters and the residual variance (or scale parameter) are probably unidentifiable",
  "models.glmer.observations-below-rank-z": "number of observations (={n}) < rank(Z) (={count}); the random-effects parameters are probably unidentifiable",
  "models.mixed.rank-deficient-one-column": "fixed-effect model matrix is rank deficient so dropping 1 column / coefficient",
  "models.mixed.rank-deficient-columns": "fixed-effect model matrix is rank deficient so dropping {count} columns / coefficients",
  "models.mixed.predictor-scale-rescaled": "Some predictor variables are on very different scales: auto-rescaled (results NOT adjusted)",
  "models.mixed.boundary-singular-fit": "boundary (singular) fit: see help('isSingular')",
  "models.glmer.response-constant": "Response is constant",
  "htest.roc.ci-se-perfect-auc": "ci.se() of a ROC curve with AUC == 1 is always a null interval and can be misleading.",
  "htest.roc.ci-sp-perfect-auc": "ci.sp() of a ROC curve with AUC == 1 is always a null interval and can be misleading.",
  "htest.roc.ci-thresholds-perfect-auc": "ci.thresholds() of a ROC curve with AUC == 1 is always a null interval and can be misleading.",
  "meta.rma-mv.hessian-inversion-failed": "Error when trying to invert the Hessian.",
  "models.simulate.prior-weights-ignored": "ignoring prior weights",
  "timeseries.stlm.ets-seasonal-ignored": "The ETS model must be non-seasonal, ignoring the specified seasonal component.",
  "models.lmer.negative-eigenvalues": "Model failed to converge with {count} negative eigenvalues: {message}",
  "models.lmer.negative-eigenvalue": "Model failed to converge with {count} negative eigenvalue: {message}",
  "models.survfit.offset-ignored": "Offset term ignored",
  "htest.mcreg.jackknife-undefined": "the jackknife standard errors and intervals are not defined: without one of the points the regression is not defined",
  "models.mle.profile-higher-likelihood": "the profile found a higher likelihood than at the estimates: the fit had not converged, and the profile and its intervals are not to be relied on",
  "multivariate.class-intervals.infinite-omitted": "var has infinite values, omitted in finding classes",
  "smoothing.loess.no-positive-weight": "no observation has a positive weight near some points: their fitted values are NaN",
  "smoothing.loess.unstable-interpolation": "the interpolated surface is unstable for these values of x (near-ties or wide gaps): the local fit was computed at every point, as with surface \"direct\"",
  "smoothing.loess.few-values": "the interpolated surface is unstable: too few different values of x near some points for the degree. The local fit was computed at every point, as with surface \"direct\"",
  "smoothing.loess.robustness-weights": "the interpolated surface is unstable with the robustness weights (0 for some observations): the local fit was computed at every point, as with surface \"direct\"",
  "smoothing.loess.uncertain-between": "between some of the values of x the curve is far more uncertain than at the data (near-ties or a wide gap): see the standard errors of the predictions",
  "htest.free1way.monte-carlo-permutation-unavailable": "cannot compute Monte Carlo permutation distribution in free1way",
  "htest.bland-altman.negative-between-variance-zou": "the between-subject variance of the differences is negative: 0 in components; the sd of method \"zou\" keeps it",
  "descriptive.power-transform.two-values": "only 2 different values: a power transformation cannot change the shape of the sample",
  "descriptive.cusum.missing-statistic": "the statistic of point {count} is missing: the cumulative sums from that point on are NaN and cannot signal",
  "descriptive.ewma.missing-statistic": "the statistic of point {count} is missing: the smoothed values from that point on are NaN and cannot signal",
  "htest.means.constant-groups": "every group is constant: the residual variance is 0; equal means have the p-value NaN, other means 0",
  "htest.var-test.constant-groups": "every group is constant: the variances are all 0 and their test is not defined",
  "htest.free1way.not-exchangeable": "the residuals are not exchangeable for 'mu' other than 0: the asymptotic p-value is given",
  "htest.free1way.exact-permutation-unavailable-reason": "cannot compute exact permutation distribution in free1way: the residuals are not exchangeable for 'mu' other than 0: the asymptotic p-value is given",
  "htest.free1way.monte-carlo-permutation-unavailable-reason": "cannot compute Monte Carlo permutation distribution in free1way: the residuals are not exchangeable for 'mu' other than 0: the asymptotic p-value is given",
  "htest.pairwise-prop.degenerate-pair": "the comparison of two groups with all proportions 0, or all 1, is not defined: its p-value is NaN",
  "htest.power-roc.partial-auc-ignored": "'partialAuc' is ignored with one curve: the power is that of its full AUC",
  "models.clm.profile-upper-limit-not-followed": "the profile of {term} could not be followed to the upper limit",
  "models.clm.profile-lower-limit-not-followed": "the profile of {term} could not be followed to the lower limit",
  "models.clm.profile-upper-limit-jump": "the profile of {term} jumps at the upper limit",
  "models.clm.profile-lower-limit-jump": "the profile of {term} jumps at the lower limit",
  "models.clm.scale-origin-out-of-range": "coefficients that belong to a value of 0 of the covariates of scale are too large or too small for a number: centre those covariates (the likelihood and the predictions are right)",
  "models.rq.columns-alike": "the columns of the design cannot be told apart in double precision: no standard errors or limits",
  "models.clmm.design-rank-deficient-one": "design is column rank deficient so dropping 1 coef",
  "models.clmm.design-rank-deficient": "design is column rank deficient so dropping {count} coefs",
  "models.clmm.standard-errors-unreliable": "{message}: the standard errors cannot be relied on (convergence code 1; a variance near 0, a model that the data do not identify, or separated data)",
  "models.design.duplicate-column-name": "{count} columns of the model matrix have the name '{column}' (a level of a factor and a variable?): the later one is called {values}",
  "models.design.duplicate-column-names": "{count} columns of the model matrix have the name '{column}' (a level of a factor and a variable?): the later ones are called {values}",
  "models.emmeans.tukey-changed-to-sidak": "Note: adjust = \"tukey\" was changed to \"sidak\"\nbecause \"tukey\" is only appropriate for one set of pairwise comparisons",
  "models.rq.solution-not-verified": "the solution could not be verified as a minimum of the check loss",
  "multivariate.naive-bayes.no-standard-deviation": "class {classes} has fewer than two values of '{variable}', so no standard deviation: its density is not known and it is not predicted",
  "timeseries.arima.no-standard-error": "no standard error for {names}: the likelihood is not curved downwards at the estimates",
  "timeseries.arima.unit-root-edge": "the likelihood is highest beside a unit root of the AR part (the edge of stationarity): the estimates and standard errors there are not reliable",
  "timeseries.box-cox.negative-value-missing": "1 negative value has no Box-Cox transform with this 'lambda' and is treated as missing",
  "timeseries.box-cox.negative-values-missing": "{count} negative values have no Box-Cox transform with this 'lambda' and are treated as missing",
  "timeseries.hw.damped-requires-optimal-init": "Damped methods require optimal initialization.",
  "timeseries.thetaf.nonpositive-additive": "the series has values at or below 0: the seasonal adjustment is additive, not multiplicative",
  "timeseries.na-kalman.all-equal": "the observed values are all equal: the missing values are filled with that value",
  "io.haven.ascii-read-as-utf8": "the file only declares \"ASCII\"; its strings were read as UTF-8",
} as const;

export type WarningId = keyof typeof warningTemplates;

const warningIds = new Map<string, WarningId>();
for (const id of Object.keys(warningTemplates) as WarningId[]) {
  const template = warningTemplates[id];
  if (warningIds.has(template)) throw new Error(`Duplicate warning template: ${template}`);
  warningIds.set(template, id);
}

const dictionaries: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  en: enWarnings,
  ja: jaWarnings,
  "zh-Hans": zhWarnings,
  ko: koWarnings,
  es: esWarnings,
  de: deWarnings,
  fr: frWarnings,
  "pt-BR": ptWarnings,
};

const expectedIds = Object.keys(warningTemplates).sort();
for (const [tag, dictionary] of Object.entries(dictionaries)) {
  const actualIds = Object.keys(dictionary).sort();
  if (actualIds.length !== expectedIds.length || actualIds.some((id, i) => id !== expectedIds[i])) {
    throw new Error(`Warning dictionary "${tag}" does not have the complete catalogue key set`);
  }
}
for (const id of expectedIds as WarningId[]) {
  if (dictionaries.en![id] !== warningTemplates[id]) {
    throw new Error(`English warning dictionary differs from template for "${id}"`);
  }
}

const placeholderNames = (message: string): string[] =>
  [...new Set([...message.matchAll(/\{([A-Za-z][A-Za-z0-9]*)\}/g)].map((match) => match[1]!))].sort();
for (const id of expectedIds as WarningId[]) {
  const expectedPlaceholders = placeholderNames(warningTemplates[id]);
  for (const [tag, dictionary] of Object.entries(dictionaries)) {
    const translated = dictionary[id]!;
    if (translated.trim().length === 0) {
      throw new Error(`Warning translation "${id}" is empty in "${tag}"`);
    }
    const actualPlaceholders = placeholderNames(translated);
    if (actualPlaceholders.length !== expectedPlaceholders.length ||
        actualPlaceholders.some((name, i) => name !== expectedPlaceholders[i])) {
      throw new Error(`Warning translation "${id}" has different placeholders in "${tag}"`);
    }
  }
}

type WarningPlaceholderKind = "numeric-text" | "integer" | "identifier" | "cell-location" | "cell-content" | "text" | "list" | "encoding" | "warning";
type WarningPattern = {
  id: WarningId;
  expression: RegExp;
  placeholders: readonly { name: string; kind: WarningPlaceholderKind }[];
};

// These patterns cover warnings assembled from string concatenation rather than a template literal.
// Captures are preserved verbatim; numeric-text is deliberately not parsed or reformatted.
const warningPatterns: readonly WarningPattern[] = [
  {
    id: "meta.rma-mv.combinations-never-occurred",
    expression: /^Some combinations of the levels of the inner factor never occurred\. Corresponding (\w+) value\(s\) fixed to 0\.$/,
    placeholders: [{ name: "parameter", kind: "identifier" }],
  },
  {
    id: "meta.rma-mv.fixed-correlation-shrunk",
    expression: /^No correlation matrix has the fixed value\(s\) of (\w+)\. They were multiplied by ([\d.e+-]+)\.$/,
    placeholders: [{ name: "parameter", kind: "identifier" }, { name: "value", kind: "numeric-text" }],
  },
  {
    id: "htest.mcreg.resamples-zero-covariance",
    expression: /^the covariance of x and y is 0 in (\d+) of the (\d+) resamples: the Deming slope is not defined there, and they are left out$/,
    placeholders: [{ name: "count", kind: "integer" }, { name: "total", kind: "integer" }],
  },
  {
    id: "io.delim.lossy-numeric-conversion",
    expression: /^accuracy loss in conversion from "([^"]+)" to numeric$/,
    placeholders: [{ name: "value", kind: "numeric-text" }],
  },
  {
    id: "models.gee.nonconvergence-iterations",
    expression: /^geeglm did not converge in (\d+) iterations$/,
    placeholders: [{ name: "iterations", kind: "integer" }],
  },
  {
    id: "models.nls.profile-limits-unavailable",
    expression: /^profile confidence limits are unavailable for parameter '([^']+)'$/,
    placeholders: [{ name: "parameter", kind: "identifier" }],
  },
  {
    id: "models.nls.profile-limit-not-found",
    expression: /^profile confidence limit could not be found for '([^']+)'$/,
    placeholders: [{ name: "parameter", kind: "identifier" }],
  },
  {
    id: "models.rlm.nonconvergence-steps",
    expression: /^'rlm' failed to converge in (\d+) steps$/,
    placeholders: [{ name: "iterations", kind: "integer" }],
  },
  {
    id: "io.readxl.coerce-boolean-to-numeric",
    expression: /^Coercing boolean to numeric in (.+)$/,
    placeholders: [{ name: "cell", kind: "cell-location" }],
  },
  {
    id: "io.readxl.expect-numeric-date",
    expression: /^Expecting numeric in (.+): got a date$/,
    placeholders: [{ name: "cell", kind: "cell-location" }],
  },
  {
    id: "io.readxl.expect-numeric-other",
    expression: /^Expecting numeric in (.+): got (?!a date$)(.+)$/,
    placeholders: [{ name: "cell", kind: "cell-location" }, { name: "value", kind: "cell-content" }],
  },
  {
    id: "io.readxl.coerce-text-to-numeric",
    expression: /^Coercing text to numeric in (.+): '([\s\S]*)'$/,
    placeholders: [{ name: "cell", kind: "cell-location" }, { name: "text", kind: "text" }],
  },
  {
    id: "io.readxl.coerce-numeric-to-date",
    expression: /^Coercing numeric to date in (.+)$/,
    placeholders: [{ name: "cell", kind: "cell-location" }],
  },
  {
    id: "io.readxl.expect-date-other",
    expression: /^Expecting date in (.+): got (.+)$/,
    placeholders: [{ name: "cell", kind: "cell-location" }, { name: "value", kind: "cell-content" }],
  },
  {
    id: "io.readxl.expect-logical-other",
    expression: /^Expecting logical in (.+): got (.+)$/,
    placeholders: [{ name: "cell", kind: "cell-location" }, { name: "value", kind: "cell-content" }],
  },
  {
    id: "meta.vcalc.nonpositive-definite-cluster",
    expression: /^The var-cov matrix appears to be not positive definite in cluster (.+)\.$/,
    placeholders: [{ name: "cluster", kind: "identifier" }],
  },
  {
    id: "meta.vcalc.rvars-ignored-arguments",
    expression: /^Arguments '([^']+)' ignored for when 'rvars' is specified\.$/,
    placeholders: [{ name: "arguments", kind: "list" }],
  },
  {
    id: "meta.vcalc.missing-rvals-cluster",
    expression: /^There are missing values in 'rvals' for cluster (.+)\.$/,
    placeholders: [{ name: "cluster", kind: "identifier" }],
  },
  {
    id: "io.delim.utf16-bom-encoding",
    expression: /^the text was read as (UTF-16LE|UTF-16BE) \(its byte-order mark\)$/,
    placeholders: [{ name: "encoding", kind: "encoding" }],
  },
  {
    id: "io.delim.shift-jis-read-auto",
    expression: /^the text was read as Shift_JIS \(it is not valid UTF-8\); if the text is not Japanese \(Chinese or Korean, say\), give its encoding \("GB18030", "Big5", "EUC-KR"\)$/,
    placeholders: [],
  },
  {
    id: "io.delim.euc-jp-read-auto",
    expression: /^the text was read as EUC-JP \(it is not valid UTF-8, and EUC-JP fits it better than Shift_JIS\); if the text is not Japanese \(Chinese or Korean, say\), give its encoding \("GB18030", "Big5", "EUC-KR"\)$/,
    placeholders: [],
  },
  {
    id: "meta.rma-mv.r-matrix-extra-levels",
    expression: /^There are rows\/columns in the 'R' matrix for '(.+)' for which there are no data\.$/,
    placeholders: [{ name: "term", kind: "identifier" }],
  },
  {
    id: "meta.rma-mv.spatial-likelihood-flat",
    expression: /^The likelihood is flat or still rising towards large values of the variance and range of the ([A-Z0-9]+) structure\. They have no definite estimates: those given are values at which the likelihood is close to its limit\.$/,
    placeholders: [{ name: "type", kind: "identifier" }],
  },
  {
    id: "meta.rma-mv.one-row-na-omitted",
    expression: /^1 row with NAs omitted from model fitting\.$/,
    placeholders: [],
  },
  {
    id: "meta.rma-mv.rows-na-omitted",
    expression: /^(\d+) rows with NAs omitted from model fitting\.$/,
    placeholders: [{ name: "count", kind: "integer" }],
  },
  {
    id: "meta.rma-mh.one-study-na-omitted",
    expression: /^1 study with NAs omitted from model fitting\.$/,
    placeholders: [],
  },
  {
    id: "meta.rma-mh.studies-na-omitted",
    expression: /^(\d+) studies with NAs omitted from model fitting\.$/,
    placeholders: [{ name: "count", kind: "integer" }],
  },
  {
    id: "models.aov-ez.missing-ids",
    expression: /^Missing values for (\d+) ID\(s\), which were removed before analysis:\n([\s\S]+)$/,
    placeholders: [{ name: "count", kind: "integer" }, { name: "ids", kind: "list" }],
  },
  {
    id: "models.aov-ez.hf-epsilon-undefined",
    expression: /^The Huynh-Feldt epsilon of (.+) is undefined \(d - p GG <= 0\)$/,
    placeholders: [{ name: "term", kind: "identifier" }],
  },
  {
    id: "models.aov-ez.hf-epsilon-undefined-corrected",
    expression: /^The Huynh-Feldt epsilon of (.+) is undefined \(d - p GG <= 0\): corrected with GG$/,
    placeholders: [{ name: "term", kind: "identifier" }],
  },
  {
    id: "models.aov-ez.error-ssp-singular",
    expression: /^The error SSP matrix of (.+) is singular: no Mauchly test \(the epsilons are still defined\)$/,
    placeholders: [{ name: "term", kind: "identifier" }],
  },
  {
    id: "models.aov-tables.non-factors-ignored",
    expression: /^non-factors ignored: (.+)$/,
    placeholders: [{ name: "variables", kind: "list" }],
  },
  {
    id: "models.clm.iteration-limit-warning",
    expression: /^\(-1\) ([\s\S]+)\nIn addition: iteration limit reached$/,
    placeholders: [{ name: "message", kind: "text" }],
  },
  {
    id: "models.clm.iteration-warning",
    expression: /^\(-1\) (?![\s\S]*\nIn addition: iteration limit reached$)([\s\S]+)$/,
    placeholders: [{ name: "message", kind: "text" }],
  },
  {
    id: "models.clm.profile-upper-limit",
    expression: /^the profile of (.+) does not reach the upper limit$/,
    placeholders: [{ name: "term", kind: "identifier" }],
  },
  {
    id: "models.clm.profile-lower-limit",
    expression: /^the profile of (.+) does not reach the lower limit$/,
    placeholders: [{ name: "term", kind: "identifier" }],
  },
  {
    id: "models.multinom.empty-group",
    expression: /^group ‘(.+)’ is empty$/,
    placeholders: [{ name: "group", kind: "identifier" }],
  },
  {
    id: "models.multinom.zero-weight-group",
    expression: /^group ‘(.+)’ has only rows of weight 0: its coefficients are not identified$/,
    placeholders: [{ name: "group", kind: "identifier" }],
  },
  {
    id: "models.multinom.rank-deficient-design",
    expression: /^design appears to be rank-deficient, so dropping some coefs: (.+)$/,
    placeholders: [{ name: "coefficients", kind: "list" }],
  },
  {
    id: "models.step.combined-fit-rows",
    expression: /^using the (\d+)\/(\d+) rows from a combined fit$/,
    placeholders: [{ name: "complete", kind: "integer" }, { name: "total", kind: "integer" }],
  },
  {
    id: "models.step.drop1-quasi-family",
    expression: /^F test assumes 'quasi(.+)' family$/,
    placeholders: [{ name: "family", kind: "identifier" }],
  },
  {
    id: "models.step.add1-quasi-family",
    expression: /^F test assumes quasi(.+) family$/,
    placeholders: [{ name: "family", kind: "identifier" }],
  },
  {
    id: "causal.weightit.stabilize-unsupported-method",
    expression: /^\x60stabilize\x60 cannot be used with (.+) and will be ignored\.$/,
    placeholders: [{ name: "method", kind: "identifier" }],
  },
  {
    id: "causal.weightit.constant-weights",
    expression: /^All weights are (.+), possibly indicating an estimation failure\.$/,
    placeholders: [{ name: "weight", kind: "numeric-text" }],
  },
  {
    id: "multivariate.kmeans.quick-transfer-limit",
    expression: /^Quick-TRANSfer stage steps exceeded maximum \(= (\d+)\)$/,
    placeholders: [{ name: "steps", kind: "integer" }],
  },
  {
    id: "multivariate.kmeans.nonconvergence-one",
    expression: /^did not converge in 1 iteration$/,
    placeholders: [],
  },
  {
    id: "multivariate.kmeans.nonconvergence-many",
    expression: /^did not converge in (\d+) iterations$/,
    placeholders: [{ name: "iterations", kind: "integer" }],
  },
  {
    id: "multivariate.naive-bayes.type-mismatch",
    expression: /^Type mismatch between training and new data for variable '([^']+)'. Did you use factors with numeric labels for training, and numeric values for new data\?$/,
    placeholders: [{ name: "variable", kind: "identifier" }],
  },
  {
    id: "smoothing.runmed.k-made-odd",
    expression: /^'k' must be odd!  Changing 'k' to (\d+)$/,
    placeholders: [{ name: "k", kind: "integer" }],
  },
  {
    id: "smoothing.runmed.k-larger-than-n",
    expression: /^'k' is bigger than 'n'!  Changing 'k' to (\d+)$/,
    placeholders: [{ name: "k", kind: "integer" }],
  },
  {
    id: "io.stata.alias-variable-singular",
    expression: /^an alias variable \((.+)\): Stata 18's links to a variable in another frame, whose values are not in the file; read as missing$/,
    placeholders: [{ name: "names", kind: "list" }],
  },
  {
    id: "io.stata.alias-variables-plural",
    expression: /^(\d+) alias variables \((.+)\): Stata 18's links to a variable in another frame, whose values are not in the file; read as missing$/,
    placeholders: [{ name: "count", kind: "integer" }, { name: "names", kind: "list" }],
  },
  {
    id: "io.stata.strl-format-release",
    expression: /^the strL references are written as in format 118 \(2 \+ 6 bytes, as haven 2\.5\.5 writes format (.+)\), not as Stata's documentation of \1 says \(3 \+ 5\); read that way$/,
    placeholders: [{ name: "release", kind: "identifier" }],
  },
  {
    id: "io.haven.shift-jis-undeclared",
    expression: /^the file does not declare its character encoding; its strings were read as Shift_JIS \(they are not valid UTF-8\)$/,
    placeholders: [],
  },
  {
    id: "io.haven.shift-jis-declared",
    expression: /^its strings were read as Shift_JIS \(they are not valid UTF-8\)$/,
    placeholders: [],
  },
  {
    id: "io.haven.euc-jp-undeclared",
    expression: /^the file does not declare its character encoding; its strings were read as EUC-JP \(they are neither valid UTF-8 nor valid Shift_JIS\)$/,
    placeholders: [],
  },
  {
    id: "io.haven.euc-jp-declared",
    expression: /^its strings were read as EUC-JP \(they are neither valid UTF-8 nor valid Shift_JIS\)$/,
    placeholders: [],
  },
  {
    id: "io.haven.invalid-sequence-singular",
    expression: /^the strings were read as (.+), the encoding they fit best; 1 sequence is not valid in it: read as "�"$/,
    placeholders: [{ name: "encoding", kind: "encoding" }],
  },
  {
    id: "io.haven.invalid-sequences-plural",
    expression: /^the strings were read as (.+), the encoding they fit best; (\d+) sequences are not valid in it: read as "�"$/,
    placeholders: [{ name: "encoding", kind: "encoding" }, { name: "count", kind: "integer" }],
  },
  {
    id: "io.delim.invalid-sequence-auto-one",
    expression: /^the text was read as (.+), the encoding it fits best; 1 sequence is not valid \1 \((.+)\): read as "�"$/,
    placeholders: [{ name: "encoding", kind: "encoding" }, { name: "lines", kind: "text" }],
  },
  {
    id: "io.delim.invalid-sequence-auto-many",
    expression: /^the text was read as (.+), the encoding it fits best; (\d+) sequences are not valid \1 \((.+)\): read as "�"$/,
    placeholders: [{ name: "encoding", kind: "encoding" }, { name: "count", kind: "integer" }, { name: "lines", kind: "text" }],
  },
  {
    id: "io.delim.invalid-sequence-manual-one",
    expression: /^1 sequence is not valid (.+) \((.+)\): read as "�"$/,
    placeholders: [{ name: "encoding", kind: "encoding" }, { name: "lines", kind: "text" }],
  },
  {
    id: "io.delim.invalid-sequence-manual-many",
    expression: /^(\d+) sequences are not valid (.+) \((.+)\): read as "�"$/,
    placeholders: [{ name: "count", kind: "integer" }, { name: "encoding", kind: "encoding" }, { name: "lines", kind: "text" }],
  },
  {
    id: "io.delim.fullwidth-column-digits",
    expression: /^column '(.+)': full-width digits read as numbers$/,
    placeholders: [{ name: "column", kind: "identifier" }],
  },
  {
    id: "io.delim.unclosed-quote-lines",
    expression: /^a quote is never closed \((.+)\): it was read as a character$/,
    placeholders: [{ name: "lines", kind: "text" }],
  },
  {
    id: "io.delim.header-field-count",
    expression: /^the first lines have (\d+) fields but there are (\d+) names: the other columns were named (.+)$/,
    placeholders: [{ name: "fields", kind: "integer" }, { name: "namesCount", kind: "integer" }, { name: "missing", kind: "text" }],
  },
  {
    id: "io.delim.wide-record-one",
    expression: /^(.+) has more fields than the (\d+) columns: the columns (.+) were added$/,
    placeholders: [{ name: "lines", kind: "text" }, { name: "columns", kind: "integer" }, { name: "added", kind: "text" }],
  },
  {
    id: "io.delim.wide-record-many",
    expression: /^(.+) have more fields than the (\d+) columns: the columns (.+) were added$/,
    placeholders: [{ name: "lines", kind: "text" }, { name: "columns", kind: "integer" }, { name: "added", kind: "text" }],
  },
  {
    id: "io.delim.short-record-one",
    expression: /^(.+) has fewer than (\d+) fields: the others were read as missing \(as fill does\)$/,
    placeholders: [{ name: "lines", kind: "text" }, { name: "columns", kind: "integer" }],
  },
  {
    id: "io.delim.short-record-many",
    expression: /^(.+) have fewer than (\d+) fields: the others were read as missing \(as fill does\)$/,
    placeholders: [{ name: "lines", kind: "text" }, { name: "columns", kind: "integer" }],
  },
  {
    id: "io.delim.bad-column-value-one",
    expression: /^column (.+): 1 value is not (.+) \((.+)\): read as NA$/,
    placeholders: [{ name: "column", kind: "identifier" }, { name: "type", kind: "identifier" }, { name: "lines", kind: "text" }],
  },
  {
    id: "io.delim.bad-column-values-many",
    expression: /^column (.+): (\d+) values are not (.+) \((.+)\): read as NA$/,
    placeholders: [{ name: "column", kind: "identifier" }, { name: "count", kind: "integer" }, { name: "type", kind: "identifier" }, { name: "lines", kind: "text" }],
  },
  {
    id: "io.delim.missing-row-names",
    expression: /^the row names of (.+) are missing: read as "NA"$/,
    placeholders: [{ name: "lines", kind: "text" }],
  },
  {
    id: "io.delim.repeated-row-names-more",
    expression: /^row names are repeated: made unique \((.+), and (\d+) more\)$/,
    placeholders: [{ name: "changes", kind: "text" }, { name: "more", kind: "integer" }],
  },
  {
    id: "io.delim.repeated-row-names-no-more",
    expression: /^row names are repeated: made unique \((?!.*?, and \d+ more\)$)(.+)\)$/,
    placeholders: [{ name: "changes", kind: "text" }],
  },
  {
    id: "io.delim.unicode-twin-column-names",
    expression: /^column names that look the same differ in their Unicode form \(NFC and NFD\): (.+); they are kept apart$/,
    placeholders: [{ name: "names", kind: "list" }],
  },
  {
    id: "io.delim.unicode-twin-column-values",
    expression: /^column '(.+)': values that look the same differ in their Unicode form \(NFC and NFD\): (.+); they are kept apart$/,
    placeholders: [{ name: "column", kind: "identifier" }, { name: "values", kind: "list" }],
  },
  {
    id: "models.coxph.infinite-coefficient-list",
    expression: /^Loglik converged before variable  (.+) ; coefficient may be infinite\.\s*$/,
    placeholders: [{ name: "variables", kind: "list" }],
  },
  {
    id: "models.coxph.infinite-coefficient-kind",
    expression: /^Loglik converged before variable  (.+) ; beta may be infinite\.\s*$/,
    placeholders: [{ name: "variables", kind: "list" }],
  },
  {
    id: "models.glm.no-informative-observations",
    expression: /^no observations informative at iteration (\d+)$/,
    placeholders: [{ name: "iteration", kind: "integer" }],
  },
  {
    id: "models.glm.nonfinite-coefficients-iteration",
    expression: /^non-finite coefficients at iteration (\d+)$/,
    placeholders: [{ name: "iteration", kind: "integer" }],
  },
  {
    id: "models.glm-anova.model-nonconvergence",
    expression: /^model (\d+) has not converged: its deviance is not that of the maximum likelihood fit$/,
    placeholders: [{ name: "model", kind: "integer" }],
  },
  {
    id: "models.glm-anova.f-test-family-inappropriate",
    expression: /^using F test with a '([^']+)' family is inappropriate$/,
    placeholders: [{ name: "family", kind: "identifier" }],
  },
  {
    id: "models.formula.term-no-columns",
    expression: /^problem with term (\d+) in model\.matrix: no columns are assigned$/,
    placeholders: [{ name: "term", kind: "integer" }],
  },
  {
    id: "models.formula-expr.df-too-small",
    expression: /^'df' was too small; have used (\d+)$/,
    placeholders: [{ name: "df", kind: "integer" }],
  },
  {
    id: "models.glm-family.noninteger-poisson-response",
    expression: /^non-integer x = ([+-]?(?:\d+(?:\.\d*)?|\.\d+))$/,
    placeholders: [{ name: "value", kind: "numeric-text" }],
  },
  {
    id: "causal.weightit.too-many-trim-units",
    expression: /^\x60at\x60 must be less than (\d+), the number of units\. Weights will not be trimmed\.$/,
    placeholders: [{ name: "count", kind: "integer" }],
  },
  {
    id: "causal.weightit.too-many-trim-focal-units",
    expression: /^\x60at\x60 must be less than (\d+), the number of units for which treat is not (.+)\. Weights will not be trimmed\.$/,
    placeholders: [{ name: "count", kind: "integer" }, { name: "focal", kind: "text" }],
  },
  {
    id: "models.glmnet.pmax-exceeded",
    expression: /^from glmnet C\+\+ code \(error code -(\d+)\); Number of nonzero coefficients along the path exceeds pmax=(\d+) at (\d+)th lambda value; solutions for larger lambdas returned$/,
    placeholders: [{ name: "errorCode", kind: "integer" }, { name: "pmax", kind: "integer" }, { name: "lambda", kind: "integer" }],
  },
  {
    id: "htest.williams.ratio-outside-range",
    expression: /^Ratio n0 \/ n(\d+) is (.+) and outside the range\.\n\n                       Test results may not be accurate\.$/,
    placeholders: [{ name: "dose", kind: "integer" }, { name: "ratio", kind: "numeric-text" }],
  },
  {
    id: "htest.mcreg.nonconvergence-iterations",
    expression: /^no konvergence after (\d+) iterations$/,
    placeholders: [{ name: "iterations", kind: "integer" }],
  },
  {
    id: "htest.polycor.rows-zero-marginals",
    expression: /^(\d+) rows with zero marginals removed$/,
    placeholders: [{ name: "count", kind: "integer" }],
  },
  {
    id: "htest.polycor.columns-zero-marginals",
    expression: /^(\d+) columns with zero marginals removed$/,
    placeholders: [{ name: "count", kind: "integer" }],
  },
  {
    id: "htest.polycor.inadmissible-positive-correlation",
    expression: /^inadmissible correlation set to 0\.9999$/,
    placeholders: [],
  },
  {
    id: "htest.polycor.inadmissible-negative-correlation",
    expression: /^inadmissible correlation set to -0\.9999$/,
    placeholders: [],
  },
  {
    id: "htest.multiclass-roc.missing-decision-values",
    expression: /^You did not provide decision values for the following classes: (.+)\.$/,
    placeholders: [{ name: "classes", kind: "list" }],
  },
  {
    id: "htest.multiclass-roc.unknown-response-classes",
    expression: /^The following classes were not found in 'response': (.+)\.$/,
    placeholders: [{ name: "classes", kind: "list" }],
  },
  {
    id: "htest.roc-var.bootstrap-na-count",
    expression: /^(\d+) NA value\(s\) produced during bootstrap were ignored\.$/,
    placeholders: [{ name: "count", kind: "integer" }],
  },
  {
    id: "htest.roc-var.ignored-arguments",
    expression: /^The following arguments were ignored: (.+)$/,
    placeholders: [{ name: "arguments", kind: "list" }],
  },
  {
    id: "htest.sample-size.optimal-near-nmax",
    expression: /^  Optimal sample size too close to nmax\. \n  Try increasing nmax \(current value = (\d+)\)\n$/,
    placeholders: [{ name: "nmax", kind: "integer" }],
  },
  {
    id: "htest.sample-size.too-few-designs",
    expression: /^only (\d+) designs with n at most (\d+)$/,
    placeholders: [{ name: "count", kind: "integer" }, { name: "nmax", kind: "integer" }],
  },
  {
    id: "descriptive.pivot.extra-pieces-discarded",
    expression: /^Expected (\d+) pieces\. Additional pieces discarded in (.+)\.$/,
    placeholders: [{ name: "count", kind: "integer" }, { name: "rows", kind: "text" }],
  },
  {
    id: "descriptive.pivot.missing-pieces-filled",
    expression: /^Expected (\d+) pieces\. Missing pieces filled with \x60NA\x60 in (.+)\.$/,
    placeholders: [{ name: "count", kind: "integer" }, { name: "rows", kind: "text" }],
  },
  {
    id: "timeseries.arima.optim-code",
    expression: /^possible convergence problem: optim gave code = (\d+)$/,
    placeholders: [{ name: "code", kind: "integer" }],
  },
  {
    id: "plot.emmeans.comparison-discrepancy",
    expression: /^Comparison discrepancy in group "([^"]+)", (.+?) - (.+?):\n    Target overlap = (.+?), overlap on graph = (.+)$/,
    placeholders: [{ name: "group", kind: "identifier" }, { name: "first", kind: "text" }, { name: "second", kind: "text" }, { name: "target", kind: "numeric-text" }, { name: "graph", kind: "numeric-text" }],
  },
  {
    id: "smoothing.spline.invalid-df",
    expression: /^not using invalid df; must have 1 < df <= n := #\{unique x\} = (\d+)$/,
    placeholders: [{ name: "n", kind: "integer" }],
  },
  {
    id: "models.anova-sequential.removed-responses",
    expression: /^models with response (.+) removed because response differs from model 1$/,
    placeholders: [{ name: "responses", kind: "list" }],
  },
  {
    id: "models.competing-risks.omitted-cases",
    expression: /^(\d+) cases omitted due to missing values$/,
    placeholders: [{ name: "count", kind: "integer" }],
  },
  {
    id: "models.mixed-confint.nothing-selected",
    expression: /^Nothing selected by 'which="(.+)"'$/,
    placeholders: [{ name: "which", kind: "text" }],
  },
  {
    id: "htest.fisher.rounded-counts",
    expression: /^'x' has been rounded to integer: (.+)$/,
    placeholders: [{ name: "rounding", kind: "warning" }],
  },
  {
    id: "htest.polycor.initial-correlation-bounded",
    expression: /^initial correlation inadmissible, (.+), set to (.+)$/,
    placeholders: [{ name: "initial", kind: "numeric-text" }, { name: "bounded", kind: "numeric-text" }],
  },
  {
    id: "htest.tost-extra.bootstrap-no-statistic",
    expression: /^(\d+) of the (\d+) replicates have no statistic \(a resample with no spread at the observed difference\): left out of the p-values$/,
    placeholders: [{ name: "omitted", kind: "integer" }, { name: "total", kind: "integer" }],
  },
  { id: "models.warning.counted", expression: /^(\d+) warning\(s\): ([\s\S]+)$/, placeholders: [{ name: "count", kind: "integer" }, { name: "message", kind: "warning" }] },
  { id: "models.clm.scale-gradient-nonconvergence", expression: /^([^:]+): Model failed to converge with max\|grad\| = ([^ ]+) \(tol = ([^)]+)\)$/, placeholders: [{ name: "term", kind: "identifier" }, { name: "value", kind: "numeric-text" }, { name: "ratio", kind: "numeric-text" }] },
  { id: "models.levels.unknown-key", expression: /^levels has the key '([^']+)', which is not a column of the data \(nor a variable of the formula\): it is not used$/, placeholders: [{ name: "parameter", kind: "identifier" }] },
  { id: "htest.fisher.mean-relative-difference", expression: /^Mean relative difference: (.+)$/, placeholders: [{ name: "value", kind: "numeric-text" }] },
  { id: "htest.fisher.mean-absolute-difference", expression: /^Mean absolute difference: (.+)$/, placeholders: [{ name: "value", kind: "numeric-text" }] },
  { id: "models.mixed.bootstrap-runs-failed", expression: /^some bootstrap runs failed \((\d+)\/(\d+)\)$/, placeholders: [{ name: "count", kind: "integer" }, { name: "total", kind: "integer" }] },
  { id: "linalg.lu.exact-singular-matrix", expression: /^LAPACK routine '([^']+)': matrix is exactly singular, U\[i,i\]=([^,]+), i=(\d+)$/, placeholders: [{ name: "method", kind: "identifier" }, { name: "value", kind: "numeric-text" }, { name: "iteration", kind: "integer" }] },
  { id: "linalg.matrix.length-rows", expression: /^data length \[(\d+)\] is not a sub-multiple or multiple of the number of rows \[(\d+)\]$/, placeholders: [{ name: "value", kind: "integer" }, { name: "count", kind: "integer" }] },
  { id: "linalg.matrix.length-columns", expression: /^data length \[(\d+)\] is not a sub-multiple or multiple of the number of columns \[(\d+)\]$/, placeholders: [{ name: "value", kind: "integer" }, { name: "count", kind: "integer" }] },
  { id: "linalg.matrix.length-dimensions", expression: /^data length differs from size of matrix: \[(\d+) != (\d+) x (\d+)\]$/, placeholders: [{ name: "value", kind: "integer" }, { name: "count", kind: "integer" }, { name: "total", kind: "integer" }] },
  { id: "linalg.bind.rows-length-mismatch", expression: /^number of rows of result is not a multiple of vector length \(arg (\d+)\)$/, placeholders: [{ name: "iteration", kind: "integer" }] },
  { id: "linalg.bind.columns-length-mismatch", expression: /^number of columns of result is not a multiple of vector length \(arg (\d+)\)$/, placeholders: [{ name: "iteration", kind: "integer" }] },
  { id: "models.contrasts.variable-absent", expression: /^variable '([^']+)' is absent, its contrast will be ignored$/, placeholders: [{ name: "parameter", kind: "identifier" }] },
  { id: "models.warning.prefixed", expression: /^(?!glm\.fit:|glmer:|Warning:|Note:|spline(?:fun)?: first and last y values differ)([A-Za-z][A-Za-z0-9_.]*): (?!Model failed to converge with max\|grad\| = )([\s\S]+)$/, placeholders: [{ name: "variable", kind: "identifier" }, { name: "message", kind: "warning" }] },
  { id: "models.clm.gradient-nonconvergence", expression: /^Model failed to converge with max\|grad\| = ([^ ]+) \(tol = ([^)]+)\)$/, placeholders: [{ name: "value", kind: "numeric-text" }, { name: "ratio", kind: "numeric-text" }] },
  { id: "models.sandwich.hc-singular-hat-values", expression: /^(HC[0-5]) covariances become \(close to\) singular if hat values are \(close to\) (.+) as for observation\(s\) (.+)$/, placeholders: [{ name: "type", kind: "identifier" }, { name: "value", kind: "numeric-text" }, { name: "observations", kind: "list" }] },
  { id: "models.sandwich.hc-unstable-hat-values", expression: /^(HC[0-5]) covariances are numerically unstable for hat values close to (.+) \(and undefined if exactly \2\) as for observation\(s\) (.+)$/, placeholders: [{ name: "type", kind: "identifier" }, { name: "value", kind: "numeric-text" }, { name: "observations", kind: "list" }] },
  { id: "models.lmer.zero-eigenvalues", expression: /^Model may not have converged with (\d+) eigenvalues close to zero: (.+)$/, placeholders: [{ name: "count", kind: "integer" }, { name: "message", kind: "text" }] },
  { id: "models.lmer.zero-eigenvalue", expression: /^Model may not have converged with (\d+) eigenvalue close to zero: (.+)$/, placeholders: [{ name: "count", kind: "integer" }, { name: "message", kind: "text" }] },
  { id: "models.rq.non-positive-fis", expression: /^(\d+) non-positive fis$/, placeholders: [{ name: "count", kind: "integer" }] },
  { id: "models.rlm.deterministic-search-incomplete", expression: /^deterministic S search examined (\d+) of (\d+) elemental subsets; a high-breakdown start is not certified$/, placeholders: [{ name: "fields", kind: "integer" }, { name: "total", kind: "integer" }] },
  { id: "meta.observations-dropped-missing", expression: /^(\d+) observation\(s\) dropped due to missing values$/, placeholders: [{ name: "count", kind: "integer" }] },
  { id: "timeseries.ets.frequency-too-high", expression: /^Seasonal models are not supported for data with frequency greater than (\d+), fitting a non-seasonal model\. Try `stlf\(\)` for seasonal forecasts\.$/, placeholders: [{ name: "count", kind: "integer" }] },
  { id: "htest.mcreg.resampling-x-identical", expression: /^Resampling ([A-Za-z][A-Za-z0-9]*) regression: all x coordinates in subsample identical - regression coefficients undetermined!$/, placeholders: [{ name: "method", kind: "identifier" }] },
  { id: "htest.mcreg.resampling-x-or-y-identical", expression: /^Resampling ([A-Za-z][A-Za-z0-9]*) regression: x or y coordinates of all data points in subsample identical - regression coefficients undetermined!$/, placeholders: [{ name: "method", kind: "identifier" }] },
  { id: "multivariate.lda.empty-group", expression: /^group ([^‘’]+) is empty$/, placeholders: [{ name: "group", kind: "identifier" }] },
  { id: "models.aov-ez.singular-error-ssp", expression: /^The error SSP matrix of (.+) is (.+) \(or at the rounding level of the data\): no sphericity corrections \(the p-values are uncorrected\)$/, placeholders: [{ name: "term", kind: "text" }, { name: "value", kind: "numeric-text" }] },
  { id: "linalg.kappa.norm-fallback", expression: /^norm="([^"]+)" not available here; using norm="1"$/, placeholders: [{ name: "norm", kind: "identifier" }] },
  { id: "descriptive.medpolish.nonconvergence-iterations", expression: /^medpolish\(\) did not converge in (\d+) iterations$/, placeholders: [{ name: "count", kind: "integer" }] },
  { id: "multivariate.cmdscale.insufficient-positive-eigenvalues", expression: /^only (\d+) of the first (\d+) eigenvalues are > (\d+)$/, placeholders: [{ name: "count", kind: "integer" }, { name: "total", kind: "integer" }, { name: "value", kind: "integer" }] },
  { id: "meta.discomb.components-not-identifiable", expression: /^The following components are not uniquely identifiable: (.+)$/, placeholders: [{ name: "names", kind: "list" }] },
  { id: "numerics.integrate.not-converged-iterations", expression: /^_NOT_ converged in (\d+) iterations$/, placeholders: [{ name: "count", kind: "integer" }] },
  { id: "distributions.multivariate.corr-and-sigma", expression: /^both '([^']+)' and '([^']+)' specified: ignoring '([^']+)'$/, placeholders: [{ name: "first", kind: "identifier" }, { name: "second", kind: "identifier" }, { name: "ignored", kind: "identifier" }] },
  { id: "htest.polyserial.y-fewer-than-two-levels", expression: /^y has fewer than (\d+) levels$/, placeholders: [{ name: "count", kind: "integer" }] },
  { id: "multivariate.princomp.x-and-covmat", expression: /^both '([^']+)' and '([^']+)' were supplied: '([^']+)' will be ignored$/, placeholders: [{ name: "first", kind: "identifier" }, { name: "second", kind: "identifier" }, { name: "ignored", kind: "identifier" }] },
  { id: "models.rlm.minimum-c", expression: /^'([^']+)' must be at least (.+) and has been ignored$/, placeholders: [{ name: "argument", kind: "identifier" }, { name: "value", kind: "numeric-text" }] },
  { id: "meta.rma-glmm.model-not-relevant", expression: /^Argument '([^']+)' not relevant for this outcome measure\.$/, placeholders: [{ name: "argument", kind: "identifier" }] },
  { id: "meta.rma-glmm.experimental-measure", expression: /^The use of this '([^']+)' is experimental - treat results with caution\.$/, placeholders: [{ name: "measure", kind: "identifier" }] },
  { id: "meta.rma.mv.v-not-positive-definite", expression: /^'([^']+)' appears to be not positive definite\.$/, placeholders: [{ name: "matrix", kind: "identifier" }] },
  { id: "timeseries.structts.optim-convergence-problem", expression: /^possible convergence problem: '([^']+)' gave code = (\d+) and message ‘(.+)’$/, placeholders: [{ name: "method", kind: "identifier" }, { name: "code", kind: "integer" }, { name: "message", kind: "text" }] },
  { id: "numerics.integrate.not-converged-one-iteration", expression: /^_NOT_ converged in (\d+) iteration$/, placeholders: [{ name: "count", kind: "integer" }] },
  { id: "descriptive.medpolish.nonconvergence-one-iteration", expression: /^medpolish\(\) did not converge in (\d+) iteration$/, placeholders: [{ name: "count", kind: "integer" }] },
  { id: "timeseries.nsdiffs.frequency-too-low", expression: /^Seasonality is not supported for data with frequency less than (\d+), ignoring it\.$/, placeholders: [{ name: "count", kind: "integer" }] },
  { id: "smoothing.spline.endpoint-y-mismatch", expression: /^(spline|splinefun): first and last y values differ - using y\[(\d+L?)\] for both$/, placeholders: [{ name: "function", kind: "identifier" }, { name: "index", kind: "text" }] },
  { id: "meta.escalc.large-smd", expression: /^One or more SMD values are unusually large \(i\.e\., abs\(yi\) > (.+)\)\.\nMaybe SEs were used in place of SDs to compute them\?$/, placeholders: [{ name: "value", kind: "numeric-text" }] },
  { id: "smoothing.supsmu.nonfinite-observations-deleted", expression: /^(\d+) observations with NAs, NaNs and\/or Infs deleted$/, placeholders: [{ name: "count", kind: "integer" }] },
  { id: "timeseries.nsdiffs.test-failed", expression: /^The chosen seasonal unit root test encountered an error when testing for the (first|second|third|\d+th) difference\.\nFrom ([\w.]+)\(\): ([\s\S]+)\n(\d+) seasonal differences will be used\. Consider using a different unit root test\.$/, placeholders: [{ name: "nth", kind: "text" }, { name: "function", kind: "identifier" }, { name: "message", kind: "text" }, { name: "count", kind: "integer" }] },
  { id: "models.mixed.levels-not-below-observations", expression: /^number of levels of each grouping factor must be < number of observations \(problems: (.+)\)$/, placeholders: [{ name: "names", kind: "list" }] },
  { id: "models.lmer.observations-not-above-random-effects", expression: /^number of observations \(=(\d+)\) <= number of random effects \(=(\d+)\) for term \((.+)\); the random-effects parameters and the residual variance \(or scale parameter\) are probably unidentifiable$/, placeholders: [{ name: "n", kind: "integer" }, { name: "count", kind: "integer" }, { name: "term", kind: "text" }] },
  { id: "models.glmer.observations-below-random-effects", expression: /^number of observations \(=(\d+)\) < number of random effects \(=(\d+)\) for term \((.+)\); the random-effects parameters are probably unidentifiable$/, placeholders: [{ name: "n", kind: "integer" }, { name: "count", kind: "integer" }, { name: "term", kind: "text" }] },
  { id: "models.lmer.observations-not-above-rank-z", expression: /^number of observations \(=(\d+)\) <= rank\(Z\) \(=(\d+)\); the random-effects parameters and the residual variance \(or scale parameter\) are probably unidentifiable$/, placeholders: [{ name: "n", kind: "integer" }, { name: "count", kind: "integer" }] },
  { id: "models.glmer.observations-below-rank-z", expression: /^number of observations \(=(\d+)\) < rank\(Z\) \(=(\d+)\); the random-effects parameters are probably unidentifiable$/, placeholders: [{ name: "n", kind: "integer" }, { name: "count", kind: "integer" }] },
  { id: "models.mixed.rank-deficient-columns", expression: /^fixed-effect model matrix is rank deficient so dropping (\d+) columns \/ coefficients$/, placeholders: [{ name: "count", kind: "integer" }] },
  { id: "models.lmer.negative-eigenvalues", expression: /^Model failed to converge with (\d+) negative eigenvalues: (.+)$/, placeholders: [{ name: "count", kind: "integer" }, { name: "message", kind: "text" }] },
  { id: "models.lmer.negative-eigenvalue", expression: /^Model failed to converge with (\d+) negative eigenvalue: (.+)$/, placeholders: [{ name: "count", kind: "integer" }, { name: "message", kind: "text" }] },
  // (thetaf: "1 missing value deleted", "2 missing values deleted", R's words for the values its ets skips; 1.47.0)
  { id: "timeseries.thetaf.missing-values-deleted", expression: /^(\d+) missing values? deleted$/, placeholders: [{ name: "count", kind: "integer" }] },
  { id: "descriptive.cusum.missing-statistic", expression: /^the statistic of point (\d+) is missing: the cumulative sums from that point on are NaN and cannot signal$/, placeholders: [{ name: "count", kind: "integer" }] },
  { id: "descriptive.ewma.missing-statistic", expression: /^the statistic of point (\d+) is missing: the smoothed values from that point on are NaN and cannot signal$/, placeholders: [{ name: "count", kind: "integer" }] },
  { id: "models.clm.profile-upper-limit-not-followed", expression: /^the profile of (.+) could not be followed to the upper limit$/, placeholders: [{ name: "term", kind: "identifier" }] },
  { id: "models.clm.profile-lower-limit-not-followed", expression: /^the profile of (.+) could not be followed to the lower limit$/, placeholders: [{ name: "term", kind: "identifier" }] },
  { id: "models.clm.profile-upper-limit-jump", expression: /^the profile of (.+) jumps at the upper limit$/, placeholders: [{ name: "term", kind: "identifier" }] },
  { id: "models.clm.profile-lower-limit-jump", expression: /^the profile of (.+) jumps at the lower limit$/, placeholders: [{ name: "term", kind: "identifier" }] },
  { id: "models.rq.columns-alike", expression: /^the columns of the design cannot be told apart in double precision: no standard errors or limits$/, placeholders: [] },
  { id: "models.clmm.design-rank-deficient", expression: /^design is column rank deficient so dropping (\d+) coefs$/, placeholders: [{ name: "count", kind: "integer" }] },
  { id: "models.clmm.standard-errors-unreliable", expression: /^(.+): the standard errors cannot be relied on \(convergence code 1; a variance near 0, a model that the data do not identify, or separated data\)$/, placeholders: [{ name: "message", kind: "text" }] },
  { id: "models.design.duplicate-column-name", expression: /^(\d+) columns of the model matrix have the name '(.+)' \(a level of a factor and a variable\?\): the later one is called (.+)$/, placeholders: [{ name: "count", kind: "integer" }, { name: "column", kind: "identifier" }, { name: "values", kind: "list" }] },
  { id: "models.design.duplicate-column-names", expression: /^(\d+) columns of the model matrix have the name '(.+)' \(a level of a factor and a variable\?\): the later ones are called (.+)$/, placeholders: [{ name: "count", kind: "integer" }, { name: "column", kind: "identifier" }, { name: "values", kind: "list" }] },
  { id: "multivariate.naive-bayes.no-standard-deviation", expression: /^class (.+) has fewer than two values of '(.+)', so no standard deviation: its density is not known and it is not predicted$/, placeholders: [{ name: "classes", kind: "list" }, { name: "variable", kind: "identifier" }] },
  { id: "timeseries.arima.no-standard-error", expression: /^no standard error for (.+): the likelihood is not curved downwards at the estimates$/, placeholders: [{ name: "names", kind: "list" }] },
  { id: "timeseries.box-cox.negative-values-missing", expression: /^(\d+) negative values have no Box-Cox transform with this 'lambda' and are treated as missing$/, placeholders: [{ name: "count", kind: "integer" }] },
];

export function warningPatternMatchCountForTest(message: string): number {
  return warningPatterns.filter((pattern) => pattern.expression.test(message)).length;
}

export function warningPatternMatchIdForTest(message: string): string | null {
  const matches = warningPatterns.filter((pattern) => pattern.expression.test(message));
  return matches.length === 1 ? matches[0]!.id : null;
}

export function warningPatternCaptureCountForTest(message: string): number {
  const matches = warningPatterns.filter((pattern) => pattern.expression.test(message));
  if (matches.length !== 1) return -1;
  return (matches[0]!.expression.exec(message)?.length ?? 0) - 1;
}

function translatePatternWithPatterns(
  message: string,
  dictionary: Readonly<Record<string, string>> | undefined,
  patterns: readonly WarningPattern[],
): string {
  if (dictionary === undefined) return message;
  const exactId = warningIds.get(message);
  if (exactId !== undefined) return dictionary[exactId] ?? message;
  const matches = patterns.filter((pattern) => pattern.expression.test(message));
  if (matches.length !== 1) return message;
  const pattern = matches[0]!;
  const match = pattern.expression.exec(message);
  if (match === null) return message;
  let translated = dictionary[pattern.id];
  if (translated === undefined) return message;
  // (filled in one pass, so that a value is never scanned for a later placeholder: a column named "a{lines}"; and a
  // wrapper whose inner warning is not translated is left unchanged as a whole, as an unknown message: "2 warning(s):
  // <an uncatalogued message>" was half translated; 1.47.0's review)
  const values = new Map<string, string>();
  for (let i = 0; i < pattern.placeholders.length; i++) {
    const placeholder = pattern.placeholders[i]!;
    const value = match[i + 1]!;
    if (placeholder.kind === "integer" && !/^[+-]?\d+$/.test(value)) return message;
    if (placeholder.kind === "numeric-text" && !/^[ \t]*[+-]?(?:(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?|Inf(?:inity)?|NaN)[ \t]*$/.test(value)) return message;
    if ((placeholder.kind === "identifier" || placeholder.kind === "cell-location" || placeholder.kind === "list" || placeholder.kind === "encoding" || placeholder.kind === "warning") && value.length === 0) return message;
    const replacement = placeholder.kind === "warning" ? translatePatternWithPatterns(value, dictionary, patterns) : value;
    // (the wrappers only: the rounding note inside the Fisher warning is numbers, kept as they are)
    if ((pattern.id === "models.warning.prefixed" || pattern.id === "models.warning.counted") && placeholder.kind === "warning" && replacement === value) return message;
    values.set(placeholder.name, replacement);
  }
  return translated.replace(/\{([A-Za-z][A-Za-z0-9_]*)\}/g, (whole, name: string) => values.get(name) ?? whole);
}

function translatePattern(message: string, dictionary: Readonly<Record<string, string>> | undefined): string {
  return translatePatternWithPatterns(message, dictionary, warningPatterns);
}

export function translatePatternForTest(
  message: string,
  dictionary: Readonly<Record<string, string>> | undefined,
  patterns: readonly WarningPattern[],
): string {
  return translatePatternWithPatterns(message, dictionary, patterns);
}

/**
 * Translates a complete warning from the built-in catalogue. Unknown or ambiguous text is returned unchanged.
 * The warning passed to this function is not modified in the result or in the warning handler.
 *
 * @param message The original English warning.
 * @param locale The locale whose translation is requested. Defaults to English.
 * @returns The translated warning, or the original message when it is not catalogued.
 * @category Output
 */
export function translateWarning(message: string, locale?: FormatLocale): string {
  if (typeof message !== "string" || message.length === 0) return message;
  const dictionary = dictionaries[locale?.tag ?? "en"];
  const id = warningIds.get(message);
  if (id !== undefined) return dictionary?.[id] ?? message;
  return translatePattern(message, dictionary);
}
