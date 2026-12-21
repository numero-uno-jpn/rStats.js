# 1.44.3 M1: lmerTest's containment in Type II and III (public output only: terms' factors, anova, show_tests)
# Designed inputs: the larger term holds a factor (or numeric) with no main effect of its own, or not.
suppressPackageStartupMessages(library(lmerTest))
n <- 72
i <- seq_len(n)
noise <- function(k) { v <- sin(i * 12.9898 + k * 78.233) * 43758.5453; v - floor(v) - 0.5 }
d <- data.frame(
  g = factor(paste0("g", (i - 1) %/% 9 + 1)),
  h = factor(c("a", "b")[(i %% 2) + 1]),
  f = factor(c("lo", "mid", "hi")[((i %/% 2) %% 3) + 1], levels = c("lo", "mid", "hi")),
  x = round(sin(i * 0.7) * 2 + noise(1), 4),
  z = round(cos(i * 0.3) + noise(2), 4)
)
d$y <- round(1 + 0.5 * d$x - 0.3 * d$z + (d$h == "b") * 0.4 + (d$f == "hi") * 0.6 + 0.3 * d$x * (d$f == "mid") +
  0.2 * d$z * (d$h == "b") + as.integer(d$g) * 0.15 + noise(3) * 1.5, 4)
cat("DATA_BEGIN\n"); write.csv(d, stdout(), row.names = FALSE); cat("DATA_END\n")

forms <- c(
  "y ~ f:x + x", "y ~ x + f:x", "y ~ f + f:x", "y ~ h + h:f", "y ~ h + x + h:x:f", "y ~ h + z + h:x:f",
  "y ~ x * f", "y ~ h * f", "y ~ x + h:x", "y ~ h + h:x", "y ~ x + z + x:z", "y ~ h + f + h:f:x",
  "y ~ h + f + h:x:f", "y ~ x + h:x + f:x", "y ~ h:x:f + h", "y ~ h + z + h:z + h:x:f",
  "y ~ z + h:x:f", "y ~ h:x:f", "y ~ h + h:x:f", "y ~ x + h:x:f", "y ~ h * x + h:x:f", "y ~ h + x:z + h:x:z"
)
for (fm in forms) {
  cat("\n==== ", fm, "\n", sep = "")
  print(attr(terms(as.formula(fm)), "factors"))
  fit <- lmer(as.formula(paste(fm, "+ (1 | g)")), data = d, REML = TRUE)
  for (type in c(2, 3)) {
    a <- anova(fit, type = type)
    cat("-- type", type, "\n")
    print(data.frame(term = rownames(a), NumDF = a$NumDF, F = signif(a[["F value"]], 8)), row.names = FALSE)
    st <- show_tests(a, fractions = FALSE)
    for (nm in names(st)) { cat("  L[", nm, "]\n", sep = ""); print(round(st[[nm]], 6)) }
  }
}
