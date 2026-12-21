# 1.35.0 diag3: help pages (text) of epiR's sample-size families not yet in rStats.js, and of powerSurvEpi's pilot,
# interaction and stratified functions (no source)
suppressPackageStartupMessages({ library(epiR); library(powerSurvEpi) })
for (tp in c("epi.sscompb", "epi.sscompc", "epi.sssimpleestb", "epi.sssimpleestc", "epi.sscohortc", "epi.sscc", "epi.ssxsectn"))
  print(help(tp, package = "epiR", help_type = "text"))
for (tp in c("power.stratify", "ssize.stratify", "powerEpiInt.default0", "powerEpiInt.default1", "powerEpiInt2", "ssizeEpiInt.default0", "ssizeEpiInt.default1", "ssizeEpiInt2", "powerCT", "ssizeCT", "powerEpi", "ssizeEpi", "numDEpi"))
  print(help(tp, package = "powerSurvEpi", help_type = "text"))
