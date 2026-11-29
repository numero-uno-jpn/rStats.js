# 1.28.0 experiment 5: irr's kendall (W, its chi-squared test, the tie correction, missing values) and DescTools's
# ScheffeTest (pairwise and given contrasts, levels, aov fits with two terms), with candidate formulas (log 5)
suppressPackageStartupMessages({ library(irr); library(DescTools); library(jsonlite) })
out <- list()
try1 <- function(e) { ws <- character(0)
  r <- tryCatch(withCallingHandlers(e, warning = function(w) { ws <<- c(ws, conditionMessage(w)); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err)))
  if (is.list(r) && length(ws)) r$warnings <- ws
  r }
kp <- function(f) { r <- lapply(setNames(lapply(names(f), function(n) f[[n]]), names(f)), function(v) if (is.atomic(v)) unname(v) else NULL); r$print <- capture.output(print(f)); r }
data(anxiety)
out$anxiety <- unname(as.matrix(anxiety))
out$anxF <- try1(kp(kendall(anxiety)))
out$anxT <- try1(kp(kendall(anxiety, TRUE)))
noties <- matrix(c(1, 2, 3, 4, 5, 6, 2, 1, 4, 3, 6, 5, 1, 3, 2, 5, 4, 6, 3, 1, 2, 6, 5, 4), ncol = 4)
out$noties <- noties
out$ntF <- try1(kp(kendall(noties))); out$ntT <- try1(kp(kendall(noties, TRUE)))
na <- anxiety; na[2, 1] <- NA; na[5, 3] <- NA
out$naF <- try1(kp(kendall(na))); out$naT <- try1(kp(kendall(na, TRUE)))
out$one <- try1(kp(kendall(anxiety[, 1, drop = FALSE])))
out$tworaters <- try1(kp(kendall(anxiety[, 1:2], TRUE)))
out$const <- try1(kp(kendall(cbind(rep(1, 5), rep(1, 5), rep(1, 5)), TRUE)))
out$constF <- try1(kp(kendall(cbind(rep(1, 5), rep(1, 5), rep(1, 5)))))
out$perfect <- try1(kp(kendall(cbind(1:6, 1:6, 1:6))))
out$onesubj <- try1(kp(kendall(anxiety[1, , drop = FALSE])))
# candidates: W from the column ranks, chi-squared m (n - 1) W; Kendall's tie correction
cand <- function(r, correct) { r <- na.omit(as.matrix(r)); n <- nrow(r); m <- ncol(r); R <- apply(r, 2, rank); s <- rowSums(R)
  S <- sum((s - mean(s))^2); Tj <- sum(apply(r, 2, function(v) { t <- table(v); sum(t^3 - t) }))
  W <- if (correct) 12 * S / (m^2 * (n^3 - n) - m * Tj) else 12 * S / (m^2 * (n^3 - n))
  list(W = W, chi = m * (n - 1) * W, p = pchisq(m * (n - 1) * W, n - 1, lower.tail = FALSE), Tj = Tj) }
out$candAnxF <- cand(anxiety, FALSE); out$candAnxT <- cand(anxiety, TRUE); out$candNaT <- cand(na, TRUE)
# ScheffeTest
y <- c(7, 33, 26, 27, 21, 6, 14, 19, 6, 11, 11, 18, 14, 18, 19, 14, 9, 12, 6, 24, 7, 10, 1, 10, 42, 25, 8, 28, 30, 22, 17, 32, 28, 6, 1, 15, 9, 15, 2, 37, 13, 18, 23, 1, 3, 4, 6, 2)
group <- factor(rep(1:6, each = 8))
out$sy <- y
sp <- function(f) lapply(setNames(lapply(names(f), function(n) f[[n]]), names(f)), function(m) if (is.matrix(m)) list(v = unname(m), rn = rownames(m), cn = colnames(m)) else NULL)
out$sPair <- try1(sp(ScheffeTest(y, group)))
out$sPair90 <- try1(sp(ScheffeTest(y, group, conf.level = 0.9)))
out$sNA <- try1(sp(ScheffeTest(y, group, conf.level = NA)))
cm <- matrix(c(1, -0.5, -0.5, 0, 0, 0, 0, 0, 0, 1, -0.5, -0.5), ncol = 2)
out$sCon <- try1(sp(ScheffeTest(aov(y ~ group), contrasts = cm)))
out$sConDef <- try1(sp(ScheffeTest(y, group, contrasts = cm)))
out$sConBad <- try1(sp(ScheffeTest(y, group, contrasts = matrix(c(1, 1, 0, 0, 0, 0), ncol = 1))))
cm2 <- matrix(c(1, 1, -1, -1, 0, 0), ncol = 1)
out$sCon2 <- try1(sp(ScheffeTest(y, group, contrasts = cm2)))
out$sUneq <- try1(sp(ScheffeTest(y[-c(1, 2, 20)], group[-c(1, 2, 20)])))
# two terms
out$wb <- list(y = warpbreaks$breaks, wool = as.character(warpbreaks$wool), tension = as.character(warpbreaks$tension))
out$sWB <- try1(sp(ScheffeTest(aov(breaks ~ wool + tension, data = warpbreaks))))
out$sWBt <- try1(sp(ScheffeTest(aov(breaks ~ wool + tension, data = warpbreaks), which = "tension")))
# candidate: diff / sqrt(MSE sum(c^2 / n)), F = t^2 / (k - 1), p = pf; interval diff -+ sqrt((k - 1) qf(level, k - 1, df)) se
sc <- function(y, g, cvec, level = 0.95) { n <- table(g); m <- tapply(y, g, mean); df <- length(y) - nlevels(g); mse <- sum((y - m[g])^2) / df
  d <- sum(cvec * m); sev <- sqrt(mse * sum(cvec^2 / n)); k <- nlevels(g)
  c(diff = d, lwr = d - sqrt((k - 1) * qf(level, k - 1, df)) * sev, upr = d + sqrt((k - 1) * qf(level, k - 1, df)) * sev, p = pf(d^2 / sev^2 / (k - 1), k - 1, df, lower.tail = FALSE)) }
out$candPair21 <- sc(y, group, c(-1, 1, 0, 0, 0, 0)); out$candCon1 <- sc(y, group, cm[, 1])
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string", null = "null"))
