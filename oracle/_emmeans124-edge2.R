# emmeans124-edge2.R: when R's annotation of tukey with nested by groups reads "varying family sizes" (1.24.0,
# experiment 5b): pairs within nests of sizes (3, 2), (2, 3), (2, 3, 1), (3, 2, 2), (2, 2, 3) and (2, 2).
library(jsonlite)
library(emmeans)
out <- list(R = R.version.string, arch = R.version$arch, emmeans = as.character(packageVersion("emmeans")))
mk <- function(sizes) {
  nr <- length(sizes)
  route <- factor(rep(paste0("r", seq_len(nr)), sizes * 2))
  drug <- factor(rep(paste0("d", seq_len(sum(sizes))), each = 2))
  set.seed(sum(sizes))
  resp <- round(rnorm(length(drug), 30, 3), 1)
  f <- lm(resp ~ route + drug)
  s <- suppressMessages(summary(pairs(emmeans(f, "drug", by = "route"))))
  list(sizes = sizes, mesg = attr(s, "mesg"), table = as.data.frame(s))
}
out$s32 <- mk(c(3, 2))
out$s23 <- mk(c(2, 3))
out$s231 <- mk(c(2, 3, 1))
out$s322 <- mk(c(3, 2, 2))
out$s223 <- mk(c(2, 2, 3))
out$s22 <- mk(c(2, 2))
out$s34 <- mk(c(3, 4))
out$s43 <- mk(c(4, 3))
cat(toJSON(out, digits = I(17), auto_unbox = TRUE, null = "null", na = "string", pretty = FALSE))
