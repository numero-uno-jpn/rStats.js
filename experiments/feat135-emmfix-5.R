# feat135-emmfix-5.R: emmfix experiment 5. "outer" and "proportional" weights with a nested factor (not a covariate):
# C %in% A (C's levels each with one level of A in the data), B crossed, unbalanced; the means of A and of B, so that
# the margins within the nests (Choice 33, found for nested covariates) can be checked for factors.
library(jsonlite)
library(emmeans)
num <- function(v) I(sprintf("%.17g", as.vector(v)))
A <- rep(c("a1", "a2"), c(10, 8))
C <- c("c1", "c1", "c2", "c2", "c2", "c1", "c2", "c1", "c2", "c2", "c3", "c3", "c4", "c3", "c4", "c4", "c3", "c4")
B <- c("b1", "b2", "b1", "b1", "b2", "b1", "b1", "b2", "b1", "b1", "b2", "b2", "b1", "b2", "b2", "b1", "b2", "b2")
y <- c(5.1, 6.3, 6.9, 7.4, 6.2, 7.0, 8.8, 7.3, 6.1, 8.7, 8.9, 8.0, 9.5, 11.2, 8.6, 10.4, 9.1, 10.9)
d <- data.frame(A, B, C, y, stringsAsFactors = FALSE)
f <- lm(y ~ A + C + B, data = d)
out <- list(R = R.version.string, arch = R.version$arch, emmeans = as.character(packageVersion("emmeans")),
            data = list(A = I(A), B = I(B), C = I(C), y = num(y)))
for (sp in c("A", "B")) for (w in c("outer", "proportional", "cells", "equal")) {
  e <- summary(emmeans(f, sp, weights = w))
  out[[paste(sp, w, sep = "_")]] <- list(emmean = num(e$emmean), SE = num(e$SE))
}
cat(toJSON(out, auto_unbox = TRUE, digits = NA, pretty = TRUE))
