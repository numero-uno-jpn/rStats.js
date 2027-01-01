# DescTools::BinomRatioCI: one-sided limits of each method, beside the two-sided interval at twice the error
for (m in c("katz.log", "koopman")) for (s in c("two.sided", "left", "right")) cat(m, s, format(c(DescTools::BinomRatioCI(12, 30, 7, 25, method = m, conf.level = 0.95, sides = s)), digits = 8), "\n")
for (m in c("katz.log", "koopman")) cat(m, "two.sided 0.9", format(c(DescTools::BinomRatioCI(12, 30, 7, 25, method = m, conf.level = 0.9)), digits = 8), "\n")
for (s in c("left", "right")) cat("diff ac", s, format(c(DescTools::BinomDiffCI(12, 30, 7, 25, method = "ac", sides = s)), digits = 8), "\n")
