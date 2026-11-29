# issue: 575
# oracle-platform: amd64
# Public outputs of ordinal 2026.7.26 and emmeans 2.0.4 (R 4.6.2) for test/fixtures/ordinal125b.json (1.25.0): the
# cases of experiments/ordinal125-emm2.R (experiment 9 of experiments/ordinal125-log.md: non-estimable grid rows of a
# clm fit, joint_tests), run from its copy oracle/_ordinal125-emm2.R with its final cat() replaced.
library(jsonlite)
assign("cat", function(...) invisible(NULL), envir = globalenv())
sys.source("/oracle/_ordinal125-emm2.R", envir = globalenv())
fixture <- list(R = R.version.string, arch = R.version$arch, emm2 = out)
rm(cat, envir = globalenv())
writeLines(toJSON(fixture, auto_unbox = TRUE, digits = I(17), null = "null", na = "string"), "/out/ordinal125b.json")
