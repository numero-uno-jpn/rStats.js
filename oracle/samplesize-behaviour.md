# Sample-size and power: reference behaviour

Issue: #527  
Base: `78d6e30683f2eb5e7dc79b310245812835637004`  
Stage: 1 only (behaviour specification and R fixture generators)

## Evidence and clean-room boundary

The reference environment is R 4.6.2. The pinned reference packages are epiR 3.0.0, exact2x2 1.7.0, powerSurvEpi 0.1.5, and clinfun 1.1.6.

This document is based only on:
- calls to the packages' public functions and the resulting values, warnings, and errors;
- public package help/reference manuals and vignettes;
- the cited statistical papers.

No source code from epiR, exact2x2, clinfun, or powerSurvEpi was read or used. The numerical examples below are observations, not a claim that every observed package result is mathematically correct. In particular, anomalous results are recorded as compatibility questions, not recommended behaviour.

## Easy to get wrong

- In the epiR parallel-trial functions, `n` is total $n_t+n_c$, and `r` is $n_t/n_c$; it is not the per-arm size.
- `nfractional=FALSE` ceilings each arm separately, then adds the two integer sizes.
- `powerPaired2x2` is an exact McNemar **power** calculation, not a sample-size solver. `strict=FALSE` excludes rejection in the wrong direction; `errbound` changes the numerical result.
- `powerSurvEpi` contains two distinct model families: Freedman's clinical-trial approximation and the Schoenfeld/Latouche epidemiological Cox model. In the latter, `rho2=0` does not make the competing-risk subdistribution hazard interpretation identical to Schoenfeld's cause-specific hazard.
- `ph2simon` returns a matrix of candidate designs. Minimax, optimal, and admissible designs are selected/displayed by the public print method; the printed table is not the full returned matrix.
- R's observed negative power and internal errors are defects to document, not acceptable probability/API semantics.
## API

The existing rStats.js power API uses an options object and a single unknown quantity. A consistent JS API should use `null` for the unknown quantity rather than R's `NA`, and should return named structured values. Suggested names if retaining R-derived naming:

| Reference function | Candidate JS name |
|---|---|
| `epi.ssequb` / `epi.ssequc` | `epiSsequb` / `epiSsequc` |
| `epi.ssninfb` / `epi.ssninfc` | `epiSsninfb` / `epiSsninfc` |
| `epi.sssupb` / `epi.sssupc` | `epiSssupb` / `epiSssupc` |
| `powerPaired2x2` | `powerPaired2x2` |
| `powerCT.default` / `ssizeCT.default` | `powerCT` / `ssizeCT` |
| `powerEpi.default` / `ssizeEpi.default` / `numDEpi.default` | `powerEpi` / `ssizeEpi` / `numDEpi` |
| `ph2simon` | `ph2Simon` |

The pilot-data wrappers should not silently overload the summary-parameter methods; if later accepted, use explicitly named pilot/data variants or a clearly discriminated input type.

## 1. epiR: parallel equivalence/equality, non-inferiority, and superiority

### Public functions and shared interface

| Design | Binary outcome | Continuous outcome |
|---|---|---|
| Equivalence / equality | `epi.ssequb` | `epi.ssequc` |
| Non-inferiority | `epi.ssninfb` | `epi.ssninfc` |
| Superiority | `epi.sssupb` | `epi.sssupc` |

For all six functions:
- `n` is the **total** number of participants, not the per-group size.
- `r = n.treat / n.control`.
- Supply `n = NA` and a target `power` to solve for sample size; supply `power = NA` and `n` to solve for power.
- `alpha` defaults to 0.05.
- `nfractional` defaults to `FALSE`; `TRUE` retains fractional group sizes. Integer results must be checked per public function: the six-method probe is recorded below. A blanket “ceil both fractional arms” rule does not reproduce every observed integer result.
- The result is a list containing `n.total`, `n.treat`, `n.control`, and `power`; `delta` is also present for the margin-based designs.
- `epi.ssequb/c` use `type = "equivalence"` by default. `type = "equality"` ignores `delta`.
- `epi.sssupb/c` require `sided.test` (1 or 2). Non-inferiority is one-sided.

Let $D = \mu_t - \mu_c$, with $\mu$ denoting a proportion for binary outcomes or a mean for continuous outcomes. For binary outcomes, $V_t = p_t(1-p_t)$ and $V_c = p_c(1-p_c)$; for continuous outcomes, $V_t = V_c = \sigma^2$. With $r=n_t/n_c$,

$$
SE = \sqrt{V_t/n_t + V_c/n_c}.
$$

The `nfractional=FALSE` probe on R 4.6.2 / epiR 3.0.0 (x86_64) returned these integer group sizes for the same allocation ratio `r=1.5`:

| Public function | `n.treat` | `n.control` | `n.total` |
|---|---:|---:|---:|
| `epi.ssequb` | 2129 | 1419 | 3548 |
| `epi.ssequc` | 135 | 90 | 225 |
| `epi.ssninfb` | 33 | 22 | 55 |
| `epi.ssninfc` | 32 | 22 | 54 |
| `epi.sssupb` | 165 | 110 | 275 |
| `epi.sssupc` | 80 | 53 | 133 |

A second public-call-only grid with `nfractional=FALSE` produced the following results (same parameters as above, with only `r` changed):

| Function | r | n.treat | n.control | n.total |
|---|---:|---:|---:|---:|
| epi.ssequb | 0.7 | 1450 | 2072 | 3522 |
| epi.ssequc | 0.7 | 91.8 | 131.142857142857 | 222.942857142857 |
| epi.ssninfb | 0.7 | 20.3 | 29 | 49.3 |
| epi.ssninfc | 0.7 | 22 | 31 | 53 |
| epi.sssupb | 0.7 | 101 | 143 | 244 |
| epi.sssupc | 0.7 | 54 | 77 | 131 |
| epi.ssequb | 2.2 | 2722 | 1238 | 3960 |
| epi.ssequc | 2.2 | 172.8 | 78.5454545454545 | 251.345454545455 |
| epi.ssninfb | 2.2 | 44 | 20 | 64 |
| epi.ssninfc | 2.2 | 41 | 19 | 60 |
| epi.sssupb | 2.2 | 221 | 100 | 321 |
| epi.sssupc | 2.2 | 102 | 46 | 148 |

These are observed package outputs, not a single universal rounding rule. The r=0.7 and r=2.2 grid shows that `nfractional=FALSE` still returns fractional sizes for `epi.ssequc` at both ratios and `epi.ssninfb` at r=0.7, while the other observations are integral. In the r=1.5 probe, `epi.ssequc`, `epi.sssupb` and `epi.sssupc` do not equal the componentwise ceilings of the fractional arm sizes; `epi.ssninfc` does. A separate arm64 fixture for the continuous-equivalence integer case records values just below 135, 90 and 225 rather than the x86_64 integers, so the near-integer boundary is platform-sensitive. These observations do not identify one general rounding algorithm; preserve the per-function evidence rather than infer a rule from a single case.

The sample-size expressions documented in the supplied brief can be written as

$$
n_c = \frac{(z_A+z_B)^2(V_t/r+V_c)}{E^2}, \qquad
n_t = r n_c, \qquad n_{\mathrm{total}}=n_t+n_c.
$$

| Design | $E$ | $z_A$ | $z_B$ |
|---|---:|---:|---:|
| Non-inferiority | $D+\delta$ | $z_{1-\alpha}$ | $z_{\mathrm{power}}$ |
| Superiority | $D-\delta$ | $z_{1-\alpha/s}$, $s=1$ or 2 | $z_{\mathrm{power}}$ |
| Equivalence | $\delta-|D|$ | $z_{1-\alpha}$ | $z_{1-(1-\mathrm{power})/2}$ |
| Equality | $D$ | $z_{1-\alpha/2}$ | $z_{\mathrm{power}}$ |

For a fixed total $n$, the allocation is $n_t=nr/(1+r)$ and $n_c=n/(1+r)$.

The normal-approximation power expressions supplied for the margin-based tests include:

$$
\mathrm{Power}_{NI}=\Phi\left(\frac{D+\delta}{SE}-z_{1-\alpha}\right)
$$

and, for the continuous superiority case,

$$
\mathrm{Power}_{Sup}=\Phi\left(\frac{D-\delta}{SE}-z_{1-\alpha/s}\right)
+\Phi\left(-\frac{D-\delta}{SE}-z_{1-\alpha/s}\right).
$$



The equivalence power expression in the brief is not safe to adopt without correction: it can return a negative value. The probability of rejecting both one-sided null hypotheses must be non-negative; this needs a mathematically reviewed specification rather than literal reproduction of the observed expression.

### Observed results and discrepancies

The following calls ran in the pinned R environment without warnings:

| Probe | Observed result |
|---|---|
| Binary equivalence, fractional, $r=1.5$ | $n=3546.860111$, $n_t=2128.116067$, $n_c=1418.744044$ |
| Same, integer | $n=3548$, $n_t=2129$, $n_c=1419$ |
| Binary equivalence power, $n=120$, $r=1.5$ | power = **-0.41113653** |
| Binary equality size, $r=1$ | $n_t=n_c=384.595107$ |
| Binary equality size, $r=2$ | $n_t=384.595107$, $n_c=192.297553$ |
| Binary equality power, $n=120$, $r=2$ | power = 0.18191075 |
| Continuous equivalence, fractional, $r=1.5$ | $n=223.016858$, $n_t=133.810115$, $n_c=89.206743$ |
| Same, integer | $n=225$, $n_t=135$, $n_c=90$ |
| Continuous equivalence power, $n=120$, $r=1.5$ | power = 0.38432158 |
| Continuous equality size, $r=1$ | $n_t=n_c=22.604774$ |
| Continuous equality size, $r=2$ | $n_t=33.907160$, $n_c=16.953580$ |
| Continuous equality power | error: `object 'n.treat' not found` |
| Binary non-inferiority size, $r=2$ | $n=60.022326$, $n_t=40.014884$, $n_c=20.007442$ |
| Binary non-inferiority power, $n=120$, $r=2$ | power = 0.96932044 |
| Continuous non-inferiority size, $r=2$ | $n=56.778587$, $n_t=37.852392$, $n_c=18.926196$ |
| Continuous non-inferiority power, $n=120$, $r=2$ | power = 0.97557685 |
| Binary superiority size, one-sided, $r=1$ | $n=195.094028$ |
| Binary superiority size, two-sided, $r=1$ | $n=247.675761$ |
| Binary superiority power, $n=120$, $r=1.5$ | power = 0.49587551 |
| Continuous superiority size, one-sided, $r=1$ | $n=98.920916$ |
| Continuous superiority size, two-sided, $r=1$ | $n=125.582076$ |
| Continuous superiority power, $n=120$, $r=1.5$ | power = 0.76525932 |

Important anomalies / boundaries:

1. **Binary equality size and allocation ratio.** With `type="equality"`, changing (r) from 1 to 2 leaves `n.treat` unchanged and only divides `n.control` by two. This is inconsistent with the general unequal-allocation variance expression. Do not copy this behaviour without an explicit compatibility decision.
2. **Continuous equality power.** The power path errors instead of returning a value.
3. **Equivalence power can be negative.** A negative power is not a probability. The binary example above is a reproducible counterexample. The continuous formula in the brief also has a negative-output counterexample.
4. **Binary superiority with unequal allocation.** The supplied brief records a mismatch for `epi.sssupb` at $r=0.5$: R returned 0.3023368 where the stated normal formula gives 0.4279172. The equal-allocation case matched. This remains unresolved; do not generalize the equal-allocation formula to unequal allocation without an independent derivation.
4a. **Follow-up experiments for the two unresolved power paths (2026-11-16).** The added public-call-only script `experiments/samplesize-epi-followup.R` compared the observed values with several explicit candidate formulae.

   - For `epi.sssupb`, with $n=101$, $p_t=0.50$, $p_c=0.30$, $\delta=0.05$, $\alpha=0.05$, and `sided.test=1`, the observed powers at $r=0.5,1,1.5,2,3$ were respectively 0.3023367546, 0.4714739977, 0.5154523308, 0.5094082903, and 0.4612337518.
   - Candidate calculations compared: the supplied unequal-allocation variance $V_t/n_t+V_c/n_c$; equal-allocation variance; the allocation ratio reversed; and a pooled-proportion variance. The resulting powers were:

     | $r$ | R observed | Correct variance | Equal allocation | Reversed ratio | Pooled variance |
     |---:|---:|---:|---:|---:|---:|
     | 0.5 | 0.3023367546 | 0.4279171678 | 0.4714739977 | 0.4447051695 | 0.4333371988 |
     | 1 | 0.4714739977 | 0.4714739977 | 0.4714739977 | 0.4714739977 | 0.4584050839 |
     | 1.5 | 0.5154523308 | 0.4642857039 | 0.4714739977 | 0.4537254684 | 0.4417946881 |
     | 2 | 0.5094082903 | 0.4447051695 | 0.4714739977 | 0.4279171678 | 0.4175673899 |
     | 3 | 0.4612337518 | 0.4012658735 | 0.4714739977 | 0.3788163179 | 0.3712114071 |

     Only the equal-allocation case matches. At every unequal ratio, none of the candidates matches. Thus the original discrepancy is reproducible but its cause remains unidentified. Do not infer an implementation formula from this grid.
   - For `epi.ssequb`, with fixed $p_t=0.50$, $p_c=0.45$, $\delta=0.10$, and $n=120$, changing $r$ among 0.5, 1, and 2 left the reported power exactly unchanged at -0.4111365298. The experiment compared the conventional TOST intersection expression, the symmetric expression recorded in the supplied brief, and the TOST expression with the allocation variance reversed. None reproduced the R result (the values at $r=1$ were -0.3624349540, -0.6985757393, and -0.3624349540, respectively). Three additional parameter sets also failed to identify a general formula. One of those cases happened to make the brief's symmetric expression equal the R result (-0.8), but this isolated equality is not evidence of a general rule.
   - For the three additional binary-equivalence cases, the observed R power and candidate values (TOST intersection, brief symmetric expression, reversed-variance TOST) were:

     | Case | R observed | TOST intersection | Brief symmetric | Reversed-variance TOST |
     |---:|---:|---:|---:|---:|
     | 4 | -0.3425089636 | -0.3634096359 | -0.6988274778 | -0.3529834312 |
     | 5 | -0.4877013313 | -0.1039558564 | -0.7224953173 | -0.0676095226 |
     | 6 | -0.8000000000 | -0.6122365992 | -0.8000000000 | -0.6111083702 |

   - Conclusion: the two behaviours remain **unresolved**. The tested hypotheses and numeric counterexamples are recorded here rather than choosing an unsupported approximation. The binary equivalence power path also appears insensitive to $r$ in the fixed-parameter probe; this is an observed package behaviour, not a recommended statistical definition.

5. **Unreachable / boundary inputs.** A non-inferiority case with the assumed effect on the wrong side of the margin errors with “Target power is not reachable”. Continuous non-inferiority power at `power=0` or `power=1` errors with `object 'rval' not found`. Binary non-inferiority with both proportions zero returns a zero sample size. Continuous superiority with zero effect margin $E=0$ returns `Inf`.
6. The observed calls emitted no warnings. This is not an exhaustive statement about all invalid inputs.

**Recommendation:** implement the intended statistical definitions, not these defects. Keep each defect as a regression fixture / explicit compatibility note; do not encode a negative power, a ratio-insensitive sample size, or an internal R error as desired API behaviour.

## 2. exact2x2: exact McNemar power

### Function and inputs

`powerPaired2x2(pb, pc, npairs, sig.level=0.05, alternative=c("two.sided","one.sided"), strict=FALSE, nullOddsRatio=1, errbound=10^-6, ...)`

- `pb`: probability of a discordant pair with control=0 and test=1.
- `pc`: probability of a discordant pair with control=1 and test=0.
- $1-p_b-p_c$ is the probability of a concordant (non-informative) pair.
- `npairs` is the number of pairs.
- `nullOddsRatio` is the null odds ratio (and the boundary for a one-sided test).
- `...` is passed to the public `exact2x2` test; this includes the two-sided method option `tsmethod`.
- The return value is a `power.htest` object with `power`, `npairs`, `pb`, `pc`, `sig.level`, `alternative`, `nullOddsRatio`, `note`, and `method`.

The power is the probability, under the specified discordant-pair probabilities, of rejecting the exact McNemar null test. The public help documents that the exact test is evaluated over possible paired outcomes and that `errbound` can omit extreme tails to speed the calculation.

- `alternative="one.sided"` automatically selects the direction with greater power; swapping $p_b$ and $p_c$ produced the same power in the probe.
- With `alternative="two.sided"` and `strict=FALSE` (the default), rejections in the wrong direction are not counted. The calculation uses the one-sided exact conditional tail in the direction of the alternative, at `sig.level/2`.
- The rejection rule is the standard inclusive exact-test rule: reject when the conditional tail probability is `<= sig.level/2`. A p-value exactly equal to the cutoff is rejected. For `nullOddsRatio=1` and `sig.level=1`, this boundary is exactly rational: for an upper-tail alternative with `M=m` discordant pairs, reject when `X > floor(m/2)`. This avoids letting floating-point summation decide whether a mathematically exact 1/2 tail is just above or below 1/2.
- `strict=TRUE` includes rejection in the wrong direction.
- `errbound=0` requests the full outer sum over the number of discordant pairs. For positive `errbound`, rStats.js omits extreme tails of that outer binomial distribution, splitting the allowed omitted mass between the two tails; therefore its result may differ from the full sum by at most `errbound`. This is the only reason the rStats.js value changes with `errbound`.
- There is **no** `ssPaired2x2` function. The separate `ss2x2` function is for independent binomial samples and is not a paired McNemar sample-size solver.

### Observed values

For $p_b=0.5$, $p_c=0.3$, $n=40$, $\alpha=0.05$:

| Setting | Power |
|---|---:|
| Default | 0.226697528108813 |
| `strict=TRUE` | 0.226862069302937 |
| `alternative="one.sided"` | 0.351100897593317 |
| Reversed one-sided probabilities | 0.351100897593316 |
| `errbound=0` | 0.226696901160739 |
| `errbound=1e-8` | 0.226697537804026 |
| `errbound=0.01` | 0.225074949686046 |
| `nullOddsRatio=2` | 0.00420514402365869 |

At the upper significance boundary, the exact rational calculation under the inclusive-tail rule gives 0.911587352111407 for `sig.level=1`, `alternative="two.sided"`, `strict=FALSE`, and `nullOddsRatio=1`. The same exact rule at `sig.level=0.9` and `0.99` gives 0.879626026063773 because no attainable conditional tail lies between 0.45 and 0.5. R 4.6.2 instead returned 0.8826427763996455 with `errbound=0`, and 0.8826434033477189 with the default `errbound=1e-6`; the latter differs from the exact inclusive-tail value by about 0.02894395, far beyond `errbound`. At `sig.level=0.9` and `0.99`, R returns 0.8796253893832059 (`errbound=0`) and 0.8796260163312792 (default), both close to the exact inclusive-tail value. `tsmethod="central"`, `"minlike"`, and `"blaker"` gave the same values in this parameter grid.

Additional boundaries: `sig.level=0` and `npairs=0` returned power 0; `pb=pc=0` also returned 0. With `sig.level=1`, the default non-strict two-sided calculation returned 0.8826434, not 1, consistent with its internal half-alpha one-sided calculation. A probability sum `pb + pc > 1` errors (“probabilities must be finite, non-negative and not all 0”). At $pb=pc=0.5$, the calculation is accepted with note “no non-informative pairs” and power 0.0192386444095977. At $n=1000$, $pb=.5,pc=.3$, power was 0.999998690656616.

For this parameter set, `tsmethod="central"`, `"minlike"`, and `"blaker"` all produced the same power (0.226862069302937) with `strict=TRUE`; the method name was reflected in the returned `method` string. The same three methods also produced the default power (0.226697528108813) with `strict=FALSE`.

**Known numerical error in R:** an independent exact-rational calculation gives power **0.226697537841312** for this parameter set. rStats.js agrees with that value within $2\\times10^{-15}$. R's `errbound=0` result, 0.226696901160739, is low by about $6.37\\times10^{-7}$; its default `errbound=1e-6` result, 0.226697528108813, is low by about $9.7\\times10^{-9}$. Thus `errbound=0` is not an exact baseline in R, despite the help's description. The `errbound=1e-8` and `0.01` observations also do not establish a reliable truncation rule from outputs alone. rStats.js therefore returns the exact sum for every `errbound` value and deliberately does not imitate the observed R truncation; tests compare against the exact value and label the R values as known numerical differences.

**Recommendation:** include the exact power function as a power calculation. Do not claim a paired sample-size solver exists. Decide separately whether rStats.js should add an integer search for the minimum pair count; that would be a new rStats.js contract, not a direct wrapper of exact2x2.

## 3. powerSurvEpi: survival / epidemiological sample size and power

This package exposes two different model families in the requested scope. They should not be conflated.

### Freedman clinical-trial approximation

Public functions:
- `ssizeCT.default(power, k, pE, pC, RR, alpha=0.05)`
- `powerCT.default(nE, nC, pE, pC, RR, alpha=0.05)`

Here $k=n_E/n_C$, $p_E,p_C$ are the probabilities of failure over the maximum follow-up period, and $RR$ is the postulated experimental/control hazard ratio. The test is two-sided.

The sample-size calculation uses

$$
m=\frac{1}{k}\left(\frac{kRR+1}{RR-1}\right)^2
  (z_{1-\alpha/2}+z_{1-\beta})^2,
\qquad
n_E=\frac{mk}{kp_E+p_C},
\qquad
n_C=\frac{m}{kp_E+p_C}.
$$

The returned group sizes are rounded up separately. The power calculation uses $m=n_Ep_E+n_Cp_C$ and

$$
Power=\Phi\left(
\frac{\sqrt{k m}\,|RR-1|}{kRR+1}-z_{1-\alpha/2}
\right).
$$

The formula assumes large samples / a central-limit approximation.

Observed default-method values:
- `powerCT.default(nE=200,nC=200,pE=.3707,pC=.4890,RR=.7)` = 0.638338942525040.
- The same calculation with $n_E=240,n_C=120$ = 0.574584549396927.
- At $RR=1$, the returned power is 0.025 (not 0.05).
- `ssizeCT.default(power=.8,k=1,pE=.3707,pC=.4890,RR=.7)` returns `c(294,294)`; with $k=2$, it returns `c(409,205)`.
- With $RR=1.000001$, the returned sample sizes are about $3.14\times10^{13}$ per group; this is finite but not practically usable.

### Schoenfeld / Latouche epidemiological Cox model

Public functions:
- `ssizeEpi.default(power, theta, p, psi, rho2, alpha=0.05)`
- `powerEpi.default(n, theta, p, psi, rho2, alpha=0.05)`
- `numDEpi.default(power, theta, p, rho2, alpha=0.05)`

Here `theta` is the hazard ratio, `p` is the prevalence of the binary covariate of interest, `psi` is the proportion of subjects experiencing the event of interest, and `rho2` is the **squared** correlation between the covariate of interest and another covariate.

$$
n=\frac{(z_{1-\alpha/2}+z_{1-\beta})^2}
{[\log(\theta)]^2p(1-p)\psi(1-\rho^2)}.
$$

`ssizeEpi.default` returns the total number of subjects and rounds it up. `powerEpi.default` inverts the same expression for a supplied total (n). `numDEpi.default` returns the required number of events/deaths; its formula omits `psi`:

$$
D=\frac{(z_{1-\alpha/2}+z_{1-\beta})^2}
{[\log(\theta)]^2p(1-p)(1-\rho^2)}.
$$

Observed default-method values:
- `powerEpi.default(n=139,theta=2,p=.39,psi=.505,rho2=.132^2)` = 0.801722164331304.
- `ssizeEpi.default(power=.8,theta=2,p=.39,psi=.505,rho2=.132^2)` = 139.
- `numDEpi.default(power=.8,theta=2,p=.39,rho2=.132^2)` = 70.
- With `rho2=0`, the same size calculation returns 94.
- `theta=1`, $p=0$, `rho2=1`, and power 0 or 1 each produced `Inf` in the tested size calculation.

Important interpretation: the package documentation notes that when `rho2=0` the expression has the same form as Schoenfeld's formula, but the hazard ratio in Latouche et al. refers to a **subdistribution hazard** for a particular competing-risk event, whereas Schoenfeld's formula concerns a cause-specific hazard. These are not interchangeable merely because `rho2=0`.

### Pilot-data wrappers

The package also provides:
- `ssizeCT` / `powerCT`, which take a `Surv(time,status) ~ group` formula and a data frame and estimate $p_E,p_C$ from pilot survival data. The returned object includes intermediate matrices as well as the sample size or power.
- `ssizeEpi` / `powerEpi` / `numDEpi`, which estimate $p,\rho^2,\psi$ (or $p,\rho^2$ for `numDEpi`) from pilot covariates and event indicators.

These are materially different interfaces from the `.default` functions and introduce data-frame, factor-level, censoring, and pilot-estimation semantics.

The documented `Oph` pilot-data example was also run. `ssizeCT` returned `ssize=c(294,294)`, with estimated `pC=0.4890109890` and `pE=0.3707227963`. `powerCT` returned power 0.6383559798, slightly different from `powerCT.default` because it uses the estimated pilot probabilities. The wrappers also return `mat.lambda` and `mat.event` intermediate matrices.

**Recommendation:** the first implementation should cover the six summary-parameter default functions above. Defer all pilot-data wrappers (including the specifically queried `ssizeCT`) to a separate decision, unless the user explicitly wants a formula/data-frame API now. Also defer the package's non-binary covariate, interaction, and stratified extensions.

## 4. clinfun: Simon's two-stage Phase II design

Public function: `ph2simon(pu, pa, ep1, ep2, nmax=100)`.

- `pu`: unacceptable response rate.
- `pa`: desirable response rate; documentation says it should exceed `pu`.
- `ep1`: maximum type-I error under `pu`.
- `ep2`: maximum type-II error under `pa`.
- `nmax`: maximum total sample size; at most 1000.

The returned list includes `pu`, `pa`, `alpha`, `beta`, `nmax`, and `out`. `out` is a matrix of best two-stage designs, with one row for each feasible total sample size (n). Its six columns are:

| Column | Meaning |
|---|---|
| `r1` | first-stage futility threshold |
| `n1` | first-stage sample size |
| `r` | final response threshold |
| `n` | maximum total sample size |
| `EN(pu)` | expected sample size under `pu` |
| `PET(pu)` | probability of early termination under `pu` |

The trial stops after stage 1 when responses are at or below `r1`; the treatment is declared desirable only when final responses exceed `r`. The public `print` method presents the minimax, optimal, and admissible designs and the `qLo/qHi` intervals.

Observed for `pu=.2, pa=.4, ep1=.05, ep2=.10, nmax=100`:
- 56 rows, one for each total $n=45,ldots,100$.
- Minimax: `r1=5, n1=24, r=13, n=45`, `EN=31.2262589`, `PET=0.6558924`.
- Admissible: `r1=4, n1=20, r=14, n=49`, `EN=30.7402003`, `PET=0.6296483`.
- Optimal: `r1=4, n1=19, r=15, n=54`, `EN=30.4349149`, `PET=0.6732881`.

Other observed behaviour:
- With `nmax=50`, the optimal design is at $n=49$ and `print` emits “Optimal sample size too close to nmax. Try increasing nmax”.
- With `nmax=1000`, 956 rows were returned (first total $n=45$, last $n=1000$); no warning was emitted in the captured print.
- `nmax=1` and a design with no feasible solution return “No feasible solution found”.
- `nmax=1001` errors with “nmax cannot exceed 1000”.
- `pa < pu` was not rejected by a dedicated argument check in the observed call; it ended as “No feasible solution found”.
- The documented edge case `pu=.8, pa=.95, ep1=.05, ep2=.20` has the same minimax and optimal design; `print` displays that design twice, with qLo=0 and qHi=1.
- With `pu=0`, many designs tie on `EN(pu)`; the printed optimal design is the first minimum. `pa=1` was accepted.

**Recommendation:** expose this as a design-enumeration result, not as a scalar power/sample-size function. Return the candidate matrix and selected minimax/optimal/admissible designs as structured data; do not make the formatted console output the API contract. Keep `ph2single`, group-sequential designs, and post-design inference out of this initial scope.

## Where the packages are wrong or inaccurate

- **epiR:** the observed negative equivalence powers are not probabilities; binary equality sample size ignores the allocation ratio in the observed unequal-allocation case; continuous equality power errors; binary superiority power with unequal allocation does not match the supplied normal approximation. The `nfractional=FALSE` outputs are also inconsistent across functions and allocation ratios: some return fractional sizes, and the arm64 fixture exposes values immediately below integers. rStats.js uses a deterministic integer allocation policy (choice 3) and records these package differences rather than reproducing fractional or platform-dependent counts.
- **exact2x2:** for the tested McNemar case, positive `errbound` values returned a power slightly above the `errbound=0` result. In particular, `errbound=1e-8` differed by about $6.37\times10^{-7}$, exceeding the requested bound and in the opposite direction to the documented “underestimate” description. The reason is unknown.
- **powerSurvEpi:** the documented one-tail normal approximation in `powerCT.default` returns 0.025 at $RR=1$ with $\alpha=0.05$, rather than the nominal two-sided 0.05. This is an observed boundary consequence of the approximation and should be stated explicitly if compatibility is desired.
## References

- epiR 3.0.0 reference manual: help for `epi.ssequb`, `epi.ssequc`, `epi.ssninfb`, `epi.ssninfc`, `epi.sssupb`, and `epi.sssupc`. The help cites Chow, Shao & Wang (2008), Julious (2004), Machin et al. (2009, 2018), Pocock (1983), and Wang et al. (2017).
- exact2x2 1.7.0 reference manual: “Power for exact McNemar's test” and the `exact2x2` help for two-sided methods.
- Freedman LS (1982). Tables of the number of patients required in clinical trials using the log-rank test. *Statistics in Medicine* 1:121–129.
- Schoenfeld DA (1983). Sample-size formula for the proportional-hazards regression model. *Biometrics* 39:499–503.
- Latouche A, Porcher R, Chevret S (2004). Sample size formula for proportional hazards modelling of competing risks. *Statistics in Medicine* 23:3263–3274.
- Simon R (1989). Optimal Two-Stage Designs for Phase II Clinical Trials. *Controlled Clinical Trials* 10:1–10.
- Jung SH, Carey M, Kim KM (2001). Graphical Search for Two-Stage Designs for Phase II Clinical Trials. *Controlled Clinical Trials* 22:367–372.
- Jung SH, Lee T, Kim K, George SL (2004). Admissible two-stage designs for phase II cancer clinical trials. *Statistics in Medicine* 23(4):561–569.
## Decisions for the user

Recommended defaults are in **bold**.

1. **epiR scope:** include the six listed parallel-trial methods (equivalence/equality, non-inferiority, superiority; binary and continuous). Defer the other epiR sample-size families (`epi.sscompb/c`, cohort/case-control, cross-sectional, diagnostic, and surveillance designs).
2. **Mathematical correctness vs package compatibility:** **implement the mathematically valid probability and allocation formulas; do not reproduce the negative-power, ratio-insensitive, or internal-error behaviours above.** Confirm this is the intended policy for this roadmap.
3. **Integer handling:** **retain the fractional calculation and expose the integer required group sizes separately (ceil each group independently)**, or instead make the epiR-compatible integer result the default?
4. **Exact McNemar:** include `powerPaired2x2`-style power only, or add a new integer sample-size search for the minimum pair count? `exact2x2` itself has no paired sample-size function.
5. **Exact-test methods:** should `strict`, `nullOddsRatio`, `errbound`, and `tsmethod` all be public options, or should the initial API expose only the default test?
6. **Survival pilot wrappers:** **defer `ssizeCT`/`powerCT` formula/data wrappers and `ssizeEpi`/`powerEpi`/`numDEpi` pilot-data wrappers**; include only the default summary-parameter functions. Or include `ssizeCT` pilot-data estimation in this first roadmap item?
7. **Simon designs:** include `ph2simon` enumeration with structured minimax/optimal/admissible results; defer `ph2single`, group-sequential designs, and inference after the design.
8. **Names:** accept the candidate JS names above, or prefer domain-oriented names (e.g. `sampleSizeEquivalenceBinary`)?

## rStats.js's choices

Decided by the user on 2026-11-16 (the Decisions above; binding for stage 2).

1. **Scope.** The six epiR functions, `powerPaired2x2`, the five summary-parameter powerSurvEpi functions
   (`ssizeCT.default`, `powerCT.default`, `ssizeEpi.default`, `powerEpi.default`, `numDEpi.default`) and `ph2simon`.
   Deferred: the other epiR sample-size families, a paired (McNemar) sample-size search, the pilot-data forms of
   powerSurvEpi (formula and data-frame inputs), its interaction, stratified and non-binary-covariate functions,
   `ph2single`, group-sequential designs and inference after a two-stage design.
2. **Where epiR is wrong, rStats.js uses the correct formula** and records the difference in
   `docs/differences-from-r.md`:
   - equivalence power (binary and continuous): the probability that both one-sided tests reject, in the normal
     approximation, $\Phi\left(\frac{\delta-D}{SE}-z_{1-\alpha}\right)+\Phi\left(\frac{\delta+D}{SE}-z_{1-\alpha}\right)-1$,
     floored at 0. The sample size keeps epiR's formula (with $z_{1-(1-power)/2}$, which matches R), so the two are not
     exact inverses; say so in the TSDoc;
   - `type = "equality"`, binary: the allocation ratio enters the variance like in the other designs,
     $n_c=(z_{1-\alpha/2}+z_{power})^2(V_t/r+V_c)/D^2$;
   - `type = "equality"`, continuous, power: computed (R stops with an internal error), as the two-sided power
     $\Phi\left(\frac{|D|}{SE}-z_{1-\alpha/2}\right)+\Phi\left(-\frac{|D|}{SE}-z_{1-\alpha/2}\right)$;
   - superiority power, binary, $r\neq1$: the same formula as the continuous case with the binary variances (the formula
     R uses there is unknown);
   - R's internal errors at `power = 0` or `1` (`object 'rval' not found`): a `RangeError` with a message of our own.
   Cases where R is right are compared with the fixtures; the others are checked against the formulas above
   computed independently in the test, and listed as known differences (labelled, not silently skipped).
3. **Integers.** The R experiments show that `nfractional=FALSE` is not a consistent integerization rule across the six functions: some calls still return fractional group sizes (notably `epi.ssequc` at r=0.7 and 2.2 and `epi.ssninfb` at r=0.7), and the arm64 continuous-equivalence fixture is within floating-point error of integer boundaries. rStats.js returns integer group sizes deterministically: `epi.ssequc` and both superiority methods round the control size up first and then round `r * nControl) up; the other three methods round each unrounded arm size up independently. This reproduces the r=1.5 observations for all six functions and the superiority ratio grid, while avoiding fractional group sizes when `nfractional=false`. The result also has the unrounded sizes in extra fields, whatever `nfractional` is.
4. **API.** R's names in camelCase: `epiSsequb`, `epiSsequc`, `epiSsninfb`, `epiSsninfc`, `epiSssupb`, `epiSssupc`,
   `powerPaired2x2`, `ssizeCT`, `powerCT`, `ssizeEpi`, `powerEpi`, `numDEpi` (the `.default` methods under the generic's
   name; a pilot-data form, if added later, is a separate overload discriminated by its data argument) and `ph2simon`.
   R's required arguments are positional and the optional ones go in an options object, as elsewhere. For epiR, `n` and
   `power` go in the options and exactly one of them is given (R's `NA` is `null` or omitted; `checkExactlyOne`).
   Result fields are R's names in camelCase (`nTotal`, `nTreat`, `nControl`, ...).
5. **McNemar.** `powerPaired2x2` with all of R's options: `sigLevel`, `alternative`, `strict`, `nullOddsRatio`,
   `errbound`, `tsmethod`. Where a positive `errbound` makes R's value differ from the exact one (section 2), match R if
   the rule can be found from its outputs; otherwise compare with the `errbound = 0` value within `errbound` and record
   the difference.
6. **Simon.** `ph2simon` returns the candidate table (one row per total $n$, R's six columns) and the minimax, optimal
   and admissible designs as structured fields (what R's `print` shows), not formatted text. R's "Optimal sample size
   too close to nmax" goes in `warnings`; "No feasible solution found" and `nmax > 1000` throw, as in R.

## 1.35.0: `ph2single`

clinfun's help page and output (`experiments/feat135-diag-ph2single1.R`, `.txt`; fixture `ph2single`, 9 cases):
`ph2single(pu, pa, ep1, ep2, nsoln = 5)` returns a data frame (n, r, "Type I error", "Type II error") of the first
`nsoln` pairs, by n and then r, with P(X > r | n, pu) ≤ ep1 and P(X ≤ r | n, pa) ≤ ep2 (X binomial; the treatment
is desirable if more than r respond). A candidate written from that description reproduced R's first 12 designs.
R's type I error is 1 − pbinom (1 ulp off at 0.07; 4e-13 relative at 9e-5). For inputs without designs R does not
return: pu above pa and ep1 = 0 each ran beyond two to three minutes and were stopped (probes removed from the
script; the case pu = 0.2, pa = 0.21 was then not run in the probe, the fixture has pu = 0.3, pa = 0.35 at n = 549).

### Decisions for the user (1.35.0)

Decided as recommended (ユーザーの確認待ち): `ph2single(pu, pa, ep1, ep2, { nsoln, nmax })` (decision 7's deferral
lifted for this function): the designs as an array of `{ n, r, typeIError, typeIIError }`; the type I error the
binomial upper tail (R's 1 − pbinom not imitated); `pu ≥ pa` and errors outside (0, 1) are RangeErrors (R hangs or
is undefined); the search stops at `nmax` (default 5000; an Error without a design, a warning with fewer than
`nsoln`). Group-sequential designs (clinfun's gsdesign.*) and post-design inference remain deferred.

## 1.35.0: clinfun's group sequential designs (`gsdesign.normal`, `gsdesign.binomial`, `gsdesign.survival`)

From clinfun's help page (`gsdesign`) and its output only (no R or package code; `experiments/feat135-diag2-gsd1.R`,
`gsd2.R`, log items 15-17). Fixture `gsdesign` (`oracle/gsdesign.R`, 26 cases, with a reference refitted with mvtnorm's
deterministic Miwa algorithm through "...").

What the output shows (each matched by rStats.js's implementation):

- Efficacy boundary on the z scale `C t_k^(-delta.eb)` (help: delta.eb 0 Pocock, 0.5 O'Brien-Fleming), C such that the
  null crossing probability is sig.level (two-sided: both sides, i.e. twice the upper first-exit probability). Checked
  against the published constants (Pocock 2.178, 2.289, 2.361, 2.413; O'Brien-Fleming 1.977, 2.004, 2.024, 2.040 for
  2 to 5 looks).
- Futility boundary (non-binding; the efficacy boundary does not change) `θ sqrt(t_k) − (θ − b_K) t_k^(-delta.fb)`,
  equal to the efficacy boundary at the last look (Pampallona and Tsiatis); found from clinfun's three-look output
  (0.726, 1.465, 2.023 reproduced by hand to 1e-5). Two-sided, a bound above 0 is on Z itself (a statistic below it
  stops, however far below 0: clinfun's designs reach their power with that rule and not with a bound on |Z|, which
  1.35.0 took; experiments/check1351-power-gsd1.R and -gsd2.R, 1.35.1), and a bound at or below 0 does not stop and is
  shown as -Inf.
- The drift θ gives the power for crossing the upper boundary (the fixed design's θ is z_{α/2} + z_β exactly: the
  lower boundary's power is not counted).
- Sample sizes (totals of both arms; the help says "per arm" but the numbers are totals): normal θ² sd² (1 + 1/r)(1 +
  r)/δ²; binomial with the control arm θ² v/Δ², v = pC qC + pE qE/r or the pooled p̄q̄(1 + 1/r) with p̄ = (pC + r pE)/(1 +
  r), and Fleiss-Tytun-Ury's correction n/4 (1 + sqrt(1 + 2(r + 1)/(r n Δ)))² (the help's formula is r = 1); survival
  events (1 + r)² θ²/(r log(HR)²).
- Accuracy of clinfun: its roots have a tolerance of about 1e-4 (two-look boundaries 1e-6 off, sample sizes 2e-5 to 4e-4
  off; rStats.js's α and power are exact to 1e-12 by an independent integral), and from three looks the randomised
  pmvnorm (tol 1e-5) makes the values change between runs in the fourth digit (the same call twice: 3.1790 and 3.1811).

### Choices (1.35.0; decided as recommended while the owner was away, the owner's confirmation pending)

1. **API**: `gsdesignNormal(ifrac, delta, { sd, r, sigLevel, power, deltaEb, deltaFb, alternative })`,
   `gsdesignBinomial(ifrac, pC, pE, { ..., pooledVariance, CPS })`, `gsdesignSurvival(ifrac, hazRatio, {...})` in
   `/tests`, returning `efficacyBoundary`, `futilityBoundary`, `drift` (new), and `sampleSize` (total) or `numEvents`.
   `tol` and pmvnorm's "..." are not offered (the probabilities are computed by recursive integration, deterministic).
2. **Accuracy**: exact roots (1e-13) and crossing probabilities (about 1e-10; Jennison and Turnbull ch. 19's recursion
   with composite Gauss-Legendre rules) instead of clinfun's: results differ from clinfun by up to 4e-4 (two looks) and
   3e-3 (three or more, where clinfun is random); a documented difference (r-inaccurate).
3. **Two-sided futility bounds at or below 0**: -Infinity as clinfun.

## 1.35.0: powerSurvEpi's interaction, stratified and pilot-data forms; a McNemar sample-size search; epiR's simple estimation

Reference basis: the help pages of powerSurvEpi 0.1.5 (`powerEpiInt.default0`, `.default1`, `powerEpiInt2`,
`ssizeEpiInt.*`, `power.stratify`, `ssize.stratify`, `powerCT`, `ssizeCT`, `powerEpi`, `ssizeEpi`, `numDEpi`), epiR
(`epi.sssimpleestb`, `epi.sssimpleestc`, and for the families left out `epi.sscompb`, `epi.sscompc`, `epi.sscohortc`,
`epi.sscc`, `epi.ssxsectn`; experiments/feat135-diag3-help2.R) and exact2x2 (`powerPaired2x2`), their public outputs
(experiments/feat135-diag3-power1.R, pilotct1.R, mcnemar1.R; log experiments/feat135-diag3-log.md 11-17) and the papers
the helps cite (Schmoor, Sauerbrei and Schumacher 2000; Palta and Amini 1985; Rosner 2006 section 14.12; Latouche et al.
2004; Humphry, Cameron and Gunn 2004; Levy and Lemeshow 1999). No source.

**Interaction** (`powerEpiInt`, `ssizeEpiInt`): power Φ(−z_{1−α/2} + √(n [log θ]² ψ / F)), n = ⌈(z_{1−α/2} + z_power)² F
/ ([log θ]² ψ)⌉, F = G / (p (1 − p)(1 − ρ²)) (`.default0`, and `*Int2` with p, q, p0, p1, ρ², G from the counts as the
help) or Σ 1/p_ij (`.default1`); the two F are equal for one table (`*Int2`'s power equals `.default1`'s with the
counts' proportions, 0.824357411 in the help's example). R to 1e-15.

**Stratified** (`powerStratify`, `ssizeStratify`): n = ⌈(z_{1−α} + z_power)² / μ²⌉ with the help's V_s (one-sided z_{1−α}:
146 in the help's example; the two-sided z gives 179). R's `power.stratify` minimises (ssize(power) − n)² by optim over
[power.low, power.upp]: the rounded-up size makes the objective flat on a plateau, so R returns a point of it (0.900399
for n = 146, where the formula's power is 0.901213) and, from its start 0.8, stops at a bound when the plateau is far
(n = 50: 0.001 with objective 23; n = 5000: 0.999 with objective 4710).

**Pilot forms** (`powerCT`, `ssizeCT`, `powerEpi`, `ssizeEpi`, `numDEpi` with a pilot data set as the first argument,
overloads as decided in 2026-11-16's API choice 4): the CT life table is the control group's at its distinct times:
mat.event (events, censorings, survivors, at risk), lambda_i = d_i / n_i, RRlambda = RR lambda (not from the
experimental group's data, as the help notes), delta_i = c_i / (n_i − d_i), A, B, C the products over the earlier
rows, D = lambda A C, E = RRlambda B C, pC = Σ D, pE = Σ E (Oph: R's tables to 1e-14, pC 0.489010989, pE 0.370722796).
**R's lambda at the first time is (d_1 + c_1) / n_1** (designed inputs, pilotct1: 0.5 for one event and one censoring
in four, 0.6 for one event and two censorings in five; later times d_i / n_i; Oph has no censoring at its first time).
The Epi forms: p = mean(x1), ρ² = cor(x1, x2)² (Pearson), ψ = mean(failureFlag); numDEpi has no failureFlag (R:
"unused argument").

**McNemar** (`ssizePaired2x2`): exact2x2 has no sample-size function. The smallest n with powerPaired2x2 ≥ the target,
by n = 1, 2, ...; R's power sequences in the fixture give the same n. **R's powerPaired2x2 with errbound = 0 and pb > pc
is wrong** (pb 0.3, pc 0.1: 0 at n = 6, 0.000374 at n = 10, 0.0422 at n = 17, where errbound = 1e-6, errbound = 1e-12
and the mirror pb 0.1, pc 0.3 with errbound = 0 all give 0.000729, 0.0270700, 0.1293543; experiments/
feat135-diag3-mcnemar1.R); rStats.js's powerPaired2x2 is right there.

**epiR simple estimation** (`epiSssimpleestb`, `epiSssimpleestc`): b as Humphry et al. with the correction n / (1 + n / N);
c as Levy and Lemeshow with N: z² N σ² / (z² σ² + (N − 1) ε²) (the help shows n / (1 + n / N), which is b's), and
**without N R uses N = 10^7** in the same formula (34.5730133 where z² σ² / ε² = 34.5731294; matched to 1e-14 with N =
1e7).

### Choices (1.35.0; decided as recommended while the owner was away, the owner's confirmation pending)

1. epiR's other families: `epi.sssimpleestb` and `epi.sssimpleestc` (estimation: one formula each, no modes). Left out
   for now: `epi.sscompb`/`epi.sscompc` (their outputs show reversed allocation in compb: n.treat = total / (1 + r)
   against the help's r = treat / control, and in compc's finite-population case a correction per group with r
   ignored in the split and the design effect not applied; each needs its own Choices), `epi.sscohortc`, `epi.sscc`,
   `epi.ssxsectn` and the cluster, stratified, diagnostic and surveillance families (three modes each).
2. Interaction: two functions `powerEpiInt`/`ssizeEpiInt` taking R's three covariate forms as a discriminated object
   (alternative: six functions named after R's methods). The counts form returns R's derived quantities in `pilot`.
3. Stratified: the exact solution of the formula (R's optim plateau and bound failures documented, not imitated).
4. Pilot CT: lambda_1 = d_1 / n_1 (Rosner's definition) where R counts the first time's censorings as failures; a
   difference to report (NEW-diag3-3 below).
5. Pilot Epi: a constant x1 or x2 is an error (R: NA results).
6. McNemar: `ssizePaired2x2` returns the first n reaching the target (the power saw-tooths: with pb 0.3, pc 0.6 the
   powers at n = 7 and 8 are 0.0607 and 0.0523), `nmax` default 2000 (an error beyond).
7. epiSssimpleestc without N: the infinite-population formula (R's N = 10^7 substitute documented; 3e-6 relative).
