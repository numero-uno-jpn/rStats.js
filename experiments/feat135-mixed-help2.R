# 1.35.0 mixed (experiments/feat135-mixed-log.md): the help of boot.ci and norm.ci (boot is what lme4's
# confint(method = "boot") uses for its intervals; printed as text, no source).
for (tp in c("boot.ci", "norm.ci")) print(help(tp, package = "boot", help_type = "text"))
