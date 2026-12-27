q <- function(e) suppressWarnings(suppressMessages(e))
n <- q(netmeta::netmeta(c(0.5,0.3,0.8,0.2,0.45,0.9,0.35), c(0.1,0.12,0.2,0.15,0.18,0.22,0.14), c("a","b","a","a","a","a","c"), c("b","c","c","b","c","d","d"), as.character(1:7), sm = "OR"))
print(as.matrix(q(netmeta::netleague(n, random = TRUE, common = FALSE, bracket = "(", separator = " to "))$random)); print(as.matrix(q(netmeta::netleague(n, digits = 2, random = TRUE, common = FALSE, bracket = "(", separator = " to "))$random))
C <- list(glmerCtrl = list(optimizer = "bobyqa", optCtrl = list(rhoend = 1e-12, maxfun = 1e5)), glmCtrl = list(epsilon = 1e-14, maxit = 200))
a <- c(4, 6, 3, 62, 33, 18, 8, 5); b <- c(119, 300, 228, 1300, 500, 160, 254, 250); cc <- c(11, 29, 11, 248, 47, 37, 10, 8); d <- c(128, 274, 209, 1220, 460, 140, 240, 260)
for (cd in c(0.5, 1, 0)) for (co in c(FALSE, TRUE)) { x <- q(metafor::rma.glmm(measure = "OR", ai = a, bi = b, ci = cc, di = d, model = "UM.RS", coding = cd, cor = co, control = C)); print(c(cd, co, x$beta, x$se, x$tau2, x$sigma2, logLik(x))) }
