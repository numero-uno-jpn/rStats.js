# 1.44.4: the nine findings held over from the GLM reviews of 1.44.3 (experiments/review1443-glm-triage.md),
# designed inputs, public calls only (clean room). One section per finding.
p17 <- function(v) paste(sprintf("%.17g", v), collapse = " ")
say <- function(tag, v) cat(tag, ":", if (is.numeric(v)) p17(v) else paste(v, collapse = " "), "\n")
catchw <- function(expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(m) { w <<- c(w, conditionMessage(m)); invokeRestart("muffleWarning") })
  list(value = v, warnings = unique(w), nw = length(w))
}

cat("== smoothing G4, probe 2: kind 3 at n = 3 (is the left end read against an unset value?)\n")
for (x in list(c(105, 101, 101), c(5, 2, 2), c(2, 2, 5), c(1, 5, 1), c(5, 1, 5), c(-5, 1, 1), c(1, 1, -5), c(3, 2, 1), c(1, 2, 3), c(0, 1, 1))) {
  s <- smooth(x, kind = "3")
  say(paste0("smooth(", paste(x, collapse = ","), ", 3)"), c(as.numeric(s), attr(s, "iter")))
  s <- smooth(x, kind = "3", twiceit = TRUE)
  say("  twiceit", as.numeric(s))
}

library(ca)
tab4 <- matrix(c(20, 5, 3, 4, 4, 18, 6, 2, 2, 7, 25, 3, 6, 1, 4, 19), 4, 4, dimnames = list(paste0("r", 1:4), paste0("c", 1:4)))
cat("== multivariate H3: summary(ca(nd = 2)) on a rank-3 table, and nd = 3\n")
r <- catchw(summary(ca(tab4, nd = 2))); print(r$value)
r <- catchw(summary(ca(tab4, nd = 3))); print(r$value)
r <- catchw(summary(ca(tab4))); print(r$value)
df <- data.frame(a = factor(c("x", "x", "y", "y", "x", "y", "x", "y")), b = factor(c("p", "q", "p", "q", "p", "p", "q", "q")),
  c = factor(c("u", "u", "v", "v", "u", "v", "v", "u")))
cat("== multivariate G5: mjca lambda Burt, the inertia and its percentages\n")
mb <- mjca(df[, 1:2], lambda = "Burt")
say("names", names(mb)); say("sv", mb$sv); say("inertia.t", mb$inertia.t); say("inertia.e", mb$inertia.e)
print(summary(mb))
mb3 <- mjca(df, lambda = "Burt")
say("3 vars sv", mb3$sv); say("3 vars inertia.t", mb3$inertia.t); say("3 vars inertia.e", mb3$inertia.e)
print(summary(mb3))

cat("== multivariate-deep H1: mjca indicator with a supplementary variable\n")
mi <- mjca(df, lambda = "indicator", supcol = 3)
say("sv", mi$sv); say("colsup", mi$colsup); say("levelnames", mi$levelnames)
for (j in seq_along(mi$levelnames)) say(paste("colpcoord/(colcoord*sv)", mi$levelnames[j]), mi$colpcoord[j, 1:2] / (mi$colcoord[j, 1:2] * mi$sv[1:2]))
say("colcoord", mi$colcoord[, 1:2]); say("colpcoord", mi$colpcoord[, 1:2])

cat("== optim G2: nlminb with a NaN objective during the iterations\n")
f <- function(x) if (x[1] > 3) NaN else (x[1] - 4)^2
r <- catchw(nlminb(0, f))
say("par", r$value$par); say("objective", r$value$objective); say("message", r$value$message); say("warnings", r$warnings); say("number of warnings", r$nw)
r <- catchw(nlminb(5, f))
say("start NaN: par", if (is.list(r$value)) r$value$par else r$value); say("warnings", r$warnings)

cat("== optim H1: constrOptim's value against f at par, one outer iteration\n")
fq <- function(x) (x[1] - 2)^2 + 0.6
gq <- function(x) 2 * (x[1] - 2)
co <- constrOptim(0.5, fq, gq, ui = matrix(-1), ci = -1.5, outer.iterations = 1)
say("par", co$par); say("value", co$value); say("f(par)", fq(co$par)); say("barrier.value", co$barrier.value); say("outer.iterations", co$outer.iterations)
co <- constrOptim(0.5, fq, gq, ui = matrix(-1), ci = -1.5)
say("full: par", co$par); say("value", co$value); say("f(par)", fq(co$par)); say("barrier.value", co$barrier.value)
co <- constrOptim(0.5, fq, NULL, ui = matrix(-1), ci = -1.5, outer.iterations = 1)
say("Nelder-Mead 1 outer: par", co$par); say("value", co$value); say("f(par)", fq(co$par))

cat("== linalg H2: qr.X and qr.qty on a rank-deficient matrix (LINPACK)\n")
X <- cbind(c(1, 2, 3, 4), c(2, 4, 6, 8), c(1, 0, 1, 5))
q <- qr(X)
say("rank", q$rank); say("pivot", q$pivot)
say("qr.X", qr.X(q)); say("qr.X - X", qr.X(q) - X)
y <- c(1, 2, 0, 3)
say("qr.qty", qr.qty(q, y)); say("qr.qy", qr.qy(q, y)); say("qr.Q", qr.Q(q))
X2 <- cbind(1, c(1, 1 + 1e-8, 1), 1:3)
q2 <- qr(X2)
say("X2 rank", q2$rank); say("X2 pivot", q2$pivot); say("qr.X(X2) - X2", qr.X(q2) - X2)
