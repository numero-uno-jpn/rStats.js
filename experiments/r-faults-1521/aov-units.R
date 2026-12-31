d <- data.frame(
  id = c("s1", "s1", "s1", "s1", "s1", "s1", "s1", "s1", "s2", "s2", "s2", "s2", "s2", "s2", "s2", "s2", "s3", "s3", "s3", "s3", "s3", "s3", "s3", "s3", "s4", "s4", "s4", "s4", "s4", "s4", "s4", "s4"),
  a = c("a1", "a1", "a2", "a2", "a3", "a3", "a4", "a4", "a1", "a1", "a2", "a2", "a3", "a3", "a4", "a4", "a1", "a1", "a2", "a2", "a3", "a3", "a4", "a4", "a1", "a1", "a2", "a2", "a3", "a3", "a4", "a4"),
  b = c("b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2"),
  y = c(0.000101, 0.000021, 0.000156, 0.0022, 0.0000191, 0.000302, 0.0015, 0.00262, 0.000411, 0.000254, 0.000077, 0.000052, 0.000122, 0.00147, 0.001, 0.00055, 0.000218, 0.000052, 0.0000422, 0.0000597, 0.0000671, 0.000498, 0.0000564, 0.0000326, 0.000582, 0.000224, 0.000452, 0.00144, 0.000798, 0.000122, 0.0000717, 0.000861))
cat("\n## 2400022948\n")
for (k in c(1, 1 / mean(d$y, na.rm = TRUE), 1e3 / mean(d$y, na.rm = TRUE))) { s <- d; s$y <- d$y * k; v <- tryCatch(suppressWarnings(suppressMessages(afex::aov_ez(data = s, id = "id", dv = "y", within = c("a", "b"))))$anova_table, error = function(e) conditionMessage(e)); cat("y times", k, "\n"); print(as.data.frame(v)[, c(1, 2, 4, 6)]) }
d <- data.frame(
  id = c("s1", "s1", "s1", "s1", "s1", "s1", "s1", "s1", "s2", "s2", "s2", "s2", "s2", "s2", "s2", "s2", "s3", "s3", "s3", "s3", "s3", "s3", "s3", "s3", "s4", "s4", "s4", "s4", "s4", "s4", "s4", "s4"),
  a = c("a1", "a1", "a2", "a2", "a3", "a3", "a4", "a4", "a1", "a1", "a2", "a2", "a3", "a3", "a4", "a4", "a1", "a1", "a2", "a2", "a3", "a3", "a4", "a4", "a1", "a1", "a2", "a2", "a3", "a3", "a4", "a4"),
  b = c("b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2"),
  y = c(1, 1, 1, 1, 1, 3, 3, 1, 2, 1, 2, 2, 3, 1, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 1, 2, 3, 2, 2))
cat("\n## 2400037926\n")
for (k in c(1, 1 / mean(d$y, na.rm = TRUE), 1e3 / mean(d$y, na.rm = TRUE))) { s <- d; s$y <- d$y * k; v <- tryCatch(suppressWarnings(suppressMessages(afex::aov_ez(data = s, id = "id", dv = "y", within = c("a", "b"), anova_table = list(es = "pes"))))$anova_table, error = function(e) conditionMessage(e)); cat("y times", k, "\n"); print(as.data.frame(v)[, c(1, 2, 4, 6)]) }
d <- data.frame(
  id = c("s1", "s1", "s1", "s1", "s2", "s2", "s2", "s2", "s3", "s3", "s3", "s3", "s4", "s4", "s4", "s4", "s5", "s5", "s5", "s5"),
  a = c("a1", "a2", "a3", "a4", "a1", "a2", "a3", "a4", "a1", "a2", "a3", "a4", "a1", "a2", "a3", "a4", "a1", "a2", "a3", "a4"),
  y = c(200000000, 100000000, 300000000, 100000000, 300000000, 300000000, 300000000, 300000000, 300000000, 300000000, 300000000, 300000000, 200000000, 100000000, 300000000, 100000000, 300000000, 200000000, 300000000, 100000000))
cat("\n## 2400013572\n")
for (k in c(1, 1 / mean(d$y, na.rm = TRUE), 1e3 / mean(d$y, na.rm = TRUE))) { s <- d; s$y <- d$y * k; v <- tryCatch(suppressWarnings(suppressMessages(afex::aov_ez(data = s, id = "id", dv = "y", within = c("a"))))$anova_table, error = function(e) conditionMessage(e)); cat("y times", k, "\n"); print(as.data.frame(v)[, c(1, 2, 4, 6)]) }
d <- data.frame(
  id = c("s1", "s1", "s1", "s1", "s2", "s2", "s2", "s2", "s3", "s3", "s3", "s3", "s4", "s4", "s4", "s4"),
  a = c("a1", "a2", "a3", "a4", "a1", "a2", "a3", "a4", "a1", "a2", "a3", "a4", "a1", "a2", "a3", "a4"),
  g = c("no", "no", "no", "no", "no", "no", "no", "no", "yes", "yes", "yes", "yes", "yes", "yes", "yes", "yes"),
  y = c(25000, 31000, 1000, 18000, 22000, 24000, 16000, 17000, 17000, 16000, 4000, 6000, 26000, 22000, 25000, 6000))
cat("\n## 2400034938\n")
for (k in c(1, 1 / mean(d$y, na.rm = TRUE), 1e3 / mean(d$y, na.rm = TRUE))) { s <- d; s$y <- d$y * k; v <- tryCatch(suppressWarnings(suppressMessages(afex::aov_ez(data = s, id = "id", dv = "y", within = c("a"), between = "g", anova_table = list(es = "pes"))))$anova_table, error = function(e) conditionMessage(e)); cat("y times", k, "\n"); print(as.data.frame(v)[, c(1, 2, 4, 6)]) }
