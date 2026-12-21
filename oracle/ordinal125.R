# issue: 575
# oracle-platform: amd64
# Public outputs of ordinal 2026.7.26 and emmeans 2.0.4 (R 4.6.2) for test/fixtures/ordinal125.json (1.25.0): the
# cases of experiments/ordinal125-clm1.R, -clm2.R, -clm3.R, -clmm1.R, -clmm2.R, -clmm3.R and -emm1.R (experiments 1-7
# of experiments/ordinal125-log.md), whose behaviour they fix. Each is a copy of its experiment (oracle/_ordinal125-*.R,
# checked with scripts/r-experiment-check.mjs as the experiments), run in its own environment with its final cat()
# replaced, so that the fixture holds exactly the values of the experiments; the data sets (wine, housing, soup) and
# the generated columns of the experiments (clm2's x, clm3's z) come with them.
library(jsonlite)
suppressPackageStartupMessages({ library(ordinal); library(MASS) })
fixture <- list(R = R.version.string, arch = R.version$arch)
# (in the global environment, cleared between the copies: anova.clmm re-evaluates the models' calls there and fails
# with "Unable to evaluate models" in an environment of sys.source's own)
for (nm in c("clm1", "clm2", "clm3", "clmm1", "clmm2", "clmm3", "emm1")) {
  assign("cat", function(...) invisible(NULL), envir = globalenv())
  sys.source(file.path("/oracle", paste0("_ordinal125-", nm, ".R")), envir = globalenv())
  fixture[[nm]] <- get("out", envir = globalenv())
  if (nm == "clm2") fixture$clm2data <- list(keep = setdiff(seq_len(72), c(3, 7, 20, 33, 34, 50)), x = get("wu", envir = globalenv())$x)
  if (nm == "clm3") fixture$clm3data <- list(z = get("wz", envir = globalenv())$z)
  rm(list = setdiff(ls(globalenv()), c("fixture", "nm")), envir = globalenv())
}
df <- function(d) lapply(d, function(v) if (is.factor(v)) as.character(v) else v)
lv <- function(d) Filter(Negate(is.null), lapply(d, function(v) if (is.factor(v)) levels(v) else NULL))
fixture$data <- list(wine = df(wine), wineLevels = lv(wine), housing = df(housing), housingLevels = lv(housing))
writeLines(toJSON(fixture, auto_unbox = TRUE, digits = I(17), null = "null", na = "string"), "/out/ordinal125.json")
