# 1.35.0 diagnosis, agreement and power, part 2: the help pages of TOSTER's log_TOST, wilcox_TOST and boot_t_TOST
# (printed as text; no source)
suppressPackageStartupMessages(library(TOSTER))
for (tp in c("log_TOST", "wilcox_TOST", "boot_t_TOST", "boot_log_TOST", "ses_calc", "rbs"))
  print(help(tp, package = "TOSTER", help_type = "text"))
