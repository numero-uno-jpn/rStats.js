# b9 item 3: the help of netmeta's netmeta, print.netmeta, summary.netmeta, netsplit and netleague (text only), for
# their sm and backtransf arguments
options(help_type = "text", pager = "cat")
for (h in c("netmeta", "print.netmeta", "print.summary.netmeta", "netsplit", "netleague")) print(help(h, package = "netmeta"))
