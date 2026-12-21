# W1 numerics, second batch, item 1 (D1425): meta's functions and metafor's escalc with a missing study value.
# Public calls and their printed values only.
suppressPackageStartupMessages({ library(meta); library(metafor) })
cat("meta", format(packageVersion("meta")), "metafor", format(packageVersion("metafor")), "\n")
d15 <- function(x) paste(format(x, digits = 15), collapse = " ")
run <- function(label, expr) {
  cat("==", label, "\n")
  ws <- character(0)
  r <- tryCatch(withCallingHandlers(expr, warning = function(w) { ws <<- c(ws, conditionMessage(w)); invokeRestart("muffleWarning") }),
    error = function(e) { cat("ERROR:", conditionMessage(e), "\n"); NULL })
  if (length(ws)) cat("WARNINGS:", paste(ws, collapse = " | "), "\n")
  r
}
showm <- function(m) {
  if (is.null(m)) return(invisible())
  cat("k", m$k, "k.all", m$k.all, "k.study", m$k.study, "\n")
  cat("TE", d15(m$TE), "\n")
  cat("seTE", d15(m$seTE), "\n")
  cat("common", d15(c(m$TE.common, m$seTE.common, m$lower.common, m$upper.common, m$pval.common)), "\n")
  cat("random", d15(c(m$TE.random, m$seTE.random, m$lower.random, m$upper.random)), "\n")
  cat("tau2", d15(c(m$tau2, m$lower.tau2, m$upper.tau2)), "Q", d15(c(m$Q, m$df.Q)), "I2", d15(m$I2), "\n")
  cat("predict", d15(c(m$lower.predict, m$upper.predict)), "\n")
  cat("w.common", d15(m$w.common), "\n")
  cat("w.random", d15(m$w.random), "\n")
}
M <- function(label, expr) showm(run(label, expr))

# metagen
te <- c(0.2, 0.5, 0.1, 0.35, -0.05)
se <- c(0.1, 0.2, 0.15, 0.12, 0.25)
M("metagen complete", metagen(te, se))
M("metagen TE[2] NA", metagen(replace(te, 2, NA), se))
M("metagen seTE[3] NA", metagen(te, replace(se, 3, NA)))
M("metagen TE[2] NaN seTE[4] NA", metagen(replace(te, 2, NaN), replace(se, 4, NA)))
M("metagen one left", metagen(c(0.2, NA, NA), c(0.1, 0.2, NA)))
M("metagen all TE NA", metagen(c(NA, NA, NA), c(0.1, 0.2, 0.3)))
M("metagen TE Inf", metagen(replace(te, 2, Inf), se))
M("metagen seTE 0 and NA", metagen(te, replace(replace(se, 3, NA), 4, 0)))
M("metagen HK TE[2] NA", metagen(replace(te, 2, NA), se, method.random.ci = "HK"))
M("metagen DL TE[2] NA", metagen(replace(te, 2, NA), se, method.tau = "DL"))

# metabin
e1 <- c(12, 8, 20, 5, 15); n1 <- c(100, 80, 150, 60, 120)
e2 <- c(18, 10, 25, 9, 14); n2 <- c(100, 85, 150, 62, 118)
M("metabin complete", metabin(e1, n1, e2, n2))
M("metabin e1[2] NA", metabin(replace(e1, 2, NA), n1, e2, n2))
M("metabin n1[3] NA", metabin(e1, replace(n1, 3, NA), e2, n2))
M("metabin e2[4] NA", metabin(e1, n1, replace(e2, 4, NA), n2))
M("metabin n2[1] NA", metabin(e1, n1, e2, replace(n2, 1, NA)))
M("metabin OR e1[2] NA", metabin(replace(e1, 2, NA), n1, e2, n2, sm = "OR"))
M("metabin RD e1[2] NA", metabin(replace(e1, 2, NA), n1, e2, n2, sm = "RD"))
M("metabin Peto e1[2] NA", metabin(replace(e1, 2, NA), n1, e2, n2, sm = "OR", method = "Peto"))
M("metabin Inverse e1[2] NA", metabin(replace(e1, 2, NA), n1, e2, n2, method = "Inverse"))
M("metabin DL e1[2] NA", metabin(replace(e1, 2, NA), n1, e2, n2, method.tau = "DL"))
M("metabin all e1 NA", metabin(rep(NA, 5), n1, e2, n2))
M("metabin e1[2] NA and a double zero", metabin(c(0, NA, 20, 5, 15), n1, c(0, 10, 25, 9, 14), n2))
M("metabin e1 > n1", metabin(replace(e1, 2, 90), n1, e2, n2))

# metacont
m1 <- c(10.2, 11.5, 9.8, 12.1, 10.9); s1 <- c(2.1, 2.5, 1.9, 2.8, 2.2); a1 <- c(30, 25, 40, 22, 35)
m2 <- c(9.5, 10.1, 9.9, 10.8, 10.0); s2 <- c(2.0, 2.4, 2.1, 2.6, 2.3); a2 <- c(31, 24, 38, 25, 33)
M("metacont complete", metacont(a1, m1, s1, a2, m2, s2))
M("metacont m1[2] NA", metacont(a1, replace(m1, 2, NA), s1, a2, m2, s2))
M("metacont sd1[3] NA", metacont(a1, m1, replace(s1, 3, NA), a2, m2, s2))
M("metacont n1[4] NA", metacont(replace(a1, 4, NA), m1, s1, a2, m2, s2))
M("metacont n2[1] NA", metacont(a1, m1, s1, replace(a2, 1, NA), m2, s2))
M("metacont m2[5] NA sd2[2] NA", metacont(a1, m1, s1, a2, replace(m2, 5, NA), replace(s2, 2, NA)))
M("metacont SMD m1[2] NA", metacont(a1, replace(m1, 2, NA), s1, a2, m2, s2, sm = "SMD"))
M("metacont SMD n1[4] NA", metacont(replace(a1, 4, NA), m1, s1, a2, m2, s2, sm = "SMD"))
M("metacont ROM m1[2] NA", metacont(a1, replace(m1, 2, NA), s1, a2, m2, s2, sm = "ROM"))
M("metacont sd 0 and NA", metacont(a1, replace(m1, 2, NA), replace(s1, 3, 0), a2, m2, s2))

# metaprop (inverse variance and the default)
ev <- c(12, 8, 20, 5, 15); nn <- c(100, 80, 150, 60, 120)
M("metaprop Inverse complete", metaprop(ev, nn, method = "Inverse"))
M("metaprop Inverse event[2] NA", metaprop(replace(ev, 2, NA), nn, method = "Inverse"))
M("metaprop Inverse n[3] NA", metaprop(ev, replace(nn, 3, NA), method = "Inverse"))
M("metaprop Inverse PFT event[2] NA", metaprop(replace(ev, 2, NA), nn, method = "Inverse", sm = "PFT"))
M("metaprop Inverse PRAW event[2] NA", metaprop(replace(ev, 2, NA), nn, method = "Inverse", sm = "PRAW"))
M("metaprop Inverse PLN event[2] NA", metaprop(replace(ev, 2, NA), nn, method = "Inverse", sm = "PLN"))
M("metaprop Inverse PAS event[2] NA", metaprop(replace(ev, 2, NA), nn, method = "Inverse", sm = "PAS"))
M("metaprop default event[2] NA", metaprop(replace(ev, 2, NA), nn))
M("metaprop default n[3] NA", metaprop(ev, replace(nn, 3, NA)))
cat("metaprop default method:", run("metaprop default method", metaprop(ev, nn))$method, "\n")

# metamean
mm <- c(10.2, 11.5, 9.8, 12.1, 10.9); ms <- c(2.1, 2.5, 1.9, 2.8, 2.2); mn <- c(30, 25, 40, 22, 35)
M("metamean complete", metamean(mn, mm, ms))
M("metamean mean[2] NA", metamean(mn, replace(mm, 2, NA), ms))
M("metamean sd[3] NA", metamean(mn, mm, replace(ms, 3, NA)))
M("metamean n[4] NA", metamean(replace(mn, 4, NA), mm, ms))
M("metamean MLN mean[2] NA", metamean(mn, replace(mm, 2, NA), ms, sm = "MLN"))
M("metamean MLN n[4] NA", metamean(replace(mn, 4, NA), mm, ms, sm = "MLN"))

# metarate
re <- c(12, 8, 20, 5, 15); rt <- c(1000, 800, 1500, 600, 1200)
M("metarate complete", metarate(re, rt))
M("metarate event[2] NA", metarate(replace(re, 2, NA), rt))
M("metarate time[3] NA", metarate(re, replace(rt, 3, NA)))
M("metarate IR event[2] NA", metarate(replace(re, 2, NA), rt, sm = "IR"))
M("metarate IRS time[3] NA", metarate(re, replace(rt, 3, NA), sm = "IRS"))
M("metarate IRFT event[2] NA", metarate(replace(re, 2, NA), rt, sm = "IRFT"))

# metacor
rr <- c(0.3, 0.45, 0.2, 0.5, 0.38); rn <- c(50, 40, 80, 35, 60)
M("metacor complete", metacor(rr, rn))
M("metacor cor[2] NA", metacor(replace(rr, 2, NA), rn))
M("metacor n[3] NA", metacor(rr, replace(rn, 3, NA)))
M("metacor COR cor[2] NA", metacor(replace(rr, 2, NA), rn, sm = "COR"))
M("metacor COR n[3] NA", metacor(rr, replace(rn, 3, NA), sm = "COR"))

# metainc
ie1 <- c(12, 8, 20, 5, 15); it1 <- c(1000, 800, 1500, 600, 1200)
ie2 <- c(18, 10, 25, 9, 14); it2 <- c(1000, 850, 1500, 620, 1180)
M("metainc complete", metainc(ie1, it1, ie2, it2))
M("metainc event.e[2] NA", metainc(replace(ie1, 2, NA), it1, ie2, it2))
M("metainc time.e[3] NA", metainc(ie1, replace(it1, 3, NA), ie2, it2))
M("metainc event.c[4] NA", metainc(ie1, it1, replace(ie2, 4, NA), it2))
M("metainc time.c[1] NA", metainc(ie1, it1, ie2, replace(it2, 1, NA)))
M("metainc IRD event.e[2] NA", metainc(replace(ie1, 2, NA), it1, ie2, it2, sm = "IRD"))
M("metainc Inverse event.e[2] NA", metainc(replace(ie1, 2, NA), it1, ie2, it2, method = "Inverse"))
M("metainc all event.e NA", metainc(rep(NA, 5), it1, ie2, it2))

# escalc
E <- function(label, expr) {
  e <- run(label, expr)
  if (!is.null(e)) cat("yi", d15(as.vector(e$yi)), "\nvi", d15(as.vector(e$vi)), "\n")
}
for (ms in c("RR", "OR", "RD", "PETO")) {
  E(paste("escalc", ms, "ai[2] NA"), escalc(ms, ai = replace(e1, 2, NA), n1i = n1, ci = e2, n2i = n2))
  E(paste("escalc", ms, "n2i[3] NA"), escalc(ms, ai = e1, n1i = n1, ci = e2, n2i = replace(n2, 3, NA)))
  E(paste("escalc", ms, "bi[2] NA (four cells)"), escalc(ms, ai = e1, bi = replace(n1 - e1, 2, NA), ci = e2, di = n2 - e2))
}
for (ms in c("MD", "SMD", "ROM")) {
  E(paste("escalc", ms, "m1i[2] NA"), escalc(ms, m1i = replace(m1, 2, NA), sd1i = s1, n1i = a1, m2i = m2, sd2i = s2, n2i = a2))
  E(paste("escalc", ms, "sd2i[3] NA"), escalc(ms, m1i = m1, sd1i = s1, n1i = a1, m2i = m2, sd2i = replace(s2, 3, NA), n2i = a2))
  E(paste("escalc", ms, "n1i[4] NA"), escalc(ms, m1i = m1, sd1i = s1, n1i = replace(a1, 4, NA), m2i = m2, sd2i = s2, n2i = a2))
}
E("escalc ZCOR ri[2] NA", escalc("ZCOR", ri = replace(rr, 2, NA), ni = rn))
E("escalc ZCOR ni[3] NA", escalc("ZCOR", ri = rr, ni = replace(rn, 3, NA)))
E("escalc IRR x1i[2] NA", escalc("IRR", x1i = replace(ie1, 2, NA), t1i = it1, x2i = ie2, t2i = it2))
E("escalc IRR t2i[3] NA", escalc("IRR", x1i = ie1, t1i = it1, x2i = ie2, t2i = replace(it2, 3, NA)))
E("escalc IRD x1i[2] NA", escalc("IRD", x1i = replace(ie1, 2, NA), t1i = it1, x2i = ie2, t2i = it2))
E("escalc PLO xi[2] NA", escalc("PLO", xi = replace(ev, 2, NA), ni = nn))
E("escalc PLO ni[3] NA", escalc("PLO", xi = ev, ni = replace(nn, 3, NA)))
E("escalc PLN xi[2] NA", escalc("PLN", xi = replace(ev, 2, NA), ni = nn))
E("escalc PR xi[2] NA", escalc("PR", xi = replace(ev, 2, NA), ni = nn))
E("escalc IRLN xi[2] NA", escalc("IRLN", xi = replace(re, 2, NA), ti = rt))
E("escalc IRLN ti[3] NA", escalc("IRLN", xi = re, ti = replace(rt, 3, NA)))
E("escalc MD invalid n1i 1", escalc("MD", m1i = m1, sd1i = s1, n1i = replace(a1, 2, 1), m2i = m2, sd2i = s2, n2i = a2))
E("escalc MD invalid sd1i -1", escalc("MD", m1i = m1, sd1i = replace(s1, 2, -1), n1i = a1, m2i = m2, sd2i = s2, n2i = a2))
E("escalc RR negative ai", escalc("RR", ai = replace(e1, 2, -1), n1i = n1, ci = e2, n2i = n2))
E("escalc ZCOR ri 1.2", escalc("ZCOR", ri = replace(rr, 2, 1.2), ni = rn))
