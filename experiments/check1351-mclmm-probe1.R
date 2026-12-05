# 1.35.1 P3 clmm probe 1: ordinal's anova of two clmm fits, "Unable to evaluate models.": which form of the calls it
# accepts (formulas written out, formulas in global variables, a model without fixed effects). Public calls only.
suppressPackageStartupMessages(library(ordinal))
set.seed(3)
GD <- data.frame(S = rep(sprintf("s%02d", 1:8), each = 6), x = round(rnorm(48), 3))
GD$r <- factor(paste0("c", findInterval(GD$x + rep(rnorm(8), each = 6) + rlogis(48), c(-1, 1)) + 1))
try1 <- function(label, e) cat(label, ":", tryCatch({ a <- e; paste(round(a[["LR.stat"]], 6), collapse = " ") }, error = function(err) paste("error", conditionMessage(err))), "\n")
try1("written out, 1 vs x", anova(clmm(r ~ 1 + (1 | S), data = GD), clmm(r ~ x + (1 | S), data = GD)))
try1("written out, (1 | S) alone vs x", anova(clmm(r ~ (1 | S), data = GD), clmm(r ~ x + (1 | S), data = GD)))
GFM0 <- r ~ 1 + (1 | S); GFM <- r ~ x + (1 | S)
try1("global formulas", anova(clmm(GFM0, data = GD), clmm(GFM, data = GD)))
m0 <- clmm(GFM0, data = GD); m1 <- clmm(GFM, data = GD)
try1("global formulas, fits named", anova(m0, m1))
GLK <- "probit"
try1("global link", anova(clmm(GFM0, data = GD, link = GLK), clmm(GFM, data = GD, link = GLK)))
try1("clm vs clmm", anova(clm(r ~ x, data = GD), clmm(GFM, data = GD)))
# inside a function, the fits local
inner <- function() { a0 <- clmm(GFM0, data = GD); a1 <- clmm(GFM, data = GD); anova(a0, a1) }
try1("inside a function", inner())
inner2 <- function() { a0 <- clmm(GFM0, data = GD, control = clmm.control(gradTol = 1e-10)); a1 <- clmm(GFM, data = GD, control = clmm.control(gradTol = 1e-10)); anova(a0, a1) }
try1("inside a function, control", inner2())
TIGHT <- clmm.control(gradTol = 1e-10)
inner3 <- function() { a0 <- clmm(GFM0, data = GD, control = TIGHT); a1 <- clmm(GFM, data = GD, control = TIGHT); anova(a0, a1) }
try1("inside a function, global control", inner3())
# inside a function, the fits in global variables, with the control
inner4 <- function() { GM0 <<- clmm(GFM0, data = GD, control = TIGHT); GM1 <<- clmm(GFM, data = GD, control = TIGHT); anova(GM0, GM1) }
try1("inside a function, the fits global, global control", inner4())
print(rownames(inner4()))
# nAGQ -1, 0, 0.5, 1, -2, 2 on the same fit (R accepts the first three: what does it do with them?)
for (q in c(1, 0.5, 0, -1, 1.7, 2, -2)) {
  r <- tryCatch({ m <- clmm(GFM, data = GD, nAGQ = q, control = TIGHT); sprintf("logLik %.10g sd %.8g nAGQ %s", logLik(m), attr(VarCorr(m)[[1]], "stddev"), format(m$nAGQ)) }, error = function(e) paste("error:", conditionMessage(e)))
  cat("nAGQ", q, ":", r, "\n")
}
