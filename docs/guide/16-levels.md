# Analysis guide 16: which value is the event, and the order of groups (`levels`)

English | [日本語](../ja/guide/16-levels.md)

R says which value of a variable means "event", "case" or "treated", and in which order its groups come, with a
factor: `Surv(time, status == "dead")`, `factor(g, levels = c("ctl", "lo", "hi"))`. JavaScript has no factors. From
1.46.0 the functions take an option `levels` instead: for each input, its values in order, as R's
`factor(x, levels = ...)`.

- **Binary inputs**: `[the value for 0, the value for 1]`: censored / event, control / case, untreated / treated,
  failure / success (the order of a binomial glm's factor response and of `roc`'s `[control, case]`).
- **Categorical inputs**: the first value is the reference (the control group of a many-to-one test, the base
  category), and the order is that of the result (groups, curves, pairs, rows of a table, classes).
- **The keys**: in the array forms the names of the arguments (`status`, `group`, `g`, `tr`; a nested argument as
  `"pilot.status"`), in the formulas the names of the columns.

(The numbers below are R 4.6.2's, from `experiments/levels146/01-survival.txt` and `03-order.txt`, and
`test/guide16.test.ts` checks that rStats.js gives them.)

```js
import { survfit, coxph, dunnettTest, TukeyHSD } from "@numero-uno-jpn/rstats";
```

## 1. The event of survival data given by its labels

| R | rStats.js |
| --- | --- |
| `survfit(Surv(time, status == "dead") ~ factor(g, levels = c("c", "a", "b")))` | `survfit(time, status, { group: g, levels: { status: ["alive", "dead"], group: ["c", "a", "b"] } })` |
| `coxph(Surv(time, status == "dead") ~ x + factor(g, levels = c("c", "a", "b")), data = d)` | `coxph("Surv(time, status) ~ x + g", d, { levels: { status: ["alive", "dead"], g: ["c", "a", "b"] } })` |

```js
const fit = survfit(time, status, { group: g, levels: { status: ["alive", "dead"], group: ["c", "a", "b"] } });
fit.table.rowNames;  // ["group=c", "group=a", "group=b"]
fit.surv.slice(0, 5); // [0.75, 0.75, 0.75, 0.75, 0.875]

coxph("Surv(time, status) ~ x + g", d, { levels: { status: ["alive", "dead"], g: ["c", "a", "b"] } }).coefficients;
// [-0.14602, 0.97163, 0.20381]  (x, ga, gb: "c" is the reference)
```

Without `levels` the status is read as R's `Surv()` reads it (0/1, 1/2 or true/false) and the groups are sorted, as
before.

## 2. The control group of a many-to-one test

PMCMRplus takes the first level of the factor as the control. rStats.js had no way to choose it before 1.46.0 (the
first sorted label was the control); `levels.g` chooses it:

| R | rStats.js |
| --- | --- |
| `dunnettTest(x, factor(g, levels = c("ctl", "lo", "mid", "hi")))` | `dunnettTest(x, g, { levels: { g: ["ctl", "lo", "mid", "hi"] } })` |
| `TukeyHSD(aov(x ~ factor(g, levels = c("ctl", "lo", "mid", "hi"))))` | `TukeyHSD(x, g, { levels: { g: ["ctl", "lo", "mid", "hi"] } })` |

```js
dunnettTest(x, g, { levels: { g: ["ctl", "lo", "mid", "hi"] } }).statistic; // [[2.6305], [3.2375], [-0.16862]]
TukeyHSD(x, g, { levels: { g: ["ctl", "lo", "mid", "hi"] } }).names;
// ["lo-ctl", "mid-ctl", "hi-ctl", "mid-lo", "hi-lo", "hi-mid"]
```

## 3. The rules

| Case | Array forms | Formulas |
| --- | --- | --- |
| A value not listed (and not missing) | an error naming the values and their rows (a RangeError named LevelsError) | missing, its row dropped, as R |
| A value listed twice | an error | an error |
| A binary input with other than two values listed | an error | (the factor's own rule) |
| A listed value without data | left to the function (an empty group is dropped; a control group without data is an error) | as R |
| The empty string `""` | missing (not a level) | missing (not a level) |
| No `levels` | as before | as before |

Values are matched by their text as R's `as.character` writes them: `1` and `"1"` are one value, `true` and `"TRUE"`
too, and `0.1 + 0.2` is `0.3`. The empty string is missing whenever `levels` is given (R keeps `""` as a value;
[D1488](../differences-from-r.md)); a value not listed in an array form is an error, not a silent NA
([D1489](../differences-from-r.md)).

## 4. The options that came before `levels`

Some functions had their own way of saying which value is which. They stay as they were:

| Function | Its option | Meaning | With `levels`'s words |
| --- | --- | --- | --- |
| `roc`, `rocTest` | `levels: [control, case]` (no keys) | the controls and the cases | `[<0 value>, <1 value>]` of the response |
| `multiclassRoc` | `levels: [...]` (no keys) | the classes compared | the order of the response's values |
| `jonckheereTest` | `levels: [...]` (no keys) | the order of the groups | `{ g: [...] }` |
| `lda` | `groupLevels: [...]` | the classes (a class not listed is missing) | `levels: { grouping: [...] }` (a class not listed is an error); not both |
| `btm` | `levels: [...]` | the players | `levels: { players: [...], outcome: [<lost>, <won>] }` |
| `mediate` | `treatValue`, `controlValue` | the treated and the control value | `[<control value>, <treated value>]` of `treat` |
| `crr` | `failcode`, `cencode` | the cause of interest, the censoring code | (one cause among several: not a list) |
| `cuminc` | `cencode` | the censoring code | `levels.status` orders the causes (the code may be listed) |
| `timeROC` | `cause` | the cause of interest | (as `crr`) |
| `btm` | `refcat` | the reference player | the first of the players |
| `netmeta` | `referenceGroup` | the reference treatment | the first level |
| `contrast` | `ref` | the reference level of a contrast | the first level |
