# b9 item 1: the help of outliers' grubbs.test, pgrubbs and qgrubbs (text only)
options(help_type = "text", pager = "cat")
for (h in c("grubbs.test", "pgrubbs", "qgrubbs")) print(help(h, package = "outliers"))
