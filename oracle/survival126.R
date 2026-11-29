# issue: 576
# oracle-platform: amd64
# oracle-memory: 2048m
# Public outputs of coxme 2.2.22, bdsmatrix 1.3.7, survival and emmeans (R 4.6.2) for test/fixtures/survival126.json
# (1.26.0): the cases of experiments/survival126-coxme1.R ... -tt1.R (experiments 1-7 of
# experiments/survival126-log.md), whose behaviour they fix. Each is a copy of its experiment
# (oracle/_survival126-*.R, checked with scripts/r-experiment-check.mjs as the experiments), run in the global
# environment (cleared between the copies) with its final cat() replaced, so that the fixture holds exactly the values
# of the experiments; the data sets they use come with them.
library(jsonlite)
suppressPackageStartupMessages({ library(coxme); library(survival); library(emmeans) })
fixture <- list(R = R.version.string, arch = R.version$arch, coxme = as.character(packageVersion("coxme")),
  survival = as.character(packageVersion("survival")), emmeans = as.character(packageVersion("emmeans")))
for (nm in c("coxme1", "coxme2", "coxme3", "coxme4", "frailty1", "split1", "tt1")) {
  assign("cat", function(...) invisible(NULL), envir = globalenv())
  sys.source(file.path("/oracle", paste0("_survival126-", nm, ".R")), envir = globalenv())
  fixture[[nm]] <- get("out", envir = globalenv())
  rm(list = setdiff(ls(globalenv()), c("fixture", "nm")), envir = globalenv())
}
df <- function(d) lapply(d, function(v) if (is.factor(v)) as.character(v) else v)
lung2 <- subset(lung, !is.na(inst) & !is.na(ph.ecog)); lung2$age10 <- (lung2$age - 60) / 10
fixture$data <- list(rats = df(rats), eortc = df(eortc), cgd = df(cgd), lung2 = df(lung2), veteran = df(veteran),
  heart = df(heart), lungK = df(subset(lung, !is.na(ph.karno))), lung = df(lung))
writeLines(toJSON(fixture, auto_unbox = TRUE, digits = I(17), null = "null", na = "null"), "/out/survival126.json")
