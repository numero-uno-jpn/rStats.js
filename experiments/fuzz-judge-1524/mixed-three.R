# Three lmer fits of the run: the criterion at other starts, the covariate divided by its size. Numbers of R only.
ctl <- lme4::lmerControl(optimizer = "bobyqa", optCtrl = list(rhoend = 1e-10, maxfun = 1e5))
go <- function(name, f, d, more) for (s in c(0.01, 1, 20, 1e4)) { m <- suppressWarnings(suppressMessages(lmerTest::lmer(f, data = d, control = ctl, start = s))); cat(name, "start", s, "logLik", format(as.numeric(logLik(m)), digits = 11), "theta", format(lme4::getME(m, "theta"), digits = 6), "|", format(more(m), digits = 7), "\n") }
a <- data.frame(x1 = c(0.77, 0.74, 0.69, 1.1, 0.99, 0.57, 0.91, 0.58, 0.81), h = c("low", "low", "low", "low", "low", "control", "control", "control", "control"), id = c("s10", "s10", "s13", "s13", "s15", "s15", "s18", "s18", "s19"), y = c(25, 25, 27, 26, 25, 170, 24, 24, 28))
go("contest", y ~ x1 * h + (1 | id), a, function(m) { t <- lmerTest::contest(m, rbind(c(0, 1, 0, 0), c(0, 0, 1, 0))); c(t$DenDF, t[["F value"]]) })
b <- data.frame(x1 = c(0.75, 0.72, 0.89, 0.89, 0.5, 0.67), g = c("yes", "unknown", "yes", "unknown", "unknown", "unknown"), h = c("placebo", "placebo", "placebo", "drug", "drug", "drug"), id = c("s10", "s13", "s14", "s14", "s17", "s17"), y = c(0.67, 0.72, 10000, 0.73, 0.67, 0.68))
b$z <- as.numeric(b$x1 > sort(b$x1)[3]); b$g <- factor(b$g); b$h <- factor(b$h)
go("dummy", y ~ z * g + h + (1 | id), b, function(m) as.data.frame(lmerTest::ls_means(m))[["Std. Error"]])
