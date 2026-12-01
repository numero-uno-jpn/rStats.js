# issue: 580
# oracle-platform: amd64
# The R results of the analysis guide's seventh chapter, "Influence, tables, components and two distributions"
# (docs/guide/07-influence-tables-components.md and docs/ja/guide/07-influence-tables-components.md, 1.29.0), for
# test/fixtures/guide07.json: every number the chapter shows, which test/guide07.test.ts compares with rStats.js (the
# data are R's LifeCycleSavings, Dobson's counts of glm's help, UCBAdmissions, warpbreaks and USArrests).
library(jsonlite)
out <- list(R = R.version.string, arch = R.version$arch)
m <- function(x) unname(unclass(x))
# 1. influence of a linear model
lcs <- LifeCycleSavings
out$lcs <- list(country = rownames(lcs), sr = lcs$sr, pop15 = lcs$pop15, pop75 = lcs$pop75, dpi = lcs$dpi, ddpi = lcs$ddpi)
fit <- lm(sr ~ pop15 + pop75 + dpi + ddpi, data = lcs)
im <- influence.measures(fit)
out$im <- list(infmat = m(im$infmat), isinf = m(im$is.inf) * 1, flagged = which(apply(im$is.inf, 1, any)) - 1,
  colnames = colnames(im$infmat))
out$lmInf <- list(sigma = m(lm.influence(fit)$sigma), dfbeta = m(dfbeta(fit)))
# 2. influence of a generalized linear model
counts <- c(18, 17, 15, 20, 10, 20, 25, 13, 12); outcome <- gl(3, 1, 9); treatment <- gl(3, 3)
out$dobson <- list(counts = counts, outcome = as.character(outcome), treatment = as.character(treatment))
g <- glm(counts ~ outcome + treatment, family = poisson())
gi <- influence.measures(g)
out$gim <- list(infmat = m(gi$infmat), isinf = m(gi$is.inf) * 1)
out$grstudent <- m(rstudent(g))
# 3. contingency tables
ucb <- as.data.frame(UCBAdmissions)
out$ucb <- list(Admit = as.character(ucb$Admit), Gender = as.character(ucb$Gender), Dept = as.character(ucb$Dept), Freq = ucb$Freq)
t3 <- xtabs(Freq ~ Admit + Gender + Dept, data = ucb)
out$t3 <- list(counts = m(t3), dim = dim(t3), levels = unname(dimnames(t3)))
ga <- margin.table(t3, c("Gender", "Admit"))
out$ga <- m(ga)
out$gaMargins <- m(addmargins(ga))
out$gaProp <- m(prop.table(ga, 1))
out$deptProp <- m(prop.table(margin.table(t3, c("Admit", "Gender", "Dept")), c(2, 3)))
ft <- ftable(t3, row.vars = c("Dept", "Gender"))
out$ft <- unname(as.matrix(ft))
wb <- warpbreaks
out$wb <- list(breaks = wb$breaks, wool = as.character(wb$wool), tension = as.character(wb$tension))
out$wbCount <- m(xtabs(~ wool + tension, data = wb))
out$wbSum <- m(xtabs(breaks ~ wool + tension, data = wb))
# 4. principal components, rotation and distance
ua <- as.matrix(USArrests)
out$ua <- list(state = rownames(ua), x = unname(ua))
pc <- princomp(USArrests, cor = TRUE)
s <- summary(pc)
out$pc <- list(sdev = m(pc$sdev), loadings = m(pc$loadings), prop = m(pc$sdev^2 / sum(pc$sdev^2)), scores1 = m(pc$scores[1, ]))
L2 <- pc$loadings[, 1:2] %*% diag(pc$sdev[1:2])
out$L2 <- m(L2)
out$varimax <- m(varimax(L2)$loadings)
out$promax <- m(promax(L2)$loadings)
md <- mahalanobis(ua, colMeans(ua), cov(ua))
out$md <- m(md)
out$mdTop <- order(md, decreasing = TRUE)[1:3] - 1
out$mdCut <- qchisq(0.975, 4)
cw <- cov.wt(ua[, c("Murder", "Assault", "Rape")], wt = ua[, "UrbanPop"], cor = TRUE)
out$covwt <- list(cov = m(cw$cov), cor = m(cw$cor), center = m(cw$center))
out$cov2cor <- m(cov2cor(cw$cov))
# 5. two distributions
x <- c(1.2, 2.3, 2.3, 3.1, 4.8, 5.0); y <- c(2.3, 3.9, 5.0, 5.6, 6.1, 6.1, 7.4, 8.0)
out$ks <- list(x = x, y = y)
k <- suppressWarnings(ks.test(x, y, exact = TRUE))
out$ksTest <- c(unname(k$statistic), k$p.value)
out$psmirnov <- psmirnov(unname(k$statistic), c(6, 8), z = c(x, y), lower.tail = FALSE)
out$psmirnovNoTies <- psmirnov(unname(k$statistic), c(6, 8), lower.tail = FALSE)
out$qsmirnov <- qsmirnov(0.95, c(6, 8))
out$birthday <- c(pbirthday(23), qbirthday(0.5), pbirthday(23, coincident = 3), qbirthday(0.5, coincident = 3))
set.seed(1)
w <- rWishart(2, 5, matrix(c(1, 0.5, 0.5, 2), 2))
out$wishart <- lapply(1:2, function(i) m(w[, , i]))
writeLines(toJSON(out, auto_unbox = TRUE, digits = I(17), null = "null", na = "string"), "/out/guide07.json")
