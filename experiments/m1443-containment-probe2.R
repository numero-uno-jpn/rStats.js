# 1.44.3 M1, held-out check of the rule found from m1443-containment-probe.R (public output only: terms' factors,
# lmerTest's anova and ordinal's anova for clm). Other formulas, a third factor k, no intercept, a matrix variable.
suppressPackageStartupMessages({ library(lmerTest); library(ordinal) })
n <- 96
i <- seq_len(n)
noise <- function(k) { v <- sin(i * 12.9898 + k * 78.233) * 43758.5453; v - floor(v) - 0.5 }
d <- data.frame(
  g = factor(paste0("g", (i - 1) %/% 12 + 1)),
  h = factor(c("a", "b")[(i %% 2) + 1]),
  f = factor(c("lo", "mid", "hi")[((i %/% 2) %% 3) + 1], levels = c("lo", "mid", "hi")),
  k = factor(c("p", "q")[((i %/% 6) %% 2) + 1]),
  x = round(sin(i * 0.7) * 2 + noise(1), 4),
  z = round(cos(i * 0.3) + noise(2), 4)
)
d$y <- round(1 + 0.5 * d$x - 0.3 * d$z + (d$h == "b") * 0.4 + (d$f == "hi") * 0.6 + 0.3 * d$x * (d$f == "mid") +
  0.2 * d$z * (d$h == "b") + 0.3 * (d$k == "q") + as.integer(d$g) * 0.15 + noise(3) * 1.5, 4)
d$o <- cut(d$y, quantile(d$y, c(0, 0.25, 0.5, 0.75, 1)), include.lowest = TRUE, labels = c("A", "B", "C", "D"), ordered_result = TRUE)
cat("DATA_BEGIN\n"); write.csv(d, stdout(), row.names = FALSE); cat("DATA_END\n")

forms <- c(
  "y ~ f + h:f", "y ~ h:f + h:f:x", "y ~ h + f + h:f + h:f:x", "y ~ h * f + x + h:f:x", "y ~ x:z + h:x:z",
  "y ~ x + x:z", "y ~ x + z + h:x:z", "y ~ f + h + x:z", "y ~ h + f + x:z + h:x:z", "y ~ f + x + h:x",
  "y ~ 0 + h + h:x:f", "y ~ 0 + x + f:x", "y ~ 0 + f + f:x", "y ~ h + f:x + h:f:x", "y ~ h * f * x",
  "y ~ h + h:f + h:f:x", "y ~ h + k + h:k:f", "y ~ h * k + f:x", "y ~ k + h:k + h:k:x", "y ~ h + h:poly(x, 2)",
  "y ~ poly(x, 2) + h:poly(x, 2)", "y ~ x + h:k:x + f", "y ~ z + x:z + h:x", "y ~ h + k + f + h:k:f:x"
)
for (fm in forms) {
  cat("\n==== ", fm, "\n", sep = "")
  print(attr(terms(as.formula(fm)), "factors"))
  fit <- lmer(as.formula(paste(fm, "+ (1 | g)")), data = d, REML = TRUE)
  for (type in c(2, 3)) {
    a <- anova(fit, type = type)
    cat("-- type", type, "\n")
    print(data.frame(term = rownames(a), NumDF = a$NumDF, F = signif(a[["F value"]], 8)), row.names = FALSE)
  }
}
cforms <- c("o ~ f:x + x", "o ~ h + h:f", "o ~ h + x + h:x:f", "o ~ h + x:z + h:x:z", "o ~ h * x + h:x:f", "o ~ h + h:x:f")
for (fm in cforms) {
  cat("\n#### ", fm, "\n", sep = "")
  fit <- clm(as.formula(fm), data = d)
  for (type in c(2, 3)) {
    a <- anova(fit, type = type)
    cat("-- type", type, "\n")
    print(data.frame(term = rownames(a), Df = a$Df, Chisq = signif(a$Chisq, 8)), row.names = FALSE)
  }
}
