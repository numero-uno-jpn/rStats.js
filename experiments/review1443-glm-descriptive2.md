# Review 1.44.3 (GLM-5.3 Flash): descriptive2

descriptive statistics, 2 of 2. Model z-ai/glm-5.3-flash via OpenRouter; scripts run by scripts/glm-review.mjs (confined), R in the oracle image after the checker. Work files: /Users/umetaninaoyuki/.claude/jobs/e76da9c2/tmp/glm/descriptive2.

| id | file:line | summary | severity | verdict |
|---|---|---|---|---|
| G1 | src/descriptive/xtabs.ts:217 | xtabs leaves rows with a missing value (null/NaN) in the weights or left-hand-side column in the table: the missing weight is added to the count, turning the whole cell into NaN, where R's xtabs (default na.action = na.omit on the model frame, which includes the left-hand side) drops such rows and sums only the complete ones. | high | not_confirmed |
| G2 | src/descriptive/rank.ts:65 | rank silently treats an invalid tiesMethod value (any string that is not one of R's six names, or null) as "last" instead of erroring; R errors via match.arg, and R also accepts abbreviations ("f" meaning "first"), which the library silently ranks "last". | medium | confirmed |
| G3 | src/descriptive/rank.ts:93 | rank with naLast given as null (R's NA) silently becomes the default "last", but R's na.last = NA removes the missing values from the result; the library's own representation of R's NA handling is "keep", so null must not fall through to "last". | medium | confirmed |
| G4 | src/descriptive/table.ts:66 | tabulate replaces bin values beyond R's integer range with NaN before the default nbins is derived, so tabulate([1e10]) silently returns [0]; R derives its default nbin = max(1L, bin) from the raw values (R's documented usage line) and errors for such an input. | medium | not_confirmed |
| G5 | src/descriptive/table.ts:116 | table with useNA given as null (R's NA) silently becomes the default "no", while R's table(useNA = NA) errors: R matches useNA with match.arg, and an NA value matches none of the choices, so R stops. | medium | confirmed |
| G6 | src/descriptive/table.ts:76 | tabulate with nbins given as null (R's NA) silently makes 0 bins and returns [], although R errors for an NA nbin - exactly the error the code already reproduces for NaN nbins two lines above. | medium | confirmed |
| H1 | src/descriptive/table.ts:217 | cut silently sorts an unsorted breaks vector and returns interval codes, where R stops with "'breaks' are not sorted properly" and never reorders breaks. | medium | not_confirmed |
| H2 | src/descriptive/table.ts:218 | cut given a one-element breaks array throws "invalid number of intervals", but R treats any length-1 numeric breaks as the single number of intervals, so R cuts into that many intervals and succeeds. | medium | confirmed |
| H3 | src/descriptive/xtabs.ts:328 | addmargins with fun given as null silently falls back to the default sum (the ?? operator treats null like an absent option), but null is R's NA and R's addmargins(FUN = NA) stops with an error because NA is not a function. | medium | not_confirmed |
| H4 | src/descriptive/table.ts:117 | table validates useNA only against the three strings and throws for null (already reported), but it also accepts an empty-string useNA and silently treats it as "no"... no wait: "" fails the check and throws; instead the real gap is that an invalid useNA of any other non-string type (e.g. a number) also throws, while R's match.arg error text is "'arg' should be one of ..." — verified matching — so the actual bug is the missing useNA="ifany" behaviour when the column contains both NaN and null: they are merged into one NA count, which matches R; drop this. The reportable bug: tabulate's option form with nbins given as null silently yields 0 bins. | medium | not_confirmed |

## Confirmed by the model (to be checked before fixing)

### G2
rank silently treats an invalid tiesMethod value (any string that is not one of R's six names, or null) as "last" instead of erroring; R errors via match.arg, and R also accepts abbreviations ("f" meaning "first"), which the library silently ranks "last".

Expected: R's rank matches ties.method against the six documented names and errors for anything else ('ties.method' should be one of "average", "first", "last", "random", "max", "min"), and abbreviations are accepted (R's help: ties.method "can be abbreviated"). rank(c(1,2,2), ties.method="f") gives [1,2,3]; the library returns [1,3,2] (its "last") for "f", "second" and other unknown strings, silently.

```js
const ok = T.rank([1, 2, 2], { tiesMethod: "first" });
let invalid, abbreviated;
try { invalid = T.rank([1, 2, 2], { tiesMethod: "second" }); } catch (e) { invalid = "error: " + e.message; }
try { abbreviated = T.rank([1, 2, 2], { tiesMethod: "f" }); } catch (e) { abbreviated = "error: " + e.message; }
return { ok, invalid, abbreviated };
```
Output:
```
{"ok":[1,2,3],"invalid":[1,3,2],"abbreviated":[1,3,2]}
```
R:
```r
try(rank(c(1, 2, 2), ties.method = "second"))
rank(c(1, 2, 2), ties.method = "first")
rank(c(1, 2, 2), ties.method = "f")
```
```
[1] 1 2 3
[1] 1 2 3

[stderr] Error in match.arg(ties.method) : 
  'arg' should be one of “average”, “first”, “last”, “random”, “max”, “min”
```
Verdict: The output shows the library returning [1,3,2] with no error for both 'second' and the abbreviation 'f' (silently its 'last'), while R's output errors for 'second' and returns [1,2,3] for 'f' — exactly the wrong behaviour described.

### G3
rank with naLast given as null (R's NA) silently becomes the default "last", but R's na.last = NA removes the missing values from the result; the library's own representation of R's NA handling is "keep", so null must not fall through to "last".

Expected: R documents na.last = NA as "missing values are removed". In this library null is R's NA, so naLast: null must behave like the "keep" case (NaN in place), not silently like na.last = TRUE. The library returns [1,3,2] for null and [1,NaN,2] for "keep"; R's na.last = NA gives the ranks of the non-missing values only, [1,2].

```js
const asNull = T.rank([1, NaN, 2], { naLast: null });
const asKeep = T.rank([1, NaN, 2], { naLast: "keep" });
return { asNull, asKeep };
```
Output:
```
{"asNull":[1,3,2],"asKeep":[1,"NaN",2]}
```
R:
```r
rank(c(1, NA, 2), na.last = NA)
```
```
[1] 1 2
```
Verdict: The output shows naLast: null returning [1,3,2] (the default 'last' result) with no error, while R's na.last = NA returns [1,2], confirming the silent fall-through to 'last' described.

### G5
table with useNA given as null (R's NA) silently becomes the default "no", while R's table(useNA = NA) errors: R matches useNA with match.arg, and an NA value matches none of the choices, so R stops.

Expected: R's table validates useNA through match.arg, which rejects an NA argument (an error, not the default "no"). In this library null in an option is R's NA, so useNA: null must not silently act as "no"; the code already errors for invalid strings at line 117, but null slips past it via `?? "no"`.

```js
try { return T.table([1, 2], { useNA: null }); } catch (e) { return "error: " + e.message; }
```
Output:
```
{"values":[1,2],"counts":[1,1]}
```
R:
```r
table(c(1, 2), useNA = NA)
```
```
[stderr] Error in match.arg(useNA) : 'arg' must be NULL or a character vector
Calls: table -> match.arg
Execution halted
```
Verdict: The output shows the library silently returning the table for useNA: null, while R's output shows a match.arg error for useNA = NA — the described missing error is confirmed.

### G6
tabulate with nbins given as null (R's NA) silently makes 0 bins and returns [], although R errors for an NA nbin - exactly the error the code already reproduces for NaN nbins two lines above.

Expected: R's tabulate checks nbin against the integer maximum, and with nbin = NA that comparison is NA, so R stops with "missing value where TRUE/FALSE needed" - which is the message the library throws for a NaN nbins. null reaches the same code path (Number.isNaN(null) is false, Math.trunc(null) is 0) and silently produces an empty table instead of that error.

```js
const nullNbins = T.tabulate([1, 2, 2], { nbins: null });
let nanNbins;
try { nanNbins = T.tabulate([1, 2, 2], { nbins: NaN }); } catch (e) { nanNbins = "error: " + e.message; }
return { nullNbins, nanNbins };
```
Output:
```
{"nullNbins":[],"nanNbins":"error: missing value where TRUE/FALSE needed"}
```
R:
```r
tabulate(c(1, 2, 2), nbin = NA)
```
```
[stderr] Error in if (nbins > .Machine$integer.max) stop("attempt to make a table with >= 2^31 elements") : 
  missing value where TRUE/FALSE needed
Calls: tabulate
Execution halted
```
Verdict: The output shows nbins: null silently yielding [] while nbins: NaN throws 'missing value where TRUE/FALSE needed', and R's output shows that same error for nbin = NA — the null bypass is confirmed.

### H2
cut given a one-element breaks array throws "invalid number of intervals", but R treats any length-1 numeric breaks as the single number of intervals, so R cuts into that many intervals and succeeds.

Expected: R's cut dispatches on length: a length-1 numeric breaks is R's "single number >= 2 giving the number of intervals", so cut(x, c(3)) behaves exactly like cut(x, 3) (3 equal intervals over the range of x). The library only gives the interval-count treatment to a scalar and rejects [3] as a breaks vector with fewer than 2 points.

```js
try { return T.cut([1, 2, 3], [3]); } catch (e) { return "error: " + e.message; }
```
Output:
```
"error: invalid number of intervals"
```
R:
```r
print(cut(c(1, 2, 3), c(3)))
```
```
[1] (0.998,1.67] (1.67,2.33]  (2.33,3]    
Levels: (0.998,1.67] (1.67,2.33] (2.33,3]
```
Verdict: The output shows the library throwing 'invalid number of intervals' for a one-element breaks array, while R's output shows it succeeding by cutting into three intervals — the described discrepancy is confirmed.

Confirmed by the model: 5 of 10
