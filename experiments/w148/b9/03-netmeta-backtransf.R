# b9 item 3: netmeta's print, summary, netsplit and netleague with backtransf, on rStats Studio's example: sm "OR" (a
# ratio measure, back transformed by default) and "MD" (not), and backtransf = FALSE.
suppressPackageStartupMessages(library(netmeta))
cat("netmeta", as.character(packageVersion("netmeta")), "\n")
TE <- c(0.2, 0.4, 0.1, 0.3); seTE <- c(0.1, 0.12, 0.15, 0.11)
t1 <- c("A", "A", "B", "A"); t2 <- c("B", "C", "C", "C"); s <- c("s1", "s2", "s3", "s4")
for (sm in c("OR", "MD")) {
  fit <- netmeta(TE, seTE, t1, t2, s, sm = sm, reference.group = "A")
  cat("\n######## sm", sm, "| fit$sm", fit$sm, "| fit$backtransf", fit$backtransf, "\n")
  cat("\n==== print(fit)\n"); print(fit)
  cat("\n==== print(fit, backtransf = FALSE)\n"); print(fit, backtransf = FALSE)
  cat("\n==== summary(fit)\n"); print(summary(fit))
  cat("\n==== netsplit(fit)\n"); print(netsplit(fit))
  cat("\n==== netsplit(fit), backtransf = FALSE\n"); print(netsplit(fit), backtransf = FALSE)
  cat("\n==== netleague(fit) random\n"); print(netleague(fit, common = FALSE, random = TRUE))
  cat("\n==== netleague(fit) random, backtransf = FALSE\n"); print(netleague(fit, common = FALSE, random = TRUE, backtransf = FALSE))
}
fit <- netmeta(TE, seTE, t1, t2, s, sm = "OR", reference.group = "A")
cat("\n==== exp of the random-effects matrices (17 digits)\n")
for (k in c("TE.random", "lower.random", "upper.random", "lower.predict", "upper.predict", "TE.direct.random")) {
  cat(k, ":", sprintf("%.17g", exp(fit[[k]])), "\n")
}
