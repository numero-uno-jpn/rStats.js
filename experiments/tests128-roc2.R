# 1.28.0 experiment 8: candidates for pROC's Obuchowski variance and covariance and for power.roc.test (one curve,
# two curves from a parameter list, two roc objects), and the middle value of ci.auc's partial-AUC bootstrap (log 8)
suppressPackageStartupMessages({ library(pROC); library(jsonlite) })
out <- list()
try1 <- function(e) { ws <- character(0); ms <- character(0)
  r <- tryCatch(withCallingHandlers(e, warning = function(w) { ws <<- c(ws, conditionMessage(w)); invokeRestart("muffleWarning") },
    message = function(m) { ms <<- c(ms, conditionMessage(m)); invokeRestart("muffleMessage") }), error = function(err) list(error = conditionMessage(err)))
  if (length(ws) || length(ms)) r <- list(value = r, warnings = ws, messages = ms)
  r }
pw <- function(p) { r <- lapply(setNames(lapply(names(p), function(n) p[[n]]), names(p)), function(v) if (is.atomic(v)) unname(v) else NULL); r }
set.seed(42)
ctrl <- round(rnorm(30, 0, 1), 2); cas <- round(rnorm(25, 1, 1.3), 2)
ctrl2 <- round(ctrl * 0.6 + rnorm(30, 0, 0.8), 2); cas2 <- round(cas * 0.6 + rnorm(25, 0.6, 0.8), 2)
resp <- c(rep(0, 30), rep(1, 25))
r1 <- roc(resp, c(ctrl, cas), quiet = TRUE); r2 <- roc(resp, c(ctrl2, cas2), quiet = TRUE)
th <- as.numeric(r1$auc); out$theta <- th
out$varO <- var(r1, method = "obuchowski")
kap <- 30 / 25
v04 <- function(theta, kappa) { A <- qnorm(theta) * 1.414; 0.0099 * exp(-A^2 / 2) * ((5 * A^2 + 8) + (A^2 + 8) / kappa) }
out$cand04 <- c(caseN = v04(th, kap) / 25, ctrlN = v04(th, kap) / 30, k2 = v04(th, 1 / kap) / 25, k3 = v04(th, 1 / kap) / 30)
# the variance as a function of the data: scale the data (invariant?), duplicate it (1/N?), shift
out$varOscaled <- var(roc(resp, 3 * c(ctrl, cas) + 7, quiet = TRUE), method = "obuchowski")
out$varOdup <- var(roc(c(resp, resp), c(ctrl, cas, ctrl, cas), quiet = TRUE), method = "obuchowski")
out$varOcases <- var(roc(c(resp, rep(1, 25)), c(ctrl, cas, cas), quiet = TRUE), method = "obuchowski")
out$varOctrl <- var(roc(c(resp, rep(0, 30)), c(ctrl, cas, ctrl), quiet = TRUE), method = "obuchowski")
# a curve with the same AUC but other data: does it depend on the data only through the AUC and the sizes?
out$varOperm <- var(roc(resp, c(sort(ctrl), sort(cas)), quiet = TRUE), method = "obuchowski")
r1b <- roc(controls = qnorm((rank(c(ctrl, cas))[1:30] - 0.5) / 55), cases = qnorm((rank(c(ctrl, cas))[31:55] - 0.5) / 55), quiet = TRUE)
out$varOnorm <- var(r1b, method = "obuchowski"); out$aucNorm <- as.numeric(r1b$auc)
out$covO <- cov(r1, r2, method = "obuchowski")
out$covOself <- cov(r1, r1, method = "obuchowski")
out$cors <- c(rn = cor(ctrl, ctrl2), ra = cor(cas, cas2), rnS = cor(ctrl, ctrl2, method = "spearman"), raS = cor(cas, cas2, method = "spearman"))
out$aucs <- c(as.numeric(r1$auc), as.numeric(r2$auc))
# power.roc.test, one curve
out$p1power <- try1(pw(power.roc.test(auc = 0.8, ncontrols = 30, ncases = 25)))
out$p1powerOne <- try1(pw(power.roc.test(auc = 0.8, ncontrols = 30, ncases = 25, alternative = "one.sided")))
out$p1n <- try1(pw(power.roc.test(auc = 0.8, power = 0.9)))
out$p1nk <- try1(pw(power.roc.test(auc = 0.8, power = 0.9, kappa = 2)))
out$p1sig <- try1(pw(power.roc.test(auc = 0.8, ncontrols = 30, ncases = 25, sig.level = NULL, power = 0.9)))
out$p1auc <- try1(pw(power.roc.test(ncontrols = 30, ncases = 25, power = 0.9)))
out$p1roc <- try1(pw(power.roc.test(r1)))
out$p1rocN <- try1(pw(power.roc.test(r1, power = 0.9)))
# candidates for the one-curve power: Obuchowski 2004 formula 2 with V0 = V(0.5) and V1 = V(auc)
z <- qnorm(1 - 0.05 / 2); V0 <- v04(0.5, 30 / 25); V1 <- v04(0.8, 30 / 25)
out$candP1 <- c(pnorm((sqrt(25 * (0.8 - 0.5)^2) - z * sqrt(V0)) / sqrt(V1)), pnorm((sqrt(25 * 0.3^2) - z * sqrt(V0)) / sqrt(V1)))
out$candN1 <- (qnorm(0.975) * sqrt(v04(0.5, 1)) + qnorm(0.9) * sqrt(v04(0.8, 1)))^2 / 0.3^2
# two curves from a list
pl <- list(A1 = 1.2, B1 = 1, A2 = 0.8, B2 = 1.1, rn = 0.3, ra = 0.4, delta = 0.1)
out$p2power <- try1(pw(power.roc.test(pl, ncontrols = 60, ncases = 50)))
out$p2n <- try1(pw(power.roc.test(pl, power = 0.8)))
out$p2nk <- try1(pw(power.roc.test(pl, power = 0.8, kappa = 0.5)))
out$p2sig <- try1(pw(power.roc.test(pl, ncontrols = 60, ncases = 50, sig.level = NULL, power = 0.8)))
out$p2one <- try1(pw(power.roc.test(pl, ncontrols = 60, ncases = 50, alternative = "one.sided")))
plp <- c(pl, list(FPR11 = 0.2, FPR12 = 0, FPR21 = 0.2, FPR22 = 0))
out$p2partial <- try1(pw(power.roc.test(plp, ncontrols = 60, ncases = 50)))
plp2 <- c(pl, list(FPR11 = 0.3, FPR12 = 0.1, FPR21 = 0.4, FPR22 = 0.05))
out$p2partial2 <- try1(pw(power.roc.test(plp2, ncontrols = 60, ncases = 50)))
# two roc objects
out$p2roc <- try1(pw(power.roc.test(r1, r2)))
out$p2rocN <- try1(pw(power.roc.test(r1, r2, power = 0.9)))
out$p2rocO <- try1(pw(power.roc.test(r1, r2, method = "obuchowski")))
out$p2rocSig <- try1(pw(power.roc.test(r1, r2, power = 0.9, sig.level = NULL)))
# the middle value of ci.auc's partial bootstrap
p1 <- roc(resp, c(ctrl, cas), quiet = TRUE, partial.auc = c(1, 0.8))
set.seed(1); ci <- ci.auc(p1, boot.n = 300); out$ciMid <- as.vector(ci)
set.seed(1); a <- replicate(300, { rc <- sample(ctrl, replace = TRUE); rk <- sample(cas, replace = TRUE)
  as.numeric(auc(roc(controls = rc, cases = rk, direction = "<", quiet = TRUE), partial.auc = c(1, 0.8))) })
out$candMid <- c(median = median(a), mean = mean(a), pauc = as.numeric(p1$auc))
set.seed(1); out$ciFullBoot <- as.vector(ci.auc(r1, method = "bootstrap", boot.n = 300))
out$ciPartialDelong <- try1(as.vector(ci.auc(p1, method = "delong", boot.n = 50)))
out$testPartialDelong <- try1({ set.seed(1); roc.test(p1, roc(resp, c(ctrl2, cas2), quiet = TRUE, partial.auc = c(1, 0.8)), method = "delong", boot.n = 50)$p.value })
out$testMixedSpec <- try1({ set.seed(1); roc.test(p1, r2, boot.n = 50)$p.value })
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string", null = "null"))
