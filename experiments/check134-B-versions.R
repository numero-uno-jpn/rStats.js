# 1.34.0 check, group B: the versions of R, the BLAS/LAPACK and the packages the oracles load, printed in the image
# before and after its rebuild (log: experiments/check134-B-log.md)
pk <- c("jsonlite", "Rmpfr", "gmp", "MASS", "Matrix", "extraDistr", "e1071", "DescTools", "pracma", "deSolve",
  "numDeriv", "BSDA", "lawstat", "car", "afex", "lme4", "effectsize", "pwr", "PMCMRplus", "dunn.test", "multcomp",
  "mvtnorm", "clinfun", "nortest", "irr", "psych", "GPArotation", "polycor", "expm", "survival", "exact2x2", "Exact",
  "epitools", "coin", "epiR", "equivalence", "pROC", "BlandAltmanLeh", "mcr", "TOSTER", "survRM2", "cmprsk",
  "powerSurvEpi", "metafor", "metadat", "quantreg", "geepack", "glmnet", "outliers", "ca", "Matching", "cobalt",
  "tableone", "survey", "WeightIt", "CBPS", "sandwich", "mediation", "interactions", "jtools", "lmtest", "AER",
  "betareg", "qcc", "BradleyTerry2", "qvcalc", "timeROC", "survivalROC", "timereg", "pec", "forecast", "tseries",
  "urca", "meta", "netmeta", "emmeans", "estimability", "pbkrtest", "lmerTest", "ordinal", "ucminf", "coxme",
  "bdsmatrix", "BiasedUrn", "tidyr", "tidyselect", "nnet", "SparseM", "MatrixModels", "Formula")
ver <- vapply(pk, function(p) tryCatch(as.character(packageVersion(p)), error = function(e) "(not installed)"), "")
cat(R.version.string, R.version$arch, "\n")
cat("BLAS:", extSoftVersion()[["BLAS"]], "\n")
cat("LAPACK:", La_version(), "\n")
cat(sprintf("%s %s\n", pk, ver), sep = "")
