d <- data.frame(
  x1 = c(4.6, 7.6, 6.8, 9.3, 8.8, 11.2, 7.7, 5.1, 7.8, 7.4, 5.6, 8.2, 11.8, 8.6, 6.7, 6.3, 5.9, 8.5, 6, 9.6, 7.9, 7.8, 7.8, 6),
  x2 = c(-4400, -8100, -3400, -3000, 9700, 6100, -300, 6200, 13200, 3100, 3900, -20600, 6400, 3600, -4400, 6400, 200, 4000, -3000, 6500, 11700, -12200, 17300, -5300),
  g = c("unknown", "other", "yes", "no", "unknown", "other", "no", "unknown", "yes", "other", "no", "no", "yes", "yes", "other", "unknown", "unknown", "no", "no", "unknown", "yes", "other", "yes", "other"),
  h = c("control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "control", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low", "low"),
  id = c("s10", "s10", "s10", "s10", "s11", "s11", "s11", "s11", "s12", "s12", "s12", "s12", "s13", "s13", "s13", "s13", "s14", "s14", "s14", "s14", "s15", "s15", "s15", "s15"),
  o = c(0.38, -0.87, 1.36, -1.31, -0.12, -0.44, 1.32, -0.77, -0.22, 0.21, -0.66, -0.22, 0.24, 0.08, 0.67, 1.39, -0.85, 0.07, 0.59, -0.15, 0.33, 0.09, -0.35, 0.02),
  w = c(3, 1, 1, 1, 2, 1, 3, 1, 1, 3, 3, 3, 3, 1, 2, 3, 3, 3, 3, 2, 3, 1, 3, 2),
  y = c(0.66, 0.71, 0.84, 0.85, 0.9, 0.53, 0.63, 0.64, 0.83, 0.44, 0.8, 0.58, 0.71, 0.76, 0.84, 0.66, 0.74, 0.87, 0.75, 0.65, 0.82, 0.61, 0.84, 0.8))
f <- lm(y ~ x1 + x2 + g + h, d); library(MASS)
L <- function(n, r) cat(n, ":", paste(trimws(r$anova$Step), collapse = " "), "\n")
L("the first | default | none", step(f, trace = 0))
L("the first | default | lower", step(f, trace = 0, scope = list(lower = ~ 1)))
L("the first | default | upper", step(f, trace = 0, scope = list(upper = ~ x1 + x2 + g + h)))
L("the first | default | lower+upper", step(f, trace = 0, scope = list(lower = ~ 1, upper = ~ x1 + x2 + g + h)))
L("the first | both | none", step(f, trace = 0, direction = "both"))
L("the first | both | lower", step(f, trace = 0, direction = "both", scope = list(lower = ~ 1)))
L("the first | both | upper", step(f, trace = 0, direction = "both", scope = list(upper = ~ x1 + x2 + g + h)))
L("the first | both | lower+upper", step(f, trace = 0, direction = "both", scope = list(lower = ~ 1, upper = ~ x1 + x2 + g + h)))
L("the first | forward | none", step(f, trace = 0, direction = "forward"))
L("the first | forward | lower", step(f, trace = 0, direction = "forward", scope = list(lower = ~ 1)))
L("the first | forward | upper", step(f, trace = 0, direction = "forward", scope = list(upper = ~ x1 + x2 + g + h)))
L("the first | forward | lower+upper", step(f, trace = 0, direction = "forward", scope = list(lower = ~ 1, upper = ~ x1 + x2 + g + h)))
L("the first | backward | none", step(f, trace = 0, direction = "backward"))
L("the first | backward | lower", step(f, trace = 0, direction = "backward", scope = list(lower = ~ 1)))
L("the first | backward | upper", step(f, trace = 0, direction = "backward", scope = list(upper = ~ x1 + x2 + g + h)))
L("the first | backward | lower+upper", step(f, trace = 0, direction = "backward", scope = list(lower = ~ 1, upper = ~ x1 + x2 + g + h)))
L("stepAIC | default | none", stepAIC(f, trace = 0))
L("stepAIC | default | lower", stepAIC(f, trace = 0, scope = list(lower = ~ 1)))
L("stepAIC | default | upper", stepAIC(f, trace = 0, scope = list(upper = ~ x1 + x2 + g + h)))
L("stepAIC | default | lower+upper", stepAIC(f, trace = 0, scope = list(lower = ~ 1, upper = ~ x1 + x2 + g + h)))
L("stepAIC | both | none", stepAIC(f, trace = 0, direction = "both"))
L("stepAIC | both | lower", stepAIC(f, trace = 0, direction = "both", scope = list(lower = ~ 1)))
L("stepAIC | both | upper", stepAIC(f, trace = 0, direction = "both", scope = list(upper = ~ x1 + x2 + g + h)))
L("stepAIC | both | lower+upper", stepAIC(f, trace = 0, direction = "both", scope = list(lower = ~ 1, upper = ~ x1 + x2 + g + h)))
L("stepAIC | forward | none", stepAIC(f, trace = 0, direction = "forward"))
L("stepAIC | forward | lower", stepAIC(f, trace = 0, direction = "forward", scope = list(lower = ~ 1)))
L("stepAIC | forward | upper", stepAIC(f, trace = 0, direction = "forward", scope = list(upper = ~ x1 + x2 + g + h)))
L("stepAIC | forward | lower+upper", stepAIC(f, trace = 0, direction = "forward", scope = list(lower = ~ 1, upper = ~ x1 + x2 + g + h)))
L("stepAIC | backward | none", stepAIC(f, trace = 0, direction = "backward"))
L("stepAIC | backward | lower", stepAIC(f, trace = 0, direction = "backward", scope = list(lower = ~ 1)))
L("stepAIC | backward | upper", stepAIC(f, trace = 0, direction = "backward", scope = list(upper = ~ x1 + x2 + g + h)))
L("stepAIC | backward | lower+upper", stepAIC(f, trace = 0, direction = "backward", scope = list(lower = ~ 1, upper = ~ x1 + x2 + g + h)))
