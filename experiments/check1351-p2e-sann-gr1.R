# 1.35.1 P2e: does optim's SANN take gr as its candidate generator (?optim: "For the "SANN" method it specifies a
# function to generate a new candidate point"); fuzz1351-numerics-optim#1358; public calls only
f <- function(x) sum((x - 3) * (x - 3))
seen <- list()
g <- function(x) { seen[[length(seen) + 1]] <<- x; x + 1 }
set.seed(1)
r <- optim(c(0, 0), f, g, method = "SANN", control = list(maxit = 6))
cat("par", r$par, "value", r$value, "counts", r$counts, "\n")
cat("gr called at", unlist(lapply(seen, paste, collapse = ",")), "\n")
set.seed(1)
r0 <- optim(c(0, 0), f, method = "SANN", control = list(maxit = 6))
cat("no gr: par", r0$par, "value", r0$value, "\n")
# with parscale and fnscale: where gr is called and where fn is evaluated; the draws (the uniform of an uphill move)
fseen <- list(); seen <- list()
f2 <- function(x) { fseen[[length(fseen) + 1]] <<- x; sum((x - 3) * (x - 3)) }
g2 <- function(x) { seen[[length(seen) + 1]] <<- x; if (length(seen) %% 2 == 0) x - 2 else x + 1 }
set.seed(2)
r <- optim(c(0, 0), f2, g2, method = "SANN", control = list(maxit = 8, parscale = c(2, 4), fnscale = 2, temp = 5, tmax = 3))
cat("parscale: par", r$par, "value", r$value, "counts", r$counts, "\n")
cat("gr called at", unlist(lapply(seen, paste, collapse = ",")), "\n")
cat("fn at", unlist(lapply(fseen, paste, collapse = ",")), "\n")
cat("next runif after", runif(1), "\n")
set.seed(2)
cat("runif stream", runif(4), "\n")
set.seed(2)
cat("runif stream 12", runif(12), "\n")
