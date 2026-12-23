New departures from R (block G):

1. R takes arguments by position; rStats takes them in an options object. A number, string or boolean where the object
   belongs is a TypeError (it was ignored). A number followed by an array is let through, for Array.prototype.map and
   the like. The owner's decision (request of block G). Evidence: experiments/review2/unverified/options-not-object.mjs,
   test/fix1492-args-positional.test.ts.
2. A string outside the values of an option's type is a RangeError. R's partial matching (match.arg) is kept where it
   worked; where a prefix silently gave another method (lmerDf, type of emmeans, rmaMv's struct, ...) it is an error.
3. "" among numbers is a missing value (R has no such mixing: c(1, "") is a character vector, and the functions stop).
   Among other strings "" stays a label, as before and as D1488 says for factors without levels.
4. A formula's columns of different lengths are an error (an R data frame cannot have them); a column that the formula
   does not name may be of another length.
