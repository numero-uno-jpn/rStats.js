# 1.46.0 (b) dataUsage: how R counts the observations used and left out, from public outputs only (nobs, df,
# naprint, the statistics on the complete cases). Clean room: no source, no body() or printing of functions.
suppressPackageStartupMessages({
  library(survival)
  library(metafor)
  library(lme4)
  library(PMCMRplus)
})
show <- function(...) cat(..., "\n")
caught <- function(expr) {
  ws <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(w) { ws <<- c(ws, conditionMessage(w)); invokeRestart("muffleWarning") })
  list(value = v, warnings = ws)
}

d <- data.frame(y = c(1.2, 2.3, NA, 4.1, 5.0, 6.2, 7.7, 8.1, 9.9, 10.4),
                x = c(1, 2, 3, NA, 5, 6, 7, 8, 9, 10),
                w = c(1, 0, 1, 1, NA, 2, 0, 1, 1, 1))

# 1. lm with weights 0 and NA (rows 3 y, 4 x, 5 w missing; rows 2 and 7 weight 0)
f <- lm(y ~ x, d, weights = w)
show("1 lm nobs:", nobs(f), "df.residual:", df.residual(f), "naprint:", naprint(f$na.action),
     "omitted:", as.integer(f$na.action), "n residuals:", length(residuals(f)), "n fitted:", length(fitted(f)))
fe <- lm(y ~ x, d, weights = w, na.action = na.exclude)
show("1 lm exclude naprint:", naprint(fe$na.action), "n residuals:", length(residuals(fe)), "class:", class(fe$na.action))

# 2. glm with weights 0 and NA
g <- glm(y ~ x, data = d, weights = w)
show("2 glm gaussian nobs:", nobs(g), "df.residual:", df.residual(g), "df.null:", g$df.null, "omitted:", as.integer(g$na.action))
d$yc <- round(d$y)
gp <- caught(glm(yc ~ x, family = poisson, data = d, weights = w))
show("2 glm poisson nobs:", nobs(gp$value), "df.residual:", df.residual(gp$value), "df.null:", gp$value$df.null)

# 3. nls with a weight 0 (rows kept in the residuals, D1447)
nd <- data.frame(x = 1:8, y = c(2.1, 3.9, 6.2, 7.8, 10.1, 12.2, 13.8, 16.1), w = c(1, 1, 0, 1, 1, 1, 1, 1))
nf <- nls(y ~ a * x + b, nd, start = list(a = 1, b = 0), weights = w)
show("3 nls nobs:", nobs(nf), "df.residual:", df.residual(nf), "n residuals:", length(residuals(nf)))

# 4. paired t-test: pairs with a missing value left out (df = complete pairs - 1)
a <- c(1, 2, NA, 4, 5, 6, 7.5)
b <- c(2, NA, 3, 5, 7, 6.5, NA)
show("4 paired t df:", t.test(a, b, paired = TRUE)$parameter, "two-sample df (var.equal):", t.test(a, b, var.equal = TRUE)$parameter)

# 5. cor.test: complete pairs (df = n - 2)
show("5 cor.test df:", cor.test(a, b)$parameter)

# 6. Friedman and Quade: blocks with a missing value left out
m <- matrix(c(1, 2, 3, 2, 3, 1, NA, 1, 2, 3, 1, 2, 2, 1, 3, 1, 3, 2.5), ncol = 3, byrow = TRUE)
cc <- m[complete.cases(m), ]
show("6 friedman matrix:", friedman.test(m)$statistic, "complete rows:", friedman.test(cc)$statistic)
show("6 quade matrix:", quade.test(m)$statistic, "complete rows:", quade.test(cc)$statistic)
yv <- as.vector(t(m)); gv <- rep(1:3, 6); bv <- rep(1:6, each = 3)
show("6 friedman long:", friedman.test(yv, gv, bv)$statistic)
bv2 <- bv; bv2[5] <- NA
stat <- function(r) if (is.list(r$value)) r$value$statistic else r$value
show("6 friedman long, NA block label in row 5:", stat(caught(friedman.test(yv, gv, bv2))))
show("6 quade drop NA cells only (blocks of 2):", stat(caught(quade.test(yv[!is.na(yv)], gv[!is.na(yv)], bv[!is.na(yv)]))))
yv3 <- yv; yv3[7] <- 1   # the block of the NA now complete
show("6 friedman long, block 3 complete, block label NA in row 5:", stat(caught(friedman.test(yv3, gv, bv2))),
     "drop block 2:", friedman.test(m[-2, ][complete.cases(m[-2, ]), ])$statistic)

# 7. formula tests: complete cases of the formula's variables
td <- data.frame(v = c(1.1, 2.2, NA, 4.4, 5.5, 6.6, 7.7, 8.8, 3.3, 9.1),
                 g = c("a", "a", "b", NA, "b", "b", "a", "c", "c", "a"))
k <- kruskal.test(v ~ g, td)
show("7 kruskal formula statistic:", k$statistic, "df:", k$parameter,
     "complete:", kruskal.test(v ~ g, td[complete.cases(td), ])$statistic)
td$f <- factor(td$g, levels = c("a", "b"))
show("7 t.test formula, f with c not a level (omit): df", t.test(v ~ f, td, var.equal = TRUE)$parameter)
show("7 t.test formula na.fail:", caught(t.test(v ~ f, td, na.action = na.fail))$value)
td2 <- td[!is.na(td$v) & !is.na(td$g), ]
show("7 t.test formula na.fail, only not-a-level rows:", caught(t.test(v ~ f, td2, na.action = na.fail))$value)
show("7 lm na.fail, only not-a-level rows:", caught(lm(v ~ f, td2, na.action = na.fail))$value)
show("7 kruskal na.fail, only not-a-level rows:", caught(kruskal.test(v ~ f, td2, na.action = na.fail))$value)

# 8. chisq.test of two factors: complete cases
cx <- c("u", "v", "u", NA, "v", "u", "v", "v", "u", "u")
cy <- c("p", "q", NA, "p", "q", "q", "p", "q", "p", NA)
show("8 chisq x, y sum(observed):", sum(caught(chisq.test(cx, cy))$value$observed))

# 9. meta-analysis: studies with a missing estimate, variance or moderator
md <- data.frame(yi = c(0.1, 0.3, NA, 0.2, 0.5, 0.4), vi = c(0.01, 0.02, 0.03, NA, 0.02, 0.05), mod = c(1, NA, 3, 4, 5, 6))
r1 <- caught(rma(yi, vi, data = md))
show("9 rma k:", r1$value$k, "k.all:", r1$value$k.all, "warnings:", r1$warnings)
r2 <- caught(rma(yi, vi, mods = ~ mod, data = md))
show("9 rma mods k:", r2$value$k, "k.all:", r2$value$k.all, "warnings:", r2$warnings)

# 10. counting process: rows and subjects
cp <- data.frame(id = c(1, 1, 2, 2, 3, 3, 4, 5, 6), start = c(0, 5, 0, 4, 0, 3, 0, 0, 0),
                 stop = c(5, 9, 4, 8, 3, 7, 6, 5, 4), ev = c(0, 1, 0, 1, 0, 0, 1, 1, 0),
                 x = c(1, 1.5, 2, NA, 3, 3.5, NA, 5, 2.5))
fc <- coxph(Surv(start, stop, ev) ~ x, cp, id = id)
show("10 coxph n:", fc$n, "nevent:", fc$nevent, "n.id:", if (is.null(fc$n.id)) "none" else fc$n.id, "nobs:", nobs(fc),
     "omitted:", as.integer(fc$na.action))
sf <- survfit(Surv(start, stop, ev) ~ 1, cp, id = id)
show("10 survfit n:", sf$n, "n.id:", if (is.null(sf$n.id)) "none" else sf$n.id)

# 11. lmer: rows and groups after missing values (group z has only missing responses)
ld <- data.frame(y = c(1, 2.2, 3.1, 2.4, 5.2, 4.1, 6.3, NA, NA, 7.2, 8.4, 6.6),
                 x = c(1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, NA),
                 g = c("p", "p", "p", "q", "q", "q", "r", "z", "z", "r", "s", "s"))
fl <- caught(lmer(y ~ x + (1 | g), ld))
show("11 lmer nobs:", nobs(fl$value), "ngrps:", ngrps(fl$value), "omitted:", as.integer(attr(model.frame(fl$value), "na.action")))

# 12. Wilcoxon signed rank: zero differences (left out of the ranks; n shown by the statistic's range)
wa <- c(1, 2, 3, 4, 5, 6, 7, 8)
wb <- c(1, 1, 3.5, 4, 3, 7, 5, 6)
show("12 wilcox paired V:", caught(wilcox.test(wa, wb, paired = TRUE, exact = FALSE))$value$statistic)
