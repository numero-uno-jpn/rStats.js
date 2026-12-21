# levels 1.46.0 probe 1: survival functions with the event given by a label (Surv(time, status == "<1>")) and the
# groups in a given order (factor(g, levels = ...)): the "照合する R" of briefs/levels/design-a-levels.ja.md section 3
suppressPackageStartupMessages({ library(survival); library(coxme) })
options(digits = 15)
run <- function(label, expr) {
  w <- character(0)
  r <- withCallingHandlers(tryCatch(expr, error = function(e) paste("ERROR:", conditionMessage(e))),
    warning = function(m) { w <<- c(w, conditionMessage(m)); invokeRestart("muffleWarning") })
  cat(sprintf("%-30s %s%s\n", label, if (is.character(r)) paste(r, collapse = " ") else paste(sprintf("%.15g", r), collapse = " "),
    if (length(w)) paste0("  [W] ", paste(unique(w), collapse = " | ")) else ""))
}
time <- c(5, 8, 12, 12, 15, 20, 22, 25, 30, 31, 35, 40, 42, 45, 50, 60, 7, 18, 27, 33)
st <- c("dead", "alive", "dead", "dead", "alive", "dead", "dead", "alive", "dead", "alive",
        "dead", "dead", "alive", "dead", "alive", "alive", "dead", "alive", "dead", "dead")
x <- c(0.5, 1.2, -0.3, 0.8, 1.5, -1, 0.2, 0.9, -0.5, 1.1, 0.3, -0.8, 1.4, 0, -0.2, 0.6, 0.7, -0.4, 1, 0.1)
g <- rep(c("b", "a", "c", "a", "b"), 4)
id <- rep(c("p", "q", "r", "s", "t"), each = 4)
lv <- c("c", "a", "b")
gf <- factor(g, levels = lv)
ev <- st == "dead"
# survfit (arrays: status [alive, dead], group [c, a, b])
run("survfit surv", survfit(Surv(time, ev) ~ gf)$surv)
run("survfit strata", { f <- survfit(Surv(time, ev) ~ gf); f$strata })
run("survfit names", names(survfit(Surv(time, ev) ~ gf)$strata))
run("survdiff chisq", survdiff(Surv(time, ev) ~ gf)$chisq)
run("survdiff obs", survdiff(Surv(time, ev) ~ gf)$obs)
run("survdiff exp", survdiff(Surv(time, ev) ~ gf)$exp)
run("coxph arrays", { f <- coxph(Surv(time, ev) ~ x); c(coef(f), f$loglik) })
run("survreg arrays", { f <- survreg(Surv(time, ev) ~ x); c(coef(f), f$scale, f$loglik) })
# the reversed coding (alive the event) and numbers / logicals as the labels
run("coxph reversed", { f <- coxph(Surv(time, st == "alive") ~ x); c(coef(f), f$loglik) })
# formulas: Surv(time, status == "dead") with a factor in the given order
d <- data.frame(time, st, x, g, id)
run("coxph formula", { f <- coxph(Surv(time, st == "dead") ~ x + factor(g, levels = lv), data = d); c(coef(f), f$loglik) })
run("survreg formula", { f <- survreg(Surv(time, st == "dead") ~ x + factor(g, levels = lv), data = d); c(coef(f), f$scale, f$loglik) })
run("survfit formula", survfit(Surv(time, st == "dead") ~ factor(g, levels = lv), data = d)$surv)
run("survfit formula names", names(survfit(Surv(time, st == "dead") ~ factor(g, levels = lv), data = d)$strata))
run("coxph strata", { f <- coxph(Surv(time, st == "dead") ~ x + strata(factor(g, levels = lv)), data = d); c(coef(f), f$loglik) })
run("coxme formula", { f <- coxme(Surv(time, st == "dead") ~ x + (1 | id), data = d); c(fixef(f), VarCorr(f)$id, f$loglik) })
# a value not among the levels in a formula: R's factor() makes it NA and the row is dropped (the same as the subset)
st2 <- st; st2[c(3, 9)] <- "lost"
d2 <- data.frame(time, st = st2, x, g)
sub <- d2[st2 != "lost", ]
run("coxph unlisted subset", { f <- coxph(Surv(time, st == "dead") ~ x, data = sub); c(coef(f), f$loglik, f$n) })
run("coxph factor event", { f <- coxph(Surv(time, factor(st, levels = c("alive", "dead")) == "dead") ~ x, data = d2); c(coef(f), f$loglik, f$n) })
# survSplit with the event given by a label
run("survSplit event", { s <- survSplit(Surv(time, ev) ~ ., data = data.frame(time, ev = st == "dead", x), cut = c(10, 30)); as.numeric(s$ev) })
# an empty listed group: survfit and survdiff with factor(g, levels = c("c", "a", "b", "z"))
gz <- factor(g, levels = c("c", "a", "b", "z"))
run("survfit empty level", names(survfit(Surv(time, ev) ~ gz)$strata))
run("survdiff empty level", { r <- survdiff(Surv(time, ev) ~ gz); c(r$chisq, r$n) })
