# stl, robust: seed tsTools#32 of rstats-fuzz. The first weights and seasonal values after each outer iteration, and the same data moved by a constant
y <- c(2019, 2020, 1994, 2003, 1986, 1990, 2004, 1995, 2018, 2000, 1998, 2005, 2002, 2016, 2000, 2005, 1992, 1990, 2004, 1981, 2021, 2003, 1996, 2017, 2015, 2011, 1999, 2010, 1995, 1999, 2011, 1992, 2025, 2009, 2006, 2021, 2007, 2011, 1995, 2004, 1996, 1998, 2007, 1992, 2014, 1992, 1983, 1999, 1997, 2013, 2005, 2026, 2003, 2008, 2013, 1994, 2019, 1994, 1996, 2012, 2001, 2009, 2003, 2016)
show <- function(y, outer) { s <- stl(ts(y, frequency = 12), s.window = "periodic", robust = TRUE, outer = outer); cat(outer, format(c(s$time.series[1:4, 1], s$weights[1:4]), digits = 15), "\n") }
for (o in c(0:5, 10, 15)) show(y, o)
cat("moved by -2000\n"); for (o in c(1, 2, 3, 5, 15)) show(y - 2000, o)
cat("moved by -1024\n"); for (o in c(1, 2, 3, 5, 15)) show(y - 1024, o)
