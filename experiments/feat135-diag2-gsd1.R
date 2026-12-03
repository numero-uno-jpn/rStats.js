# 1.35.0 diagnosis, agreement and power, part 2 (experiments/feat135-diag2-log.md): clinfun's group sequential designs,
# the help page and the output of each form (no source).
suppressPackageStartupMessages(library(clinfun))
print(help("gsdesign", package = "clinfun", help_type = "text"))
p <- function(...) cat(..., "\n")
f <- function(v) paste(sprintf("%.17g", v), collapse = " ")
show <- function(lab, r) { p("==", lab, class(r)); for (nm in names(r)) p(nm, if (is.numeric(r[[nm]])) f(r[[nm]]) else paste(r[[nm]], collapse = " | ")) }
show("binomial", gsdesign.binomial(ifrac = c(0.5, 1), pC = 0.3, pE = 0.5))
show("binomial r", gsdesign.binomial(ifrac = c(1/3, 2/3, 1), pC = 0.3, pE = 0.5, r = 2, sig.level = 0.025, alternative = "one.sided"))
show("binomial pooled", gsdesign.binomial(ifrac = c(0.5, 1), pC = 0.3, pE = 0.5, pooled.variance = TRUE))
show("binomial delta.eb", gsdesign.binomial(ifrac = c(0.5, 0.75, 1), pC = 0.3, pE = 0.5, delta.eb = 0.5, delta.fb = 0.5))
show("normal", gsdesign.normal(ifrac = c(0.5, 1), delta = 0.5))
show("normal sd", gsdesign.normal(ifrac = c(0.25, 0.5, 0.75, 1), delta = 1, sd = 2, power = 0.9, delta.eb = 0))
show("survival", gsdesign.survival(ifrac = c(0.5, 1), haz.ratio = 1.5))
show("survival r", gsdesign.survival(ifrac = c(0.4, 0.7, 1), haz.ratio = 0.7, r = 2, alternative = "one.sided", sig.level = 0.025))
