# 1.27.0 experiment 1: rma.mh and rma.peto: the parts of the fits for OR, RR, RD, IRR and IRD, the continuity
# corrections (add, to, drop00 with one and two values), correct, level, candidate formulas of the Mantel-Haenszel
# estimates and variances, Cochran's Q, Tarone's test, the fit statistics, confint and predict (log 1)
suppressPackageStartupMessages({ library(metafor); library(jsonlite) })
out <- list()
try1 <- function(e) tryCatch(withCallingHandlers(e, warning = function(w) { out$warnings[[length(out$warnings) + 1]] <<- conditionMessage(w); invokeRestart("muffleWarning") }), error = function(err) list(error = conditionMessage(err)))
parts <- function(f) {
  nm <- names(f)
  keep <- nm[!vapply(f, function(x) is.function(x) || is.environment(x) || is.call(x) || inherits(x, "formula"), TRUE)]
  r <- lapply(f[keep], function(x) if (is.list(x) && !is.data.frame(x)) lapply(x, function(y) if (is.atomic(y)) unname(y) else NULL) else if (is.atomic(x)) { if (is.matrix(x)) unname(x) else unname(x) } else NULL)
  r$names <- nm
  r$print <- capture.output(print(f))
  r$fitstats <- unname(as.matrix(fitstats(f)))
  r$coef <- unname(coef(f)); r$vcov <- unname(as.matrix(vcov(f)))
  r
}
b <- dat.bcg
out$bcgOR <- try1(parts(rma.mh(measure = "OR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = b)))
out$bcgRR <- try1(parts(rma.mh(measure = "RR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = b)))
out$bcgRD <- try1(parts(rma.mh(measure = "RD", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = b)))
out$bcgORnc <- try1(parts(rma.mh(measure = "OR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = b, correct = FALSE, level = 90)))
h <- dat.hart1999
out$hartIRR <- try1(parts(rma.mh(measure = "IRR", x1i = x1i, t1i = t1i, x2i = x2i, t2i = t2i, data = h)))
out$hartIRD <- try1(parts(rma.mh(measure = "IRD", x1i = x1i, t1i = t1i, x2i = x2i, t2i = t2i, data = h)))
out$hartData <- list(x1i = h$x1i, t1i = h$t1i, x2i = h$x2i, t2i = h$t2i)
out$bcgData <- list(a = b$tpos, b = b$tneg, c = b$cpos, d = b$cneg)
# zero cells: a study with one zero, one with double zero (ai = ci = 0), one with all events (bi = di = 0)
z <- data.frame(ai = c(0, 3, 0, 10, 5, 7), bi = c(20, 17, 30, 0, 15, 13), ci = c(2, 5, 0, 12, 0, 4), di = c(18, 15, 30, 0, 20, 16))
out$zData <- z
for (m in c("OR", "RR", "RD")) {
  out[[paste0("z", m)]] <- try1(parts(rma.mh(measure = m, ai = ai, bi = bi, ci = ci, di = di, data = z)))
  out[[paste0("z", m, "add2")]] <- try1(parts(rma.mh(measure = m, ai = ai, bi = bi, ci = ci, di = di, data = z, add = c(1/2, 1/2), to = c("only0", "only0"), drop00 = c(TRUE, TRUE))))
  out[[paste0("z", m, "all")]] <- try1(parts(rma.mh(measure = m, ai = ai, bi = bi, ci = ci, di = di, data = z, add = c(1/2, 1/2), to = c("all", "all"), drop00 = c(FALSE, FALSE))))
  out[[paste0("z", m, "if0")]] <- try1(parts(rma.mh(measure = m, ai = ai, bi = bi, ci = ci, di = di, data = z, add = c(0.1, 0.25), to = c("if0all", "if0all"), drop00 = c(FALSE, TRUE))))
  out[[paste0("z", m, "none")]] <- try1(parts(rma.mh(measure = m, ai = ai, bi = bi, ci = ci, di = di, data = z, to = "none")))
}
out$zPeto <- try1(parts(rma.peto(ai = ai, bi = bi, ci = ci, di = di, data = z)))
out$zPeto2 <- try1(parts(rma.peto(ai = ai, bi = bi, ci = ci, di = di, data = z, add = c(1/2, 1/2), to = c("all", "all"), drop00 = c(FALSE, FALSE))))
out$bcgPeto <- try1(parts(rma.peto(ai = tpos, bi = tneg, ci = cpos, di = cneg, data = b, level = 99)))
# escalc for the same measures (the study values used for Q and the plots)
for (m in c("OR", "RR", "RD", "PETO")) out[[paste0("escZ", m)]] <- try1(as.list(escalc(measure = m, ai = ai, bi = bi, ci = ci, di = di, data = z)[c("yi", "vi")]))
out$escZORdrop <- try1(as.list(escalc(measure = "OR", ai = ai, bi = bi, ci = ci, di = di, data = z, drop00 = FALSE)[c("yi", "vi")]))
out$escHartIRR <- try1(as.list(escalc(measure = "IRR", x1i = x1i, t1i = t1i, x2i = x2i, t2i = t2i, data = h)[c("yi", "vi")]))
out$escHartIRD <- try1(as.list(escalc(measure = "IRD", x1i = x1i, t1i = t1i, x2i = x2i, t2i = t2i, data = h)[c("yi", "vi")]))
# candidates: the MH odds ratio with the Robins-Breslow-Greenland variance; Q about the MH estimate with the escalc values
mhOR <- function(a, b, c, d) { n <- a + b + c + d; R <- a * d / n; S <- b * c / n; P <- (a + d) / n; Q <- (b + c) / n
  list(est = log(sum(R) / sum(S)), var = sum(P * R) / (2 * sum(R)^2) + sum(P * S + Q * R) / (2 * sum(R) * sum(S)) + sum(Q * S) / (2 * sum(S)^2)) }
out$candOR <- mhOR(b$tpos, b$tneg, b$cpos, b$cneg)
e <- escalc(measure = "OR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = b)
out$candQ <- sum((e$yi - out$candOR$est)^2 / e$vi)
# confint and predict
f <- rma.mh(measure = "OR", ai = tpos, bi = tneg, ci = cpos, di = cneg, data = b)
out$confint <- try1(confint(f)$fixed)
out$confintL <- try1(confint(f, level = 80)$fixed)
out$predict <- try1(as.data.frame(predict(f)))
out$predictT <- try1(as.data.frame(predict(f, transf = exp)))
fp <- rma.peto(ai = tpos, bi = tneg, ci = cpos, di = cneg, data = b)
out$confintPeto <- try1(confint(fp)$fixed)
out$predictPeto <- try1(as.data.frame(predict(fp)))
out$residMH <- try1(as.data.frame(rstandard(f)))
out$residPeto <- try1(as.data.frame(rstandard(fp)))
out$rstudentMH <- try1(as.data.frame(rstudent(f)))
out$leave1MH <- try1(as.data.frame(leave1out(f)))
out$cumulMH <- try1(as.data.frame(cumul(f)))
out$summaryPrint <- capture.output(print(summary(f)))
cat(toJSON(out, digits = NA, auto_unbox = TRUE, null = "null", na = "null"))
