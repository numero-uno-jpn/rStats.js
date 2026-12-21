# 1.33.0 experiment 1b: model.tables' messages (the unbalanced design text goes through message(), which experiment 1's
# run() did not catch), and candidate rules written from the help pages and Chambers, Freeny and Heiberger (1992):
#   effects of a term in an unbalanced fit = the cell means of the term's projection (sequential, proj());
#   means = grand mean + the effects of the term and of its margins;
#   se.contrast(w) = sigma sqrt(w' H w), H the hat matrix of the fit, w the weights on the observations
#   (list form: coef_k / n_k on the cell k).
suppressPackageStartupMessages(library(jsonlite))
cv <- function(x) {
  if (is.list(x)) return(lapply(x, cv))
  if (is.null(x)) return(NULL)
  if (is.array(x) || is.matrix(x)) return(list(dim = dim(x), dimnames = lapply(dimnames(x), as.vector), values = as.vector(x)))
  list(values = as.vector(x), names = names(x))
}
run <- function(expr) {
  warns <- character(); msgs <- character()
  val <- withCallingHandlers(tryCatch(expr, error = function(e) list(error = conditionMessage(e))),
                             warning = function(w) { warns <<- c(warns, conditionMessage(w)); invokeRestart("muffleWarning") },
                             message = function(m) { msgs <<- c(msgs, conditionMessage(m)); invokeRestart("muffleMessage") })
  if (is.list(val) && !is.null(val$error) && length(val) == 1) return(list(error = val$error, warnings = warns, messages = msgs))
  list(value = val, warnings = warns, messages = msgs)
}
out <- list(version = R.version.string)
options(contrasts = c("contr.helmert", "contr.poly"))
npk2 <- npk[-c(3, 10, 17), ]
fitU <- aov(yield ~ block + N * P * K, npk2)
for (ty in c("effects", "means")) for (sev in c(FALSE, TRUE)) {
  r <- run(model.tables(fitU, ty, se = sev))
  out[[paste0("unb_", ty, "_", sev)]] <- list(messages = r$messages, warnings = r$warnings, se = cv(r$value$se), n = cv(r$value$n))
}
r <- run(model.tables(aov(yield ~ N * P * K + Error(block), npk), "means", se = TRUE))
out$E_means_se <- list(messages = r$messages, warnings = r$warnings, error = r$error)
r <- run(model.tables(aov(yield ~ block + N + P, npk), type = "residuals"))
out$residuals_type <- list(messages = r$messages, warnings = r$warnings, error = r$error, tables = cv(r$value$tables))
# candidate 1: unbalanced effects = cell means of the projections
pj <- proj(fitU)
tab <- function(term) {
  vars <- strsplit(term, ":")[[1]]
  as.vector(tapply(pj[, term], npk2[vars], mean))
}
cand <- list()
for (term in c("block", "N", "P", "K", "N:P", "N:K", "P:K")) cand[[term]] <- tab(term)
out$unb_effects_candidate <- cand
mtU <- model.tables(fitU)
out$unb_effects_R <- lapply(mtU$tables, as.vector)
# candidate 2: means = grand + marginal effects
mm <- model.tables(fitU, "means")
gm <- mean(npk2$yield)
out$unb_grand_mean <- c(gm, as.vector(mm$tables[["Grand mean"]]))
cm <- outer(mtU$tables$N, mtU$tables$P, "+") + mtU$tables[["N:P"]] + gm
out$unb_means_NP_candidate <- as.vector(cm)
out$unb_means_NP_R <- as.vector(mm$tables[["N:P"]])
# se.contrast candidates
hatsc <- function(fit, w) {
  H <- qr.Q(fit$qr)[, seq_len(fit$rank)]
  s <- sqrt(sum(fit$residuals^2) / fit$df.residual)
  s * sqrt(sum((t(H) %*% w)^2))
}
fit1 <- aov(yield ~ block + N + K, data = npk)
N <- npk$N
w <- ifelse(N == "0", -1 / 12, 1 / 12)
out$sc_hat_cand <- hatsc(fit1, w)
out$sc_hat_R <- as.vector(se.contrast(fit1, list(N == "0", N == "1"), data = npk))
# unbalanced fit
fitU2 <- aov(yield ~ block + N + K, data = npk2)
N2 <- npk2$N
n0 <- sum(N2 == "0"); n1 <- sum(N2 == "1")
w2 <- ifelse(N2 == "0", -1 / n0, 1 / n1)
out$sc_unb_cand <- hatsc(fitU2, w2)
out$sc_unb_R <- as.vector(se.contrast(fitU2, list(N2 == "0", N2 == "1"), data = npk2))
# Kirk
score <- c(12, 8,10, 6, 8, 4,10,12, 8, 6,10,14, 9, 7, 9, 5,11,12, 7,13, 9, 9, 5,11, 8, 7, 3, 8,12,10,13,14,19, 9,16,14)
A <- gl(2, 18, labels = c("a1", "a2"))
B <- rep(gl(3, 6, labels = c("b1", "b2", "b3")), 2)
fk <- aov(score ~ A * B)
cont <- c(1, -1)[A] * c(1, -1, 0)[B]
out$kirk_cand <- hatsc(fk, cont)
out$kirk_R <- as.vector(se.contrast(fk, as.matrix(cont)))
# a contrast that does not lie in the model space (fit without the interaction)
fk2 <- aov(score ~ A + B)
out$kirk_noint_cand <- hatsc(fk2, cont)
out$kirk_noint_R <- as.vector(se.contrast(fk2, as.matrix(cont)))
# a contrast on a weighted fit
wts <- rep(c(1, 2, 3), 12)
fkw <- aov(score ~ A * B, weights = wts)
out$kirkw_R <- as.vector(se.contrast(fkw, as.matrix(cont)))
Hw <- qr.Q(fkw$qr)[, seq_len(fkw$rank)]
sw <- sqrt(sum(wts * fkw$residuals^2) / fkw$df.residual)
out$kirkw_cand_a <- sw * sqrt(sum((t(Hw) %*% (sqrt(wts) * cont))^2))
out$kirkw_cand_b <- sw * sqrt(sum((t(Hw) %*% (cont / sqrt(wts)))^2))
# Yates, strata: the within-stratum candidate
Block <- gl(8, 4)
A2 <- factor(c(0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1,0,1))
B2 <- factor(c(0,0,1,1,0,0,1,1,0,1,0,1,1,0,1,0,0,0,1,1,0,0,1,1,0,0,1,1,0,0,1,1))
C2 <- factor(c(0,1,1,0,1,0,0,1,0,0,1,1,0,0,1,1,0,1,0,1,1,0,1,0,0,0,1,1,1,1,0,0))
Yield <- c(101, 373, 398, 291, 312, 106, 265, 450, 106, 306, 324, 449, 272, 89, 407, 338, 87, 324, 279, 471, 323, 128, 423, 334, 131, 103, 445, 437, 324, 361, 302, 272)
aovdat <- data.frame(Block, A = A2, B = B2, C = C2, Yield)
fy <- aov(Yield ~ A + B * C + Error(Block), data = aovdat)
sy <- summary(fy)
out$yates_summary <- lapply(sy, function(s) { t <- s[[1]]; list(rows = rownames(t), df = t[["Df"]], ss = t[["Sum Sq"]], ms = t[["Mean Sq"]]) })
fyw <- fy[["Within"]]
Hy <- qr.Q(fyw$qr)[, seq_len(fyw$rank)]
sigw <- sqrt(sum(fyw$residuals^2) / fyw$df.residual)
out$yates_sigma_within <- sigw
cont1 <- c(-1, 1)[A2] / 32
cont2 <- c(-1, 1)[B2] * c(-1, 1)[C2] / 32
out$yates_cand_Wplain <- sigw * c(sqrt(sum(cont1^2)), sqrt(sum(cont2^2)))
# the within stratum's rows are the data rotated by the block stratum's orthogonal complement: the model's columns
# in the within stratum are the data columns projected off the block means
Q <- diag(32) - tcrossprod(model.matrix(~ Block - 1)) / 4
wproj <- function(w) { Xw <- Q %*% model.matrix(~ A2 + B2 * C2)[, -1]; Hq <- qr.Q(qr(Xw)); sigw * sqrt(sum((t(Hq) %*% (Q %*% w))^2)) }
out$yates_cand_Wproj <- c(wproj(cont1), wproj(cont2))
out$yates_R <- as.vector(se.contrast(fy, as.matrix(cbind(cont1, cont2))))
# a term in two strata: npk with Error(block/(N + K))
fE <- aov(yield ~ N + K + Error(block / (N + K)), data = npk)
out$E2_summary <- lapply(summary(fE), function(s) { t <- s[[1]]; list(rows = rownames(t), df = t[["Df"]], ms = t[["Mean Sq"]]) })
wN <- ifelse(N == "0", -1 / 12, 1 / 12)
out$E2_R <- as.vector(se.contrast(fE, list(N == "0", N == "1")))
out$E2_R_K <- as.vector(se.contrast(fE, list(npk$K == "0", npk$K == "1")))
cat(toJSON(out, auto_unbox = TRUE, digits = NA, na = "string"))
