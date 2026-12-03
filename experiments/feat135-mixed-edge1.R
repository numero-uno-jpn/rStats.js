# 1.35.0 mixed (experiments/feat135-mixed-log.md): degenerate inputs of the new options, R's behaviour (public outputs).
suppressPackageStartupMessages(library(lme4))
dye <- as.data.frame(Dyestuff); dye$Batch <- as.character(dye$Batch)
fm <- lmer(Yield ~ 1 + (1 | Batch), dye, REML = FALSE)
show <- function(label, f) {
  w <- character(0)
  r <- tryCatch(withCallingHandlers(f(), warning=function(c) { w <<- c(w, conditionMessage(c)); invokeRestart("muffleWarning") },
                                    message=function(c) invokeRestart("muffleMessage")), error=function(e) paste("ERROR:", conditionMessage(e)))
  cat(label, ": "); if (is.character(r)) cat(r, "\n") else { cat("\n"); print(r) }
  if (length(w)) cat("  warnings:", paste(unique(w), collapse=" | "), "\n")
}
show("a. confint boot nsim 1 perc", function() confint(fm, method="boot", nsim=1, seed=1))
show("a. confint boot nsim 1 norm", function() confint(fm, method="boot", nsim=1, seed=1, boot.type="norm"))
show("a. confint boot nsim 2 norm", function() confint(fm, method="boot", nsim=2, seed=1, boot.type="norm"))
show("b. simulate newdata 0 rows", function() simulate(fm, nsim=1, seed=1, newdata=dye[0, ]))
show("c. newparams sigma 0", function() simulate(fm, nsim=1, seed=1, newparams=list(theta=1, beta=1500, sigma=0))[1:3, , drop=FALSE])
show("c. newparams theta 0", function() simulate(fm, nsim=1, seed=1, newparams=list(theta=0, beta=1500, sigma=10))[1:3, , drop=FALSE])
show("c. newparams theta negative", function() simulate(fm, nsim=1, seed=1, newparams=list(theta=-1, beta=1500, sigma=10))[1:3, , drop=FALSE])
n <- 0
bad <- function(.) { n <<- n + 1; if (n %% 3 == 0) stop("odd statistic"); c(sigma(.), fixef(.)) }
show("d. bootMer with failing FUN", function() { b <- bootMer(fm, bad, nsim=6, seed=1); list(t=b$t, fail=attr(b, "bootFail"), msgs=attr(b, "boot.fail.msgs")) })
show("e. confint boot parm by name, level 0.5", function() confint(fm, method="boot", nsim=20, seed=2, parm=c("(Intercept)", ".sigma"), level=0.5))
show("f. confint boot nsim 0", function() confint(fm, method="boot", nsim=0, seed=2))
show("g. bootMer nsim 2.7", function() dim(bootMer(fm, function(.) fixef(.), nsim=2.7, seed=1)$t))
show("h. simulate newdata missing Batch NA allow", function() simulate(fm, nsim=1, seed=1, newdata=data.frame(Batch=c("A", NA)), allow.new.levels=TRUE))
