# 1.47.0 W4 probe 14: the values of contrast and pairs with simple = "each" for a fixed test
# (test/emmeansSimpleEach.test.ts): deterministic data (A 3 x B 2 x C 2 x 3 replicates, y printed), the bound data
# frames of the summaries (columns, the "." fills, estimates, SE, df, t, p, intervals) and the notes R prints after the
# data frame. Public calls only.
suppressPackageStartupMessages(library(emmeans))
d <- expand.grid(A = c("a1", "a2", "a3"), B = c("b1", "b2"), C = c("c1", "c2"), r = 1:3, stringsAsFactors = FALSE)
d$y <- round(as.numeric(factor(d$A)) * 1.5 + (d$B == "b2") * as.numeric(factor(d$A)) * 0.7 + (d$C == "c2") * 0.4 + sin(seq_len(nrow(d)) * 1.7), 3)
num <- function(v) paste0("[", paste(ifelse(is.na(v), "NaN", sprintf("%.17g", v)), collapse = ", "), "]")
str <- function(v) paste0("[", paste(sprintf("\"%s\"", trimws(as.character(v))), collapse = ", "), "]")
cat("y:", num(d$y), "\n")
show <- function(lab, s) {
  df <- as.data.frame(s)
  cat("----", lab, "\n")
  cat("cols:", str(names(df)), "\n")
  for (nm in names(df)) cat(sprintf("%s: %s\n", nm, if (is.numeric(df[[nm]])) num(df[[nm]]) else str(df[[nm]])))
  out <- capture.output(print(df))
  k <- which(out == "")[1]
  cat("printed notes:", if (is.na(k)) "(none)" else paste(trimws(out[(k + 1):length(out)]), collapse = " || "), "\n")
}
fit2 <- lm(y ~ A * B, data = d)
e2 <- emmeans(fit2, ~ A * B)
show("pairs each", summary(pairs(e2, simple = "each")))
show("contrast eff each", summary(contrast(e2, "eff", simple = "each")))
show("contrast trt.vs.ctrl each holm", summary(contrast(e2, "trt.vs.ctrl", simple = "each", adjust = "holm")))
show("interaction pairwise each", summary(contrast(e2, interaction = "pairwise", simple = "each")))
show("confint pairs each", confint(pairs(e2, simple = "each")))
fit3 <- lm(y ~ A * B * C, data = d)
e3 <- emmeans(fit3, ~ A * B * C)
show("3 pairs each", summary(pairs(e3, simple = "each")))
e1 <- emmeans(fit2, ~ A)
show("1 pairs each", summary(pairs(e1, simple = "each")))
cat("1 pairs each mesg:", attr(summary(pairs(e1, simple = "each")), "mesg"), "\n")
