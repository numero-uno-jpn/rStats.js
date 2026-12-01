# 1.33.0: the data sets the ANOVA helpers' experiments use (npk, as data only), for the tests.
suppressPackageStartupMessages(library(jsonlite))
cat(toJSON(list(npk = list(block = as.character(npk$block), N = as.character(npk$N), P = as.character(npk$P), K = as.character(npk$K), yield = npk$yield)), digits = NA))
