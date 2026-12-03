# 1.34.1 fuzz135-realdata: typical calls on the data sets of R (datasets) and of the reference packages (survival,
# MASS, metadat, lme4), with their quirks: missing values, ties, ordered factors, empty cells, factors of many levels,
# unbalanced designs, nearly collinear columns, large values. Each data set is recorded once, under "datasets" (numeric
# columns as "%.17g" strings; a factor as its levels in order, whether it is ordered and its 1-based codes; a time
# series with its frequency and start; a table with its dimensions; a dist object with its size); each case names its
# data set and records the call (formula, options; R's names) and R's result ({ value, warnings } or
# { error, warnings }). test/fuzz135-realdata.test.ts builds the same data and makes the same call in rStats.js.
# Public calls only (experiments/check135-realdata-log.md).
suppressPackageStartupMessages({
  library(jsonlite); library(survival); library(MASS); library(metafor); library(lme4)
})
set.seed(135008)

num <- function(v) {
  v <- as.vector(v)
  if (is.logical(v)) return(I(v))
  I(ifelse(is.na(v) & !is.nan(v), "NA", ifelse(is.nan(v), "NaN", ifelse(is.infinite(v), ifelse(v > 0, "Inf", "-Inf"), sprintf("%.17g", as.double(v))))))
}
run <- function(expr) {
  w <- character(0)
  v <- withCallingHandlers(tryCatch(expr, error = function(e) structure(list(conditionMessage(e)), class = "fzerr")),
    warning = function(cnd) { w <<- c(w, conditionMessage(cnd)); invokeRestart("muffleWarning") })
  if (inherits(v, "fzerr")) list(error = v[[1]], warnings = I(unique(w))) else list(value = v, warnings = I(unique(w)))
}
byrow <- function(m) as.vector(t(as.matrix(m)))
# columns signed so that the entry of largest modulus is positive (principal components, factors, MDS axes)
signfix <- function(m) {
  m <- as.matrix(m)
  for (j in seq_len(ncol(m))) { k <- which.max(abs(m[, j])); if (m[k, j] < 0) m[, j] <- -m[, j] }
  m
}

# ---- the data sets, each recorded once ----
DATA <- list()
enccol <- function(v) {
  if (is.factor(v)) list(levels = I(levels(v)), ordered = is.ordered(v), codes = num(as.integer(v)))
  else if (is.character(v)) { f <- factor(v); list(levels = I(levels(f)), ordered = FALSE, codes = num(as.integer(f))) }
  else num(as.numeric(v))
}
reg <- function(name, d) {
  d <- as.data.frame(d)
  DATA[[name]] <<- list(kind = "frame", columns = lapply(d, enccol))
  d
}
regts <- function(name, x) {
  DATA[[name]] <<- list(kind = "ts", x = num(x), frequency = frequency(x), start = num(start(x)))
  invisible(x)
}
regtab <- function(name, t) {
  DATA[[name]] <<- list(kind = "table", counts = num(as.vector(t)), dim = dim(t),
    names = I(if (is.null(names(dimnames(t)))) rep("", length(dim(t))) else names(dimnames(t))),
    levels = lapply(unname(dimnames(t)), I))
  invisible(t)
}

cases <- list()
add <- function(fn, input, opts, value) cases[[length(cases) + 1]] <<- list(fn = fn, input = input, opts = opts, r = value)

# ---- recorders ----
lmsum <- function(f) {
  s <- summary(f)
  cf <- s$coefficients
  r <- list(coef = num(coef(f)), est = num(cf[, 1]), se = num(cf[, 2]), t = num(cf[, 3]), p = num(cf[, 4]), sigma = num(s$sigma),
    r2 = num(s$r.squared), adjr2 = num(s$adj.r.squared), df = f$df.residual, rank = f$rank, names = I(names(coef(f))))
  if (!is.null(s$fstatistic)) {
    r$f <- num(s$fstatistic)
    r$fp <- num(pf(s$fstatistic[1], s$fstatistic[2], s$fstatistic[3], lower.tail = FALSE))
  }
  r
}
tab <- function(a) {
  r <- list(rows = I(trimws(rownames(a))))
  for (nm in names(a)) r[[nm]] <- num(a[[nm]])
  r
}
infl <- function(f) list(hat = num(hatvalues(f)), rstandard = num(rstandard(f)), rstudent = num(rstudent(f)),
  cooks = num(cooks.distance(f)), dffits = num(dffits(f)), covratio = num(covratio(f)), dfbetas = num(dfbetas(f)))
glmsum <- function(f) {
  s <- summary(f)
  cf <- s$coefficients
  list(coef = num(coef(f)), se = num(cf[, 2]), stat = num(cf[, 3]), p = num(cf[, 4]), dispersion = num(s$dispersion),
    deviance = num(f$deviance), null = num(f$null.deviance), aic = num(f$aic), df = f$df.residual, dfnull = f$df.null,
    iter = f$iter, converged = f$converged, names = I(names(coef(f))))
}
aovtab <- function(f) {
  s <- summary(f)
  if (inherits(f, "aovlist")) {
    r <- list(strata = I(names(s)))
    for (k in seq_along(s)) {
      a <- s[[k]][[1]]
      r[[paste0(k, ".rows")]] <- I(trimws(rownames(a)))
      for (nm in names(a)) r[[paste0(k, ".", nm)]] <- num(a[[nm]])
    }
    r
  } else tab(s[[1]])
}
ht <- function(t) {
  force(t)
  r <- list(statistic = num(unname(t$statistic)), p = num(t$p.value))
  if (!is.null(t$parameter)) r$parameter <- num(unname(t$parameter))
  if (!is.null(t$conf.int)) r$conf <- num(t$conf.int)
  if (!is.null(t$estimate)) r$estimate <- num(unname(t$estimate))
  r
}
pw <- function(t) list(p = num(byrow(t$p.value)))
tuk <- function(fit) { m <- TukeyHSD(fit)[[1]]; list(diff = num(m[, 1]), lwr = num(m[, 2]), upr = num(m[, 3]), padj = num(m[, 4])) }
tuk2 <- function(fit, level) { m <- TukeyHSD(fit, conf.level = level)[[1]]; list(diff = num(m[, 1]), lwr = num(m[, 2]), upr = num(m[, 3]), padj = num(m[, 4])) }

# =====================================================================================================================
# ---- linear models: lm, anova, influence, confint ----
LMS <- list(
  list("longley", "Employed ~ ."),
  list("longley", "Employed ~ GNP + Unemployed + Armed.Forces + Population + Year"),
  list("longley", "GNP ~ Year + I(Year^2)"),
  list("airquality", "Ozone ~ Solar.R + Wind + Temp"),
  list("airquality", "log(Ozone) ~ Solar.R + Wind * Temp"),
  list("airquality", "Ozone ~ Wind + Temp + factor(Month)"),
  list("npk", "yield ~ block + N * P * K"),
  list("npk", "yield ~ block + N + P + K"),
  list("warpbreaks", "breaks ~ wool * tension"),
  list("ToothGrowth", "len ~ supp * factor(dose)"),
  list("ToothGrowth", "len ~ supp + log(dose)"),
  list("CO2", "uptake ~ Type * Treatment + log(conc)"),
  list("CO2", "uptake ~ Plant + log(conc)"),
  list("swiss", "Fertility ~ ."),
  list("swiss", "Fertility ~ Agriculture + Education + Catholic + Infant.Mortality"),
  list("stackloss", "stack.loss ~ ."),
  list("trees", "log(Volume) ~ log(Girth) + log(Height)"),
  list("trees", "Volume ~ Girth + I(Girth^2) + Height"),
  list("attitude", "rating ~ ."),
  list("LifeCycleSavings", "sr ~ pop15 + pop75 + dpi + ddpi"),
  list("cars", "dist ~ speed"),
  list("cars", "dist ~ poly(speed, 2)"),
  list("women", "weight ~ height + I(height^2)"),
  list("women", "weight ~ poly(height, 3)"),
  list("quakes", "mag ~ depth + stations"),
  list("PlantGrowth", "weight ~ group"),
  list("InsectSprays", "sqrt(count) ~ spray"),
  list("chickwts", "weight ~ feed"),
  list("esoph", "ncases / (ncases + ncontrols) ~ agegp + alcgp"),
  list("hills", "time ~ dist + climb"),
  list("cats", "Hwt ~ Bwt * Sex"),
  list("Cars93", "Price ~ Horsepower + Weight + Rear.seat.room + Luggage.room + Origin"),
  list("Cars93", "log(Price) ~ log(Horsepower) + Type"),
  list("Boston", "medv ~ crim + zn + indus + chas + nox + rm + age + dis + rad + tax + ptratio + black + lstat"),
  list("Boston", "log(medv) ~ log(lstat) + rm + I(rm^2) + chas + ptratio")
)

# data sets used by the linear models (and by later sections)
D <- list()
D$longley <- reg("longley", longley)
D$airquality <- reg("airquality", airquality)
D$npk <- reg("npk", npk)
D$warpbreaks <- reg("warpbreaks", warpbreaks)
D$ToothGrowth <- reg("ToothGrowth", ToothGrowth)
D$CO2 <- reg("CO2", as.data.frame(CO2))
D$swiss <- reg("swiss", swiss)
D$stackloss <- reg("stackloss", stackloss)
D$trees <- reg("trees", trees)
D$attitude <- reg("attitude", attitude)
D$LifeCycleSavings <- reg("LifeCycleSavings", LifeCycleSavings)
D$cars <- reg("cars", cars)
D$women <- reg("women", women)
D$quakes <- reg("quakes", quakes)
D$PlantGrowth <- reg("PlantGrowth", PlantGrowth)
D$InsectSprays <- reg("InsectSprays", InsectSprays)
D$chickwts <- reg("chickwts", chickwts)
D$esoph <- reg("esoph", esoph)
D$hills <- reg("hills", hills)
D$cats <- reg("cats", cats)
D$Cars93 <- reg("Cars93", Cars93[, c("Price", "Horsepower", "Weight", "Rear.seat.room", "Luggage.room", "Origin", "Type")])
D$Boston <- reg("Boston", Boston)

for (s in LMS) {
  d <- D[[s[[1]]]]; fm <- as.formula(s[[2]])
  inp <- list(data = s[[1]], formula = s[[2]])
  add("lm", inp, list(), run(lmsum(lm(fm, data = d))))
  add("anova.lm", inp, list(), run(tab(anova(lm(fm, data = d)))))
  add("influence.lm", inp, list(), run(infl(lm(fm, data = d))))
}
for (k in c(1, 4, 7, 14, 20, 30, 32)) {
  s <- LMS[[k]]; d <- D[[s[[1]]]]
  for (lev in c(0.95, 0.99)) {
    o <- if (lev == 0.95) list() else list(level = lev)
    add("confint.lm", list(data = s[[1]], formula = s[[2]]), o,
      run({ ci <- confint(lm(as.formula(s[[2]]), data = d), level = lev); list(lower = num(ci[, 1]), upper = num(ci[, 2])) }))
  }
}
# two nested fits
LM2 <- list(
  list("longley", "Employed ~ GNP + Year", "Employed ~ ."),
  list("airquality", "Ozone ~ Temp", "Ozone ~ Solar.R + Wind + Temp"),
  list("warpbreaks", "breaks ~ wool + tension", "breaks ~ wool * tension"),
  list("swiss", "Fertility ~ Education", "Fertility ~ ."),
  list("trees", "log(Volume) ~ log(Girth)", "log(Volume) ~ log(Girth) + log(Height)"),
  list("Cars93", "Price ~ Horsepower", "Price ~ Horsepower + Weight + Rear.seat.room"))
for (s in LM2) {
  d <- D[[s[[1]]]]
  add("anova.lm2", list(data = s[[1]], small = s[[2]], formula = s[[3]]), list(), run({
    f1 <- lm(as.formula(s[[3]]), data = d)
    dd <- d[complete.cases(d[, all.vars(terms(f1))]), ]
    f0 <- lm(as.formula(s[[2]]), data = dd)
    tab(anova(f0, f1))
  }))
}

# ---- glm ----
D$Insurance <- reg("Insurance", Insurance)
D$birthwt <- reg("birthwt", within(birthwt, { race <- factor(race, labels = c("white", "black", "other")) }))
D$quine <- reg("quine", quine)
D$UCBAdmissions.df <- reg("UCBAdmissions.df", as.data.frame(UCBAdmissions))
D$Titanic.df <- reg("Titanic.df", as.data.frame(Titanic))
GLMS <- list(
  list("esoph", "cbind(ncases, ncontrols) ~ agegp + tobgp * alcgp", "binomial", NULL, NULL, NULL),
  list("esoph", "cbind(ncases, ncontrols) ~ agegp + tobgp + alcgp", "binomial", NULL, NULL, NULL),
  list("esoph", "cbind(ncases, ncontrols) ~ agegp + alcgp", "binomial", "probit", NULL, NULL),
  list("esoph", "cbind(ncases, ncontrols) ~ agegp + alcgp", "quasibinomial", NULL, NULL, NULL),
  list("warpbreaks", "breaks ~ wool * tension", "poisson", NULL, NULL, NULL),
  list("warpbreaks", "breaks ~ wool + tension", "quasipoisson", NULL, NULL, NULL),
  list("warpbreaks", "breaks ~ wool + tension", "Gamma", "log", NULL, NULL),
  list("InsectSprays", "count ~ spray", "poisson", NULL, NULL, NULL),
  list("InsectSprays", "count ~ spray", "poisson", "sqrt", NULL, NULL),
  list("airquality", "Ozone ~ Solar.R + Wind + Temp", "Gamma", "log", NULL, NULL),
  list("airquality", "Ozone ~ Wind + Temp", "inverse.gaussian", "log", NULL, NULL),
  list("Insurance", "Claims ~ District + Group + Age", "poisson", NULL, NULL, "log(Holders)"),
  list("Insurance", "Claims ~ District + Group + Age", "quasipoisson", NULL, NULL, "log(Holders)"),
  list("birthwt", "low ~ age + lwt + race + smoke + ptl + ht + ui", "binomial", NULL, NULL, NULL),
  list("birthwt", "low ~ lwt + race + smoke", "binomial", "cloglog", NULL, NULL),
  list("quine", "Days ~ Eth + Sex + Age + Lrn", "poisson", NULL, NULL, NULL),
  list("quine", "Days ~ Eth * Lrn", "quasipoisson", NULL, NULL, NULL),
  list("UCBAdmissions.df", "Admit ~ Gender + Dept", "binomial", NULL, "Freq", NULL),
  list("UCBAdmissions.df", "Admit ~ Gender * Dept", "binomial", NULL, "Freq", NULL),
  list("UCBAdmissions.df", "Freq ~ Admit * Dept + Gender * Dept", "poisson", NULL, NULL, NULL),
  list("Titanic.df", "Survived ~ Class + Sex + Age", "binomial", NULL, "Freq", NULL),
  list("Titanic.df", "Survived ~ Class * Sex + Age", "binomial", NULL, "Freq", NULL),
  list("Titanic.df", "Freq ~ Class * Sex * Age + Survived * (Class + Sex + Age)", "poisson", NULL, NULL, NULL),
  list("quakes", "stations ~ mag", "poisson", NULL, NULL, NULL),
  list("CO2", "uptake ~ Type + Treatment + log(conc)", "gaussian", "log", NULL, NULL)
)
mkfam <- function(name, link) {
  if (is.null(link)) switch(name, gaussian = gaussian(), binomial = binomial(), quasibinomial = quasibinomial(),
    poisson = poisson(), quasipoisson = quasipoisson(), Gamma = Gamma(), inverse.gaussian = inverse.gaussian())
  else switch(name, gaussian = gaussian(link = link), binomial = binomial(link = link), quasibinomial = quasibinomial(link = link),
    poisson = poisson(link = link), quasipoisson = quasipoisson(link = link), Gamma = Gamma(link = link),
    inverse.gaussian = inverse.gaussian(link = link))
}
# the fit in the global environment (the follow-up functions re-evaluate its call)
fitglm <- function(s) {
  GD <<- D[[s[[1]]]]; GFM <<- as.formula(s[[2]], env = globalenv()); GFAM <<- mkfam(s[[3]], s[[4]])
  if (!is.null(s[[5]])) { GD$w__ <<- GD[[s[[5]]]]; glm(GFM, family = GFAM, data = GD, weights = w__) }
  else if (!is.null(s[[6]])) { GD$o__ <<- log(GD$Holders); glm(GFM, family = GFAM, data = GD, offset = o__) }
  else glm(GFM, family = GFAM, data = GD)
}
glminput <- function(s) {
  o <- list(family = s[[3]])
  if (!is.null(s[[4]])) o$link <- s[[4]]
  list(input = list(data = s[[1]], formula = s[[2]], weights = if (is.null(s[[5]])) NULL else s[[5]],
    offset = if (is.null(s[[6]])) NULL else s[[6]]), opts = o)
}
for (s in GLMS) {
  gi <- glminput(s)
  add("glm", gi$input, gi$opts, run(glmsum(fitglm(s))))
  test <- if (s[[3]] %in% c("quasibinomial", "quasipoisson", "Gamma", "gaussian", "inverse.gaussian")) "F" else "Chisq"
  add("anova.glm", gi$input, c(gi$opts, list(test = test)), run(tab(anova(fitglm(s), test = test))))
}
for (k in c(1, 5, 8, 12, 14, 18, 21)) {
  s <- GLMS[[k]]; gi <- glminput(s)
  add("influence.glm", gi$input, gi$opts, run({
    f <- fitglm(s)
    list(hat = num(hatvalues(f)), rstandard = num(rstandard(f)), rstudent = num(rstudent(f)), cooks = num(cooks.distance(f)))
  }))
  for (ty in c("deviance", "pearson", "working", "response"))
    add("residuals.glm", gi$input, c(gi$opts, list(type = ty)), run(list(res = num(residuals(fitglm(s), type = ty)))))
}

# ---- aov (with error strata) ----
AOVS <- list(
  list("npk", "yield ~ N * P * K + Error(block)"),
  list("npk", "yield ~ N + P + K + Error(block)"),
  list("npk", "yield ~ block + N * P + K"),
  list("warpbreaks", "breaks ~ wool + tension"),
  list("warpbreaks", "breaks ~ tension * wool"),
  list("ToothGrowth", "len ~ supp * factor(dose)"),
  list("CO2", "uptake ~ Type * Treatment + Error(Plant)"),
  list("CO2", "uptake ~ Type * Treatment * factor(conc) + Error(Plant)"),
  list("CO2", "uptake ~ Type * Treatment * factor(conc) + Error(Plant/factor(conc))"),
  list("InsectSprays", "count ~ spray"),
  list("chickwts", "weight ~ feed"),
  list("esoph", "ncontrols ~ agegp * alcgp")
)
for (s in AOVS) add("aov", list(data = s[[1]], formula = s[[2]]), list(), run(aovtab(aov(as.formula(s[[2]]), data = D[[s[[1]]]]))))

# ---- one-way comparisons ----
ONEWAY <- list(
  list("InsectSprays", "count", "spray"), list("chickwts", "weight", "feed"), list("PlantGrowth", "weight", "group"),
  list("warpbreaks", "breaks", "tension"), list("airquality", "Ozone", "Month"), list("airquality", "Solar.R", "Month"),
  list("CO2", "uptake", "Plant"), list("ToothGrowth", "len", "dose"), list("quakes", "mag", "stations"),
  list("esoph", "ncases", "agegp"))
ADJ <- c("holm", "bonferroni", "BH", "none", "hochberg", "hommel", "BY")
for (s in ONEWAY) {
  d <- D[[s[[1]]]]; y <- d[[s[[2]]]]; g <- d[[s[[3]]]]
  inp <- list(data = s[[1]], y = s[[2]], g = s[[3]])
  fm <- as.formula(paste(s[[2]], "~", s[[3]]))
  add("kruskal.test", inp, list(), run(ht(kruskal.test(fm, data = d))))
  add("bartlett.test", inp, list(), run(ht(bartlett.test(fm, data = d))))
  add("fligner.test", inp, list(), run(ht(fligner.test(fm, data = d))))
  add("oneway.test", inp, list(), run(ht(oneway.test(fm, data = d))))
  add("oneway.test", inp, list(var.equal = TRUE), run(ht(oneway.test(fm, data = d, var.equal = TRUE))))
  if (s[[1]] %in% c("quakes")) next
  add("TukeyHSD", inp, list(), run(tuk(aov(y ~ factor(g)))))
  add("TukeyHSD", inp, list(conf.level = 0.99), run(tuk2(aov(y ~ factor(g)), 0.99)))
  for (k in 1:3) {
    o <- list(p.adjust.method = ADJ[[(k + length(cases)) %% length(ADJ) + 1]])
    if (k == 2) o$pool.sd <- FALSE
    if (k == 3) o$alternative <- "less"
    add("pairwise.t.test", inp, o, run(pw(do.call(function(...) pairwise.t.test(y, g, ...), o))))
  }
  for (k in 1:2) {
    o <- list(p.adjust.method = ADJ[[(k + length(cases)) %% length(ADJ) + 1]])
    if (k == 2) o$exact <- FALSE
    add("pairwise.wilcox.test", inp, o, run(pw(do.call(function(...) pairwise.wilcox.test(y, g, ...), o))))
  }
}

# ---- Friedman and two-sample tests ----
D$warpbreaks.means <- reg("warpbreaks.means", aggregate(warpbreaks$breaks, by = list(w = warpbreaks$wool, t = warpbreaks$tension),
  FUN = function(v) mean(v)))
add("friedman.test", list(data = "warpbreaks.means", formula = "x ~ w | t"), list(),
  run(ht(friedman.test(x ~ w | t, data = D$warpbreaks.means))))
add("friedman.test", list(data = "warpbreaks.means", formula = "x ~ t | w"), list(),
  run(ht(friedman.test(x ~ t | w, data = D$warpbreaks.means))))
D$sleep <- reg("sleep", sleep)
TWO <- list(
  list("ToothGrowth", "len ~ supp", NULL), list("sleep", "extra ~ group", NULL), list("airquality", "Ozone ~ Month", c(5, 8)),
  list("airquality", "Temp ~ Month", c(6, 7)), list("PlantGrowth", "weight ~ group", c("trt1", "trt2")),
  list("chickwts", "weight ~ feed", c("horsebean", "linseed")), list("cats", "Bwt ~ Sex", NULL),
  list("InsectSprays", "count ~ spray", c("C", "D")))
twodata <- function(s) {
  d <- D[[s[[1]]]]
  if (!is.null(s[[3]])) { g <- all.vars(as.formula(s[[2]]))[2]; d <- d[d[[g]] %in% s[[3]], ]; d[[g]] <- factor(d[[g]]) }
  d
}
for (s in TWO) {
  d <- twodata(s); fm <- as.formula(s[[2]])
  inp <- list(data = s[[1]], formula = s[[2]], subset = if (is.null(s[[3]])) NULL else I(as.character(s[[3]])))
  add("t.test", inp, list(), run(ht(t.test(fm, data = d))))
  add("t.test", inp, list(var.equal = TRUE, alternative = "less"), run(ht(t.test(fm, data = d, var.equal = TRUE, alternative = "less"))))
  add("wilcox.test", inp, list(), run(ht(wilcox.test(fm, data = d))))
  add("wilcox.test", inp, list(conf.int = TRUE, exact = FALSE), run(ht(wilcox.test(fm, data = d, conf.int = TRUE, exact = FALSE))))
  add("wilcox.test", inp, list(conf.int = TRUE, correct = FALSE, conf.level = 0.9),
    run(ht(wilcox.test(fm, data = d, conf.int = TRUE, correct = FALSE, conf.level = 0.9))))
  add("var.test", inp, list(), run(ht(var.test(fm, data = d))))
  add("ks.test", inp, list(), run(ht(ks.test(fm, data = d))))
  add("ansari.test", inp, list(), run(ht(ansari.test(fm, data = d))))
}

# ---- correlation ----
CORS <- list(list("airquality", c("Ozone", "Solar.R", "Wind", "Temp")), list("longley", names(longley)),
  list("swiss", names(swiss)), list("attitude", names(attitude)), list("quakes", c("depth", "mag", "stations")),
  list("Cars93", c("Price", "Horsepower", "Weight", "Rear.seat.room", "Luggage.room")))
for (s in CORS) {
  m <- as.matrix(D[[s[[1]]]][, s[[2]]])
  for (meth in c("pearson", "spearman", "kendall")) for (use in c("everything", "complete.obs", "pairwise.complete.obs", "na.or.complete")) {
    if (use != "everything" && !anyNA(m)) next
    add("cor", list(data = s[[1]], cols = I(s[[2]])), list(method = meth, use = use), run(list(r = num(byrow(cor(m, method = meth, use = use))))))
  }
}
CORT <- list(list("airquality", "Ozone", "Temp"), list("airquality", "Solar.R", "Wind"), list("quakes", "depth", "mag"),
  list("faithful", "eruptions", "waiting"), list("longley", "GNP", "Employed"), list("cars", "speed", "dist"),
  list("trees", "Girth", "Height"))
D$faithful <- reg("faithful", faithful)
for (s in CORT) {
  x <- D[[s[[1]]]][[s[[2]]]]; y <- D[[s[[1]]]][[s[[3]]]]
  inp <- list(data = s[[1]], x = s[[2]], y = s[[3]])
  add("cor.test", inp, list(), run(ht(cor.test(x, y))))
  add("cor.test", inp, list(method = "spearman", exact = FALSE), run(ht(cor.test(x, y, method = "spearman", exact = FALSE))))
  add("cor.test", inp, list(method = "kendall", exact = FALSE), run(ht(cor.test(x, y, method = "kendall", exact = FALSE))))
  add("cor.test", inp, list(method = "spearman"), run(ht(cor.test(x, y, method = "spearman"))))
}

# ---- one sample: descriptive statistics, Shapiro-Wilk, Kolmogorov-Smirnov ----
D$precip <- reg("precip", data.frame(precip = as.vector(precip)))
D$rivers <- reg("rivers", data.frame(rivers = rivers))
D$islands <- reg("islands", data.frame(islands = as.vector(islands)))
D$Nile.df <- reg("Nile.df", data.frame(Nile = as.vector(Nile)))
ONE <- list(list("faithful", "eruptions"), list("faithful", "waiting"), list("precip", "precip"), list("quakes", "mag"),
  list("quakes", "depth"), list("airquality", "Ozone"), list("airquality", "Solar.R"), list("rivers", "rivers"),
  list("islands", "islands"), list("Nile.df", "Nile"), list("chickwts", "weight"), list("Boston", "medv"),
  list("Boston", "crim"), list("Cars93", "Luggage.room"))
for (s in ONE) {
  x <- D[[s[[1]]]][[s[[2]]]]
  inp <- list(data = s[[1]], x = s[[2]])
  for (ty in 1:9) add("quantile", inp, list(type = ty, na.rm = TRUE),
    run(list(q = num(quantile(x, c(0, 0.01, 0.1, 0.25, 0.5, 0.75, 0.9, 0.99, 1), type = ty, na.rm = TRUE, names = FALSE)))))
  add("fivenum", inp, list(), run(list(v = num(fivenum(x)))))
  add("mad", inp, list(na.rm = TRUE), run(list(v = num(mad(x, na.rm = TRUE)))))
  add("IQR", inp, list(na.rm = TRUE, type = 6), run(list(v = num(IQR(x, na.rm = TRUE, type = 6)))))
  add("shapiro.test", inp, list(), run(ht(shapiro.test(x))))
  xx <- x[!is.na(x)]; mu <- signif(mean(xx), 6); sg <- signif(sd(xx), 6)
  add("ks.test.pnorm", inp, list(mean = mu, sd = sg), run(ht(ks.test(xx, "pnorm", mean = mu, sd = sg))))
  for (br in c("Sturges", "Scott", "FD")) add("hist", inp, list(breaks = br), run({
    h <- hist(x, breaks = br, plot = FALSE)
    list(breaks = num(h$breaks), counts = num(h$counts), density = num(h$density), mids = num(h$mids))
  }))
  add("hist", inp, list(breaks = 7, right = FALSE), run({
    h <- hist(x, breaks = 7, right = FALSE, plot = FALSE)
    list(breaks = num(h$breaks), counts = num(h$counts), density = num(h$density), mids = num(h$mids))
  }))
  for (o in list(list(), list(bw = "nrd"), list(bw = "ucv"), list(bw = "bcv"), list(bw = "SJ"), list(bw = "SJ-dpi"),
    list(kernel = "epanechnikov", adjust = 0.5), list(kernel = "triangular", bw = "nrd", n = 64),
    list(kernel = "biweight", cut = 1), list(kernel = "cosine", from = 0))) {
    add("density", inp, c(o, list(na.rm = TRUE)), run({
      dd <- do.call(function(...) density(x, na.rm = TRUE, ...), o)
      idx <- seq(1, length(dd$x), by = 16)
      list(bw = num(dd$bw), x = num(dd$x[idx]), y = num(dd$y[idx]))
    }))
  }
  add("boxplot.stats", inp, list(), run({ b <- boxplot.stats(x); list(stats = num(b$stats), n = num(b$n), conf = num(b$conf), out = num(b$out)) }))
}

# ---- tables: chi-squared, Mantel-Haenszel, Fisher, loglin ----
TB <- list(HairEyeColor = HairEyeColor, UCBAdmissions = UCBAdmissions, Titanic = Titanic, occupationalStatus = occupationalStatus,
  VADeaths = VADeaths)
regtab("HairEyeColor", HairEyeColor)
regtab("UCBAdmissions", UCBAdmissions)
regtab("Titanic", Titanic)
regtab("occupationalStatus", occupationalStatus)
regtab("VADeaths", VADeaths)
TABS <- list(
  list("HairEyeColor", c(1, 2)), list("HairEyeColor", c(1, 3)), list("HairEyeColor", c(2, 3)),
  list("UCBAdmissions", c(1, 2)), list("UCBAdmissions", c(2, 3)), list("UCBAdmissions", c(1, 3)),
  list("Titanic", c(1, 4)), list("Titanic", c(2, 4)), list("Titanic", c(3, 4)), list("Titanic", c(1, 3)),
  list("occupationalStatus", c(1, 2)), list("VADeaths", c(1, 2)))
for (s in TABS) {
  t2 <- margin.table(TB[[s[[1]]]], s[[2]])
  inp <- list(data = s[[1]], margin = s[[2]])
  add("chisq.test", inp, list(), run(c(ht(chisq.test(t2)), list(expected = num(byrow(suppressWarnings(chisq.test(t2))$expected))))))
  add("chisq.test", inp, list(correct = FALSE), run(ht(chisq.test(t2, correct = FALSE))))
  if (all(dim(t2) == 2)) {
    add("fisher.test", inp, list(), run(ht(fisher.test(t2))))
    add("fisher.test", inp, list(alternative = "greater", conf.level = 0.9), run(ht(fisher.test(t2, alternative = "greater", conf.level = 0.9))))
    add("mcnemar.test", inp, list(), run(ht(mcnemar.test(t2))))
  }
}
# slices of the three-way tables (a 2 x 2 per department; one sex of HairEyeColor)
for (k in 1:6) {
  t2 <- UCBAdmissions[, , k]
  inp <- list(data = "UCBAdmissions", slice = k)
  add("chisq.test", inp, list(), run(ht(chisq.test(t2))))
  add("fisher.test", inp, list(), run(ht(fisher.test(t2))))
}
for (k in 1:2) add("chisq.test", list(data = "HairEyeColor", slice = k), list(), run(ht(chisq.test(HairEyeColor[, , k]))))
MH <- list(list("UCBAdmissions", c(1, 2, 3)), list("HairEyeColor", c(1, 2, 3)), list("HairEyeColor", c(3, 1, 2)),
  list("Titanic", c(2, 4, 1)), list("Titanic", c(3, 4, 1)), list("Titanic", c(2, 4, 3)))
for (s in MH) {
  t3 <- margin.table(TB[[s[[1]]]], s[[2]])
  inp <- list(data = s[[1]], perm = s[[2]])
  add("mantelhaen.test", inp, list(), run(ht(mantelhaen.test(t3))))
  if (all(dim(t3)[1:2] == 2)) {
    add("mantelhaen.test", inp, list(correct = FALSE), run(ht(mantelhaen.test(t3, correct = FALSE))))
    add("mantelhaen.test", inp, list(exact = TRUE), run(ht(mantelhaen.test(t3, exact = TRUE))))
  }
}
LOGLIN <- list(
  list("HairEyeColor", list(c(1, 2), c(1, 3), c(2, 3))), list("HairEyeColor", list(c(1, 2), 3)),
  list("HairEyeColor", list(1, 2, 3)), list("UCBAdmissions", list(c(1, 3), c(2, 3))),
  list("UCBAdmissions", list(c(1, 2), c(1, 3), c(2, 3))), list("Titanic", list(c(1, 2, 3), c(1, 4), c(2, 4), c(3, 4))),
  list("Titanic", list(c(1, 2, 3), 4)), list("Titanic", list(c(1, 2, 3), c(1, 2, 4), c(1, 3, 4), c(2, 3, 4))),
  list("occupationalStatus", list(1, 2)))
for (s in LOGLIN) {
  tb <- TB[[s[[1]]]]
  add("loglin", list(data = s[[1]], margin = lapply(s[[2]], I)), list(fit = TRUE), run({
    l <- loglin(tb, s[[2]], fit = TRUE, print = FALSE)
    list(lrt = num(l$lrt), pearson = num(l$pearson), df = num(l$df), fit = num(as.vector(l$fit)))
  }))
}

# ---- multivariate: principal components, clustering, scaling, factor analysis ----
D$USArrests <- reg("USArrests", USArrests)
DATA[["eurodist"]] <- list(kind = "dist", values = num(as.vector(eurodist)), size = attr(eurodist, "Size"))
DATA[["ability.cov"]] <- list(kind = "cov", cov = num(byrow(ability.cov$cov)), n = ability.cov$n.obs, p = ncol(ability.cov$cov))
MV <- list(list("USArrests", names(USArrests)), list("longley", names(longley)), list("swiss", names(swiss)),
  list("attitude", names(attitude)), list("LifeCycleSavings", names(LifeCycleSavings)), list("trees", names(trees)))
for (s in MV) {
  m <- as.matrix(D[[s[[1]]]][, s[[2]]])
  inp <- list(data = s[[1]], cols = I(s[[2]]))
  for (cr in c(FALSE, TRUE)) add("princomp", inp, list(cor = cr), run({
    p <- princomp(m, cor = cr)
    list(sdev = num(p$sdev), loadings = num(signfix(matrix(as.vector(p$loadings), nrow = nrow(p$loadings)))), center = num(p$center), scale = num(p$scale))
  }))
  for (sc in c(FALSE, TRUE)) add("prcomp", inp, list(scale. = sc), run({
    p <- prcomp(m, scale. = sc)
    list(sdev = num(p$sdev), rotation = num(signfix(p$rotation)))
  }))
  for (meth in c("complete", "average", "single", "ward.D2", "mcquitty", "centroid")) add("hclust", inp, list(method = meth), run({
    h <- hclust(dist(scale(m)), method = meth)
    list(merge = num(byrow(h$merge)), height = num(h$height), order = num(h$order))
  }))
  add("cmdscale", inp, list(k = 2), run({ cm <- cmdscale(dist(scale(m)), k = 2, eig = TRUE); list(points = num(signfix(cm$points)), eig = num(cm$eig), GOF = num(cm$GOF)) }))
}
for (meth in c("complete", "average", "single", "ward.D", "ward.D2", "mcquitty", "median", "centroid"))
  add("hclust", list(data = "eurodist"), list(method = meth), run({
    h <- hclust(eurodist, method = meth)
    list(merge = num(byrow(h$merge)), height = num(h$height), order = num(h$order))
  }))
for (k in 2:3) add("cmdscale", list(data = "eurodist"), list(k = k), run({ cm <- cmdscale(eurodist, k = k, eig = TRUE); list(points = num(signfix(cm$points)), eig = num(cm$eig), GOF = num(cm$GOF)) }))
add("cmdscale", list(data = "eurodist"), list(k = 2, add = TRUE), run({ cm <- cmdscale(eurodist, k = 2, eig = TRUE, add = TRUE); list(points = num(signfix(cm$points)), eig = num(cm$eig), GOF = num(cm$GOF), ac = num(cm$ac)) }))
fa <- function(f) list(uniquenesses = num(f$uniquenesses), loadings = num(signfix(matrix(as.vector(f$loadings), nrow = nrow(f$loadings)))),
  statistic = num(if (is.null(f$STATISTIC)) NA else f$STATISTIC), dof = num(f$dof), p = num(if (is.null(f$PVAL)) NA else f$PVAL))
for (nf in 1:2) for (rot in c("varimax", "promax", "none")) {
  if (nf == 1 && rot != "none") next
  add("factanal", list(data = "ability.cov"), list(factors = nf, rotation = rot),
    run(fa(factanal(factors = nf, covmat = ability.cov, rotation = rot))))
}
BCOLS <- names(Boston)[c(1, 3, 5, 6, 7, 8, 10, 11, 13, 14)]
for (s in list(list("attitude", 2), list("swiss", 2), list("LifeCycleSavings", 1), list("Boston", 3))) {
  cols <- names(D[[s[[1]]]])
  if (s[[1]] == "Boston") cols <- BCOLS
  m <- as.matrix(D[[s[[1]]]][, cols])
  for (rot in c("varimax", "promax")) add("factanal", list(data = s[[1]], cols = I(cols)), list(factors = s[[2]], rotation = rot),
    run(fa(factanal(m, factors = s[[2]], rotation = rot))))
}

# ---- nonlinear least squares with the self-start models ----
D$Puromycin <- reg("Puromycin", Puromycin)
D$DNase1 <- reg("DNase1", DNase[DNase$Run == "1", ])
D$BOD <- reg("BOD", BOD)
D$Orange <- reg("Orange", Orange)
D$Loblolly <- reg("Loblolly", Loblolly)
D$Theoph1 <- reg("Theoph1", Theoph[Theoph$Subject == "1", ])
D$Indometh1 <- reg("Indometh1", Indometh[Indometh$Subject == "1", ])
D$ChickWeight1 <- reg("ChickWeight1", ChickWeight[ChickWeight$Chick == "1", ])
NLS <- list(
  list("Puromycin", "rate ~ SSmicmen(conc, Vm, K)", NULL, "treated"),
  list("Puromycin", "rate ~ SSmicmen(conc, Vm, K)", NULL, "untreated"),
  list("Puromycin", "rate ~ Vm * conc / (K + conc)", list(Vm = 200, K = 0.1), NULL),
  list("DNase1", "density ~ SSlogis(log(conc), Asym, xmid, scal)", NULL, NULL),
  list("DNase1", "density ~ SSfpl(log(conc), A, B, xmid, scal)", NULL, NULL),
  list("DNase1", "density ~ Asym / (1 + exp((xmid - log(conc)) / scal))", list(Asym = 3, xmid = 0, scal = 1), NULL),
  list("BOD", "demand ~ SSasympOrig(Time, A, lrc)", NULL, NULL),
  list("Orange", "circumference ~ SSlogis(age, Asym, xmid, scal)", NULL, NULL),
  list("Loblolly", "height ~ SSasymp(age, Asym, R0, lrc)", NULL, NULL),
  list("Theoph1", "conc ~ SSfol(Dose, Time, lKe, lKa, lCl)", NULL, NULL),
  list("Indometh1", "conc ~ SSbiexp(time, A1, lrc1, A2, lrc2)", NULL, NULL),
  list("ChickWeight1", "weight ~ SSgompertz(Time, Asym, b2, b3)", NULL, NULL),
  list("ChickWeight1", "weight ~ SSlogis(Time, Asym, xmid, scal)", NULL, NULL),
  list("trees", "Volume ~ b0 * Girth^b1 * Height^b2", list(b0 = 0.002, b1 = 2, b2 = 1), NULL),
  list("cars", "dist ~ a * speed^b", list(a = 1, b = 1.5), NULL)
)
for (s in NLS) {
  d <- D[[s[[1]]]]
  if (!is.null(s[[4]])) d <- d[d$state == s[[4]], ]
  o <- if (is.null(s[[3]])) list() else list(start = s[[3]])
  add("nls", list(data = s[[1]], formula = s[[2]], state = s[[4]]), o, run({
    f <- if (is.null(s[[3]])) nls(as.formula(s[[2]]), data = d) else nls(as.formula(s[[2]]), data = d, start = s[[3]])
    sm <- summary(f)
    list(coef = num(coef(f)), se = num(sm$coefficients[, 2]), t = num(sm$coefficients[, 3]), sigma = num(sm$sigma),
      df = num(sm$df), deviance = num(deviance(f)))
  }))
}

# ---- smoothing ----
SM <- list(list("cars", "speed", "dist"), list("women", "height", "weight"), list("faithful", "eruptions", "waiting"),
  list("quakes", "depth", "mag"), list("airquality", "Temp", "Ozone"), list("LifeCycleSavings", "dpi", "sr"))
for (s in SM) {
  d <- D[[s[[1]]]]; ok <- !is.na(d[[s[[2]]]]) & !is.na(d[[s[[3]]]]); x <- d[[s[[2]]]][ok]; y <- d[[s[[3]]]][ok]
  inp <- list(data = s[[1]], x = s[[2]], y = s[[3]])
  for (o in list(list(), list(cv = TRUE), list(df = 5), list(spar = 0.5), list(df = 3, all.knots = TRUE))) {
    add("smooth.spline", inp, o, run({
      f <- do.call(function(...) smooth.spline(x, y, ...), o)
      list(x = num(f$x), y = num(f$y), df = num(f$df), lambda = num(f$lambda), cv.crit = num(f$cv.crit), pen.crit = num(f$pen.crit))
    }))
  }
  for (o in list(list(), list(span = 0.5, degree = 1), list(family = "symmetric"), list(surface = "direct"),
    list(span = 0.9, degree = 0))) {
    add("loess", inp, o, run({
      f <- do.call(function(...) loess(y ~ x, ...), o)
      list(fitted = num(fitted(f)), s = num(f$s), enp = num(f$enp), one.delta = num(f$one.delta), two.delta = num(f$two.delta),
        trace.hat = num(f$trace.hat))
    }))
  }
  for (o in list(list(), list(f = 0.3), list(f = 0.5, iter = 0))) add("lowess", inp, o, run({
    l <- do.call(function(...) lowess(x, y, ...), o); list(x = num(l$x), y = num(l$y))
  }))
  for (o in list(list(), list(bass = 5), list(span = 0.3))) add("supsmu", inp, o, run({
    l <- do.call(function(...) supsmu(x, y, ...), o); list(x = num(l$x), y = num(l$y))
  }))
}

# ---- time series ----
regts("presidents", presidents); regts("UKgas", UKgas); regts("JohnsonJohnson", JohnsonJohnson)
regts("sunspot.year", sunspot.year); regts("BJsales", BJsales); regts("UKDriverDeaths", UKDriverDeaths)
regts("nhtemp", nhtemp); regts("WWWusage", WWWusage); regts("discoveries", discoveries); regts("lynx", lynx)
regts("ldeaths", ldeaths); regts("LakeHuron", LakeHuron); regts("treering", treering); regts("Nile", Nile)
regts("co2", co2); regts("AirPassengers", AirPassengers); regts("nottem", nottem); regts("lh", lh)
regts("USAccDeaths", USAccDeaths)
DATA[["Seatbelts"]] <- list(kind = "frame", columns = list(drivers = num(Seatbelts[, "drivers"]), law = num(Seatbelts[, "law"]),
  PetrolPrice = num(Seatbelts[, "PetrolPrice"])))
TS <- list(presidents = presidents, UKgas = UKgas, JohnsonJohnson = JohnsonJohnson, sunspot.year = sunspot.year,
  BJsales = BJsales, UKDriverDeaths = UKDriverDeaths, nhtemp = nhtemp, WWWusage = WWWusage, discoveries = discoveries,
  lynx = lynx, ldeaths = ldeaths, LakeHuron = LakeHuron, treering = treering, Nile = Nile, co2 = co2,
  AirPassengers = AirPassengers, nottem = nottem, lh = lh, USAccDeaths = USAccDeaths)
arv <- function(f) list(coef = num(coef(f)), sigma2 = num(f$sigma2), loglik = num(f$loglik), aic = num(f$aic),
  var = num(byrow(f$var.coef)), residuals = num(residuals(f)))
ARIMA <- list(
  list("presidents", list(order = c(1, 0, 0))), list("presidents", list(order = c(3, 0, 0))),
  list("presidents", list(order = c(1, 0, 1), method = "ML")),
  list("lh", list(order = c(1, 0, 1))), list("lh", list(order = c(3, 0, 0), method = "CSS")),
  list("LakeHuron", list(order = c(2, 0, 0))), list("LakeHuron", list(order = c(1, 1, 1))),
  list("BJsales", list(order = c(0, 1, 1))), list("BJsales", list(order = c(1, 1, 1))), list("BJsales", list(order = c(0, 2, 2))),
  list("WWWusage", list(order = c(3, 1, 0))), list("WWWusage", list(order = c(1, 1, 1))),
  list("Nile", list(order = c(0, 1, 1))), list("nhtemp", list(order = c(1, 0, 0))),
  list("lynx", list(order = c(2, 0, 0))), list("sunspot.year", list(order = c(2, 0, 0))), list("sunspot.year", list(order = c(9, 0, 0))),
  list("USAccDeaths", list(order = c(0, 1, 1), seasonal = c(0, 1, 1))),
  list("ldeaths", list(order = c(1, 0, 0), seasonal = c(1, 1, 0))),
  list("UKDriverDeaths", list(order = c(1, 0, 0), seasonal = c(0, 1, 1))),
  list("JohnsonJohnson", list(order = c(0, 1, 1), seasonal = c(0, 1, 1))),
  list("AirPassengers", list(order = c(0, 1, 1), seasonal = c(0, 1, 1))),
  list("co2", list(order = c(1, 1, 1), seasonal = c(0, 1, 1))),
  list("discoveries", list(order = c(1, 0, 0), include.mean = FALSE)))
for (s in ARIMA) {
  x <- TS[[s[[1]]]]; o <- s[[2]]
  xx <- if (s[[1]] %in% c("AirPassengers", "JohnsonJohnson", "UKDriverDeaths")) log(x) else x
  oo <- o; if (!is.null(oo$seasonal)) oo$seasonal <- list(order = oo$seasonal)
  add("arima", list(data = s[[1]], log = s[[1]] %in% c("AirPassengers", "JohnsonJohnson", "UKDriverDeaths")), o,
    run(arv(do.call(function(...) arima(xx, ...), oo))))
}
add("arima", list(data = "LakeHuron", xreg = "time"), list(order = c(2, 0, 0)),
  run(arv(arima(LakeHuron, order = c(2, 0, 0), xreg = time(LakeHuron) - 1920))))
add("arima", list(data = "Seatbelts", xreg = "law", log10 = TRUE), list(order = c(1, 0, 0), seasonal = c(1, 0, 0)),
  run(arv(arima(log10(Seatbelts[, "drivers"]), order = c(1, 0, 0), seasonal = list(order = c(1, 0, 0)), xreg = Seatbelts[, "law"]))))
for (nm in c("lh", "sunspot.year", "lynx", "LakeHuron", "treering", "discoveries", "nhtemp", "WWWusage")) {
  x <- TS[[nm]]
  for (meth in c("yule-walker", "burg", "ols", "mle")) {
    if (meth == "mle" && nm == "treering") next
    o <- list(method = meth, order.max = if (nm == "treering") 8 else 10)
    add("ar", list(data = nm, log10 = nm == "lynx"), o, run({
      f <- ar(if (nm == "lynx") log10(x) else x, method = meth, order.max = o$order.max)
      list(order = num(f$order), ar = num(f$ar), var.pred = num(f$var.pred), x.mean = num(f$x.mean), aic = num(f$aic))
    }))
  }
}
for (nm in c("presidents", "lh", "discoveries", "UKgas", "nhtemp", "ldeaths", "treering")) {
  x <- TS[[nm]]; na <- if (anyNA(x)) "pass" else NULL
  for (ty in c("correlation", "covariance", "partial")) add("acf", list(data = nm), list(type = ty, lag.max = 20, na.action = na), run({
    a <- if (anyNA(x)) acf(x, type = ty, lag.max = 20, na.action = function(v) na.pass(v), plot = FALSE) else acf(x, type = ty, lag.max = 20, plot = FALSE)
    list(acf = num(a$acf))
  }))
}
for (s in list(list("Nile", "level"), list("nhtemp", "level"), list("LakeHuron", "trend"), list("UKgas", "BSM"),
  list("presidents", "level"), list("JohnsonJohnson", "BSM"), list("lh", "level"))) {
  x <- TS[[s[[1]]]]; lg <- s[[1]] %in% c("UKgas", "JohnsonJohnson")
  add("StructTS", list(data = s[[1]], log10 = lg), list(type = s[[2]]), run({
    f <- StructTS(if (lg) log10(x) else x, type = s[[2]])
    list(coef = num(f$coef), loglik = num(f$loglik))
  }))
}
hwv <- function(f) list(alpha = num(f$alpha), beta = num(f$beta), gamma = num(f$gamma), coefficients = num(f$coefficients), SSE = num(f$SSE))
for (s in list(list("co2", list()), list("AirPassengers", list(seasonal = "multiplicative")), list("UKgas", list(seasonal = "multiplicative")),
  list("UKDriverDeaths", list()), list("nottem", list()), list("USAccDeaths", list()), list("JohnsonJohnson", list(seasonal = "multiplicative")),
  list("Nile", list(gamma = FALSE, beta = FALSE)), list("BJsales", list(gamma = FALSE)), list("nhtemp", list(gamma = FALSE, beta = FALSE)),
  list("LakeHuron", list(gamma = FALSE)), list("ldeaths", list(seasonal = "multiplicative")))) {
  x <- TS[[s[[1]]]]
  r <- run(hwv(do.call(function(...) HoltWinters(x, ...), s[[2]])))
  add("HoltWinters", list(data = s[[1]]), s[[2]], r)
}
for (s in list(list("co2", list(s.window = "periodic")), list("co2", list(s.window = 13)), list("nottem", list(s.window = "periodic")),
  list("nottem", list(s.window = 7, robust = TRUE)), list("UKDriverDeaths", list(s.window = 9)), list("UKgas", list(s.window = "periodic")),
  list("ldeaths", list(s.window = 5, t.window = 15)), list("AirPassengers", list(s.window = "periodic", robust = TRUE)),
  list("USAccDeaths", list(s.window = 11)))) {
  x <- TS[[s[[1]]]]
  r <- run({ f <- do.call(function(...) stl(x, ...), s[[2]]); tt <- f$time.series
    list(seasonal = num(tt[, 1]), trend = num(tt[, 2]), remainder = num(tt[, 3])) })
  add("stl", list(data = s[[1]]), s[[2]], r)
}
for (s in list(list("co2", "additive"), list("AirPassengers", "multiplicative"), list("UKgas", "multiplicative"), list("nottem", "additive"),
  list("UKDriverDeaths", "additive"), list("JohnsonJohnson", "multiplicative"), list("USAccDeaths", "additive"), list("ldeaths", "additive"))) {
  x <- TS[[s[[1]]]]
  add("decompose", list(data = s[[1]]), list(type = s[[2]]), run({ f <- decompose(x, type = s[[2]])
    list(seasonal = num(f$seasonal), trend = num(f$trend), random = num(f$random), figure = num(f$figure)) }))
}

# ---- survival ----
D$lung <- reg("lung", lung)
D$veteran <- reg("veteran", veteran)
D$ovarian <- reg("ovarian", ovarian)
D$pbc <- reg("pbc", pbc[, c("time", "status", "trt", "age", "sex", "edema", "bili", "albumin", "protime", "stage")])
D$kidney <- reg("kidney", kidney)
D$rats <- reg("rats", rats)
D$heart <- reg("heart", heart)
D$colon2 <- reg("colon2", colon[colon$etype == 2, c("time", "status", "rx", "sex", "age", "obstruct", "nodes", "extent", "differ")])
coxv <- function(fit) {
  force(fit)
  sm <- summary(fit); ct <- sm$coefficients
  r <- list(coef = num(coef(fit)), loglik = num(fit$loglik), n = num(fit$n), nevent = num(fit$nevent),
    se = num(ct[, "se(coef)"]), z = num(ct[, "z"]), p = num(ct[, ncol(ct)]),
    logtest = num(sm$logtest), sctest = num(sm$sctest), waldtest = num(sm$waldtest))
  if (!is.null(fit$naive.var)) r$robust.se <- num(ct[, "robust se"])
  r
}
COX <- list(
  list("lung", "Surv(time, status) ~ age + sex + ph.ecog"), list("lung", "Surv(time, status) ~ age + sex + ph.karno + wt.loss"),
  list("lung", "Surv(time, status) ~ sex + strata(ph.ecog)"), list("lung", "Surv(time, status) ~ age + factor(ph.ecog)"),
  list("lung", "Surv(time, status) ~ sex + meal.cal + pat.karno"),
  list("veteran", "Surv(time, status) ~ trt + celltype + karno + diagtime + age + prior"),
  list("veteran", "Surv(time, status) ~ celltype + karno + strata(trt)"),
  list("ovarian", "Surv(futime, fustat) ~ age + ecog.ps"), list("ovarian", "Surv(futime, fustat) ~ rx + age + resid.ds"),
  list("pbc", "Surv(time, status == 2) ~ age + edema + log(bili) + log(albumin) + log(protime)"),
  list("pbc", "Surv(time, status == 2) ~ trt + age + sex + stage"),
  list("kidney", "Surv(time, status) ~ age + sex + disease"), list("kidney", "Surv(time, status) ~ age + sex + cluster(id)"),
  list("rats", "Surv(time, status) ~ rx + cluster(litter)"), list("rats", "Surv(time, status) ~ rx + sex + strata(sex)"),
  list("heart", "Surv(start, stop, event) ~ age + year + surgery + transplant"),
  list("heart", "Surv(start, stop, event) ~ age + transplant + cluster(id)"),
  list("colon2", "Surv(time, status) ~ rx + sex + age + obstruct + nodes + factor(extent)"))
for (s in COX) for (ties in c("efron", "breslow", "exact")) {
  if (ties == "exact" && s[[1]] %in% c("colon2", "pbc", "heart", "lung", "rats", "veteran")) next
  d <- D[[s[[1]]]]
  add("coxph", list(data = s[[1]], formula = s[[2]]), list(ties = ties), run(coxv(coxph(as.formula(s[[2]]), data = d, ties = ties))))
}
SDIFF <- list(list("lung", "Surv(time, status) ~ sex"), list("lung", "Surv(time, status) ~ ph.ecog"), list("veteran", "Surv(time, status) ~ celltype"),
  list("ovarian", "Surv(futime, fustat) ~ rx"), list("pbc", "Surv(time, status == 2) ~ trt"), list("colon2", "Surv(time, status) ~ rx"),
  list("kidney", "Surv(time, status) ~ disease"), list("rats", "Surv(time, status) ~ rx"))
for (s in SDIFF) for (rho in c(0, 1)) {
  d <- D[[s[[1]]]]
  add("survdiff", list(data = s[[1]], formula = s[[2]]), list(rho = rho), run({
    f <- survdiff(as.formula(s[[2]]), data = d, rho = rho)
    list(n = num(f$n), obs = num(f$obs), exp = num(f$exp), chisq = num(f$chisq), pvalue = num(f$pvalue))
  }))
}
for (s in SDIFF) for (ct in c("log", "log-log", "plain")) {
  d <- D[[s[[1]]]]
  add("survfit", list(data = s[[1]], formula = s[[2]]), list(conf.type = ct), run({
    f <- survfit(as.formula(s[[2]]), data = d, conf.type = ct)
    sm <- summary(f); tb <- sm$table
    list(time = num(sm$time), n.risk = num(sm$n.risk), n.event = num(sm$n.event), surv = num(sm$surv), std.err = num(sm$std.err),
      lower = num(sm$lower), upper = num(sm$upper), median = num(tb[, "median"]), lcl = num(tb[, grep("LCL$", colnames(tb))]),
      ucl = num(tb[, grep("UCL$", colnames(tb))]))
  }))
}
SREG <- list(list("lung", "Surv(time, status) ~ age + sex"), list("lung", "Surv(time, status) ~ age + sex + ph.ecog"),
  list("veteran", "Surv(time, status) ~ trt + celltype + karno"), list("ovarian", "Surv(futime, fustat) ~ ecog.ps + rx"),
  list("pbc", "Surv(time, status == 2) ~ age + log(bili) + edema"), list("kidney", "Surv(time, status) ~ age + sex"),
  list("rats", "Surv(time, status) ~ rx + sex"))
for (s in SREG) for (dist in c("weibull", "exponential", "lognormal", "loglogistic")) {
  d <- D[[s[[1]]]]
  add("survreg", list(data = s[[1]], formula = s[[2]]), list(dist = dist), run({
    f <- survreg(as.formula(s[[2]]), data = d, dist = dist); sm <- summary(f)
    list(coef = num(coef(f)), scale = num(f$scale), loglik = num(f$loglik), se = num(sm$table[, 2]), p = num(sm$table[, 4]))
  }))
}

# ---- meta-analysis (metadat) ----
hk <- metadat::dat.hackshaw1998; nm99 <- metadat::dat.normand1999; mo <- metadat::dat.molloy2014
pr <- metadat::dat.pritz1997; rb <- metadat::dat.raudenbush1985; cr <- metadat::dat.colditz1994
D$hackshaw <- reg("hackshaw", hk[, c("yi", "vi")])
D$normand <- reg("normand", nm99[, c("n1i", "m1i", "sd1i", "n2i", "m2i", "sd2i")])
D$molloy <- reg("molloy", mo[, c("ri", "ni")])
D$pritz <- reg("pritz", pr[, c("xi", "ni")])
D$raudenbush <- reg("raudenbush", rb[, c("yi", "vi", "weeks")])
D$colditz <- reg("colditz", cr[, c("tpos", "tneg", "cpos", "cneg", "year")])
esv <- function(e) list(yi = num(e$yi), vi = num(e$vi))
ESC <- list(
  list("normand", "MD", list()), list("normand", "SMD", list()), list("molloy", "ZCOR", list()), list("pritz", "PLO", list()),
  list("colditz", "RR", list()), list("colditz", "OR", list()), list("colditz", "RD", list()), list("colditz", "PETO", list()))
escargs <- function(dn) {
  d <- D[[dn]]
  switch(dn, normand = list(n1i = d$n1i, m1i = d$m1i, sd1i = d$sd1i, n2i = d$n2i, m2i = d$m2i, sd2i = d$sd2i),
    molloy = list(ri = d$ri, ni = d$ni), pritz = list(xi = d$xi, ni = d$ni),
    colditz = list(ai = d$tpos, bi = d$tneg, ci = d$cpos, di = d$cneg))
}
for (s in ESC) add("escalc", list(data = s[[1]]), list(measure = s[[2]]),
  run(esv(do.call(function(...) escalc(measure = s[[2]], ...), escargs(s[[1]])))))
rmav <- function(f) list(tau2 = num(f$tau2), se.tau2 = num(f$se.tau2), QE = num(f$QE), QEp = num(f$QEp), I2 = num(f$I2), H2 = num(f$H2),
  beta = num(f$beta), se = num(f$se), zval = num(f$zval), pval = num(f$pval), ci.lb = num(f$ci.lb), ci.ub = num(f$ci.ub),
  QM = num(f$QM), QMp = num(f$QMp))
METHODS <- c("REML", "DL", "ML", "PM", "EB", "HE", "SJ", "HS")
for (dn in c("hackshaw", "normand", "molloy", "pritz", "raudenbush", "colditz")) {
  if (dn %in% c("hackshaw", "raudenbush")) { yi <- D[[dn]]$yi; vi <- D[[dn]]$vi }
  else { e <- do.call(function(...) escalc(measure = switch(dn, normand = "SMD", molloy = "ZCOR", pritz = "PLO", colditz = "RR"), ...), escargs(dn)); yi <- e$yi; vi <- e$vi }
  for (meth in METHODS) for (tst in c("z", "knha")) {
    if (tst == "knha" && !(meth %in% c("REML", "DL"))) next
    add("rma", list(data = dn), list(method = meth, test = tst), run(rmav(rma(yi, vi, method = meth, test = tst))))
  }
  if (dn == "raudenbush") for (meth in c("REML", "ML", "DL")) add("rma", list(data = dn, mods = "weeks"), list(method = meth),
    run(rmav(rma(yi, vi, mods = ~ weeks, data = D$raudenbush, method = meth))))
  if (dn == "colditz") for (meth in c("REML", "ML")) add("rma", list(data = dn, mods = "year"), list(method = meth),
    run(rmav(rma(yi, vi, mods = ~ year, data = D$colditz, method = meth))))
}

# ---- mixed models (lme4) ----
D$Dyestuff <- reg("Dyestuff", Dyestuff)
D$Dyestuff2 <- reg("Dyestuff2", Dyestuff2)
D$Penicillin <- reg("Penicillin", Penicillin)
D$Pastes <- reg("Pastes", Pastes)
D$cake <- reg("cake", cake)
D$grouseticks <- reg("grouseticks", grouseticks[, c("TICKS", "BROOD", "LOCATION", "YEAR", "cHEIGHT")])
lmerv <- function(f) {
  sm <- summary(f)
  list(fixef = num(fixef(f)), se = num(sm$coefficients[, 2]), theta = num(getME(f, "theta")), sigma = num(sigma(f)),
    logLik = num(logLik(f)), deviance = num(if (isREML(f)) REMLcrit(f) else deviance(f)))
}
LMER <- list(
  list("Dyestuff", "Yield ~ 1 + (1 | Batch)"), list("Dyestuff2", "Yield ~ 1 + (1 | Batch)"),
  list("Penicillin", "diameter ~ 1 + (1 | plate) + (1 | sample)"), list("Pastes", "strength ~ 1 + (1 | batch/cask)"),
  list("cake", "angle ~ recipe * temperature + (1 | recipe:replicate)"), list("cake", "angle ~ recipe + temp + (1 | replicate)"),
  list("CO2", "uptake ~ Type * Treatment + log(conc) + (1 | Plant)"))
for (s in LMER) for (reml in c(TRUE, FALSE)) add("lmer", list(data = s[[1]], formula = s[[2]]), list(REML = reml),
  run(lmerv(lmer(as.formula(s[[2]]), data = D[[s[[1]]]], REML = reml))))
glmerv <- function(f) {
  sm <- summary(f)
  list(fixef = num(fixef(f)), se = num(sm$coefficients[, 2]), theta = num(getME(f, "theta")), logLik = num(logLik(f)))
}
GLMER <- list(
  list("grouseticks", "TICKS ~ YEAR + cHEIGHT + (1 | BROOD)", "poisson", 1),
  list("grouseticks", "TICKS ~ YEAR + cHEIGHT + (1 | BROOD) + (1 | LOCATION)", "poisson", 1),
  list("esoph", "cbind(ncases, ncontrols) ~ agegp + (1 | alcgp)", "binomial", 1),
  list("esoph", "cbind(ncases, ncontrols) ~ agegp + (1 | alcgp)", "binomial", 5),
  list("Insurance", "Claims ~ Age + offset(log(Holders)) + (1 | District)", "poisson", 1))
for (s in GLMER) add("glmer", list(data = s[[1]], formula = s[[2]]), list(family = s[[3]], nAGQ = s[[4]]), run({
  fam <- if (s[[3]] == "poisson") poisson() else binomial()
  glmerv(glmer(as.formula(s[[2]]), data = D[[s[[1]]]], family = fam, nAGQ = s[[4]]))
}))

cat(toJSON(list(R = R.version.string, packages = list(survival = as.character(packageVersion("survival")),
  MASS = as.character(packageVersion("MASS")), metafor = as.character(packageVersion("metafor")),
  metadat = as.character(packageVersion("metadat")), lme4 = as.character(packageVersion("lme4"))),
  datasets = DATA, cases = cases), auto_unbox = TRUE, digits = NA, null = "null", na = "string"))
