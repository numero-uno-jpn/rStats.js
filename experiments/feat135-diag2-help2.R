# 1.35.0 diagnosis, agreement and power, part 2: the help pages of mcr's regression methods (printed as text; no source)
suppressPackageStartupMessages(library(mcr))
for (tp in c("mcreg", "mc.linreg", "mc.wlinreg", "mc.PBequi", "mc.paba.LargeData", "mc.paba", "mcr-package"))
  print(help(tp, package = "mcr", help_type = "text"))
