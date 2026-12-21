# 1.35.0 mixed (experiments/feat135-mixed-log.md): sim1's open points. (a) newparams with re.form = NULL: are the
# random effects Λ(θ_new) times the fit's spherical modes, or the conditional modes recomputed at the new parameters?
# (b) the order of the new effects for newdata's levels (appearance or sorted), (c) binomial sizes with newdata.
suppressPackageStartupMessages(library(lme4))
sl <- as.data.frame(sleepstudy); sl$Subject <- as.character(sl$Subject)
fm <- lmer(Reaction ~ Days + (Days | Subject), sl)
np <- list(theta=c(0.5, 0.1, 0.2), beta=c(250, 10), sigma=20)
lam <- function(theta) matrix(c(theta[1], theta[2], 0, theta[3]), 2)
p2 <- predict(fm, newparams=np, re.form=NULL); fx <- predict(fm, newparams=np, re.form=NA)
re <- as.matrix(ranef(fm)$Subject); subj <- rownames(re)
lfit <- lam(getME(fm, "theta"))
# H1: spherical modes of the fit u = Λ_fit^-1 b / sigma_fit, then b_new = sigma_new Λ_new u
u <- t(solve(lfit, t(re))) / sigma(fm)
b1 <- np$sigma * t(lam(np$theta) %*% t(u))
# H2: the conditional modes at the new parameters: b = Λ (Λ'Z'ZΛ + I)^-1 Λ'Z'(y - Xβ), per subject (block diagonal)
b2 <- t(sapply(subj, function(s) { d <- sl[sl$Subject == s, ]; Z <- cbind(1, d$Days); L <- lam(np$theta)
  as.vector(L %*% solve(t(L) %*% t(Z) %*% Z %*% L + diag(2), t(L) %*% t(Z) %*% (d$Reaction - np$beta[1] - np$beta[2] * d$Days))) }))
zb <- function(b) b[match(sl$Subject, subj), 1] + b[match(sl$Subject, subj), 2] * sl$Days
cat("a. predict(newparams, NULL) - fixed: H1 (Λ_new ũ_fit)", max(abs(p2 - fx - zb(b1))), " H2 (modes at new params)", max(abs(p2 - fx - zb(b2))),
    " H0 (fitted b)", max(abs(p2 - fx - zb(re))), "\n")
# H3: Λ_new ũ without the sigma factor (u on the scale of the fit's b / Λ_fit)
b3 <- t(lam(np$theta) %*% t(t(solve(lfit, t(re)))))
cat("a. H3 (Λ_new Λ_fit^-1 b, no sigma)", max(abs(p2 - fx - zb(b3))), "\n")
# (a') glmer: cbpp with newparams theta 0.3
cb <- as.data.frame(cbpp); cb$herd <- as.character(cb$herd); cb$failures <- cb$size - cb$incidence
gm <- glmer(cbind(incidence, failures) ~ period + (1 | herd), data=cb, family=binomial)
npg <- list(theta=0.3, beta=c(-1, -0.5, -0.5, -1))
pg <- predict(gm, newparams=npg, re.form=NULL); fg <- predict(gm, newparams=npg, re.form=NA)
rg <- ranef(gm)$herd[, 1]; names(rg) <- rownames(ranef(gm)$herd)
cat("a'. glmer: H1 (0.3 ũ)", max(abs(pg - fg - (0.3 * rg / getME(gm, "theta"))[cb$herd])), " H0 (fitted b)", max(abs(pg - fg - rg[cb$herd])), "\n")
sg <- simulate(gm, nsim=1, seed=11, newparams=npg, re.form=NULL)
set.seed(11); ag <- rbinom(56, cb$size, plogis(pg))
cat("a'. glmer simulate(newparams, NULL) = rbinom(predict(newparams, NULL)):", identical(as.numeric(sg[[1]][, 1]), as.numeric(ag)), "\n")
# (b) levels in newdata out of sorted order, two terms (Penicillin: plate and sample)
pen <- as.data.frame(Penicillin); pen$plate <- as.character(pen$plate); pen$sample <- as.character(pen$sample)
pm <- lmer(diameter ~ (1 | plate) + (1 | sample), pen)
nd <- pen[c(30, 2, 77, 5, 100), ]; nd$plate[5] <- "zz"
s <- simulate(pm, nsim=1, seed=12, newdata=nd, allow.new.levels=TRUE); fxp <- predict(pm, newdata=nd, re.form=NA)
th <- getME(pm, "theta"); sg2 <- sigma(pm)   # theta order: plate first or sample first?
cat("b. theta names:", names(th), " newdata plates", nd$plate, " samples", nd$sample, "\n")
try_order <- function(pl, sa, plateFirst) { set.seed(12)
  if (plateFirst) { bp <- sg2 * th[grep("plate", names(th))] * rnorm(length(pl)); bsam <- sg2 * th[grep("sample", names(th))] * rnorm(length(sa)) } else {
    bsam <- sg2 * th[grep("sample", names(th))] * rnorm(length(sa)); bp <- sg2 * th[grep("plate", names(th))] * rnorm(length(pl)) }
  names(bp) <- pl; names(bsam) <- sa
  max(abs(s[[1]] - rnorm(nrow(nd), fxp + bp[nd$plate] + bsam[nd$sample], sg2))) }
for (o in list(list("sorted", sort(unique(nd$plate)), sort(unique(nd$sample))), list("appearance", unique(nd$plate), unique(nd$sample))))
  for (pf in c(TRUE, FALSE)) cat("b.", o[[1]], if (pf) "plate first" else "sample first", try_order(o[[2]], o[[3]], pf), "\n")
# (c) binomial with newdata of the fit's 56 rows and other sizes: whose sizes?
nd3 <- cb; nd3$size <- nd3$size + 5; nd3$failures <- nd3$size - nd3$incidence
s3 <- simulate(gm, nsim=1, seed=13, newdata=nd3, re.form=NULL)
e3 <- predict(gm, newdata=nd3, re.form=NULL)
set.seed(13); a_new <- rbinom(56, nd3$size, plogis(e3)); set.seed(13); a_old <- rbinom(56, cb$size, plogis(e3))
cat("c. sizes from newdata:", identical(as.numeric(s3[[1]][, 1]), as.numeric(a_new)), " from the fit:", identical(as.numeric(s3[[1]][, 1]), as.numeric(a_old)),
    " row sums = fit sizes:", identical(as.numeric(rowSums(s3[[1]])), as.numeric(cb$size)), "\n")
