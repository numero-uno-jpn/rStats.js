# 1.35.1 P3b (ordinal and multinomial): the usage and arguments of the help pages of MASS's polr, ordinal's clm,
# clm.control, predict.clm, confint.clm, nominal_test and nnet's multinom (printed as text; no source).
suppressPackageStartupMessages({ library(MASS); library(ordinal); library(nnet) })
print(help("polr", package = "MASS", help_type = "text"))
print(help("predict.polr", package = "MASS", help_type = "text"))
print(help("clm", package = "ordinal", help_type = "text"))
print(help("clm.control", package = "ordinal", help_type = "text"))
print(help("predict.clm", package = "ordinal", help_type = "text"))
print(help("confint.clm", package = "ordinal", help_type = "text"))
print(help("nominal_test", package = "ordinal", help_type = "text"))
print(help("multinom", package = "nnet", help_type = "text"))
