# 1.35.0 diag3: the help pages of survivalROC, and of epiR's sample-size functions not yet in rStats.js, and of
# powerSurvEpi's functions (printed as text; no source)
suppressPackageStartupMessages({ library(survivalROC); library(epiR); library(powerSurvEpi) })
print(help("survivalROC", package = "survivalROC", help_type = "text"))
print(help("survivalROC.C", package = "survivalROC", help_type = "text"))
print(help(package = "powerSurvEpi", help_type = "text"))
