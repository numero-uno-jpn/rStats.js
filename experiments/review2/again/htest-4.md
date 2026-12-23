# htest-4: pwr, power, sampleSize, sampleSizeExtra, trialSize, webPower, gsdesign, selectionDesign

| id | file:line | summary | status | severity |
|---|---|---|---|---|
| F1 | sampleSize.ts (epi: E = D - margin; power `Math.abs(D - delta)`) | epiSssupb/epiSssupc: a true difference below the superiority margin gives power near 1 and a finite, small n | confirmed | high |
| F2 | webPower.ts:333 | wpCorrelation two-sided takes abs(r) also when rho0 != 0: mirrored inputs differ | confirmed | high |
| F3 | webPower.ts:343-344 | wpCorrelation solving r with rho0 != 0: "no correlation gives the power" though two roots exist | confirmed | medium |
| F4 | gsdesign.ts upperCrossing (panels `ceil((c-a)*4)`) | 3+ looks with two early information fractions very close: boundaries and sample size badly wrong | confirmed | medium |
| F5 | sampleSize.ts powerPaired2x2 (`direction = pb >= pc`) | nullOddsRatio between 1 and pb/pc: the non-strict/one-sided power counts the wrong direction | confirmed | medium |
| F6 | pwr.ts pwrRTest (`rc = sqrt(t^2/den)`) | one-sided sigLevel > 0.5: sign of the critical t lost, power equals that of 1 - sigLevel | confirmed | low |

## F1
`epiSssupc(10, 10, 1, 1, {n:100}).power` -> 0.99960; `{power:.8}.nTotal` -> 26. `epiSssupb(.3,.5,.1,{n:400}).power` -> 0.999998 (treatment 0.2 WORSE than control); `{power:.9}.nTotal` -> 88.
Expected: superiority means D - delta > 0. Here D <= 0 < delta: power = Phi((D-delta)/se - z) ~ 0, and no n reaches the target (epiSsninfb errors in the matching case; the TrialSize functions warn).
Cause: n uses E^2 with E = D - delta (sign lost); power uses e = |D - delta|/se. Probably the same as epiR (not checkable here); D0661 covers only the unequal-allocation variance.

## F2
`wpCorrelation({n:50,r:0.5,rho0:0.3}).power` -> 0.38165; `({n:50,r:-0.5,rho0:-0.3})` -> 0.99997. `{r, rho0:.3, power:.8}.n` for r=.5 -> 138.6, for (r=-.5,rho0=-.3) -> 12.7.
Expected: equal (two-sided test of rho = rho0 is symmetric under (r,rho0) -> (-r,-rho0)). Also r=-0.5, rho0=0.3 is computed as r=+0.5 (0.38 instead of near 1).
Cause: `r = Math.abs(r)`. Stated in the TSDoc ("as WebPower"), not in differences-from-r.md.

## F3
`wpCorrelation({n:50, rho0:0.5, power:0.8})` -> RangeError "no correlation in (0, 1) gives the power 0.8" (same for rho0:-0.5).
Expected: roots r = 0.14329 and r = 0.74200 (bisection on the function's own power; difference from 0.8 below 1e-15).
Cause: power is not monotone in r on (0,1) when rho0 > 0; rootIn requires opposite signs at the two ends. With rho0 < 0, the needed r may be negative, outside the two-sided range.

## F4
`gsdesignNormal([0.5,0.500001,1],0.5)` -> boundaries 3.6506, 3.6506, 2.5813, n = 40.3; `[0.5,0.5001,1]` -> 2.797, 2.797, 1.978, n = 126.5. `[0.5,0.50001,1]` -> n = 75.2; `[0.5,0.50005,1]` -> 123.4; `[0.2,0.4,0.40001,1]` -> 4.77, 3.37, 3.37, 2.13, n = 77.
Expected: continuity in the look times (about the two-look design, n 126.6). Monte Carlo (1e6) two-sided type I error of the returned boundaries for the 0.500001 case: 0.0100 instead of 0.05.
Cause: the density of Z_k is integrated with a fixed panel width 0.25, while the transition kernel has sd sqrt(dt/t_k) (0.0014 here), so the second density is missed. Two looks are not affected. gsdesignBinomial/Survival share it.

## F5
`powerPaired2x2(0.3,0.2,200,{nullOddsRatio:3})` -> 1.8e-7; `alternative:"one.sided"` -> 8.0e-7; `strict:true` -> 0.87992. ssizePaired2x2(0.3,0.2,0.8,{nullOddsRatio:3,nmax:400}) throws "does not reach"; with strict:true n = 161.
Expected: the true odds ratio 1.5 is below the null 3, so the correct direction is "lower": independent exact sum gives 0.87992.
Cause: direction taken from pb >= pc, not from pb/(pb+pc) >= nullOddsRatio/(1+nullOddsRatio). May be exact2x2's behaviour (not checkable); no differences entry for it.

## F6
`pwrRTest({n:60,r:0,sigLevel:0.9,alternative:"greater"}).power` -> 0.10045 (same as sigLevel 0.1). Expected about 0.9 (level of the test at r = 0). Cause: critical r = sqrt(t^2/(t^2+n-2)) is never negative. Probably pwr's formula; no entry.

## Coverage
Read: all eight files (comments mostly stripped for sampleSize, sampleSizeExtra, trialSize, webPower, gsdesign, selectionDesign; a few survival/pilot helpers in sampleSize.ts only in part).
Ran: all pwr*, es*, cohenES, power*Test, epi*, ssize*/power* (CT, Epi, EpiInt, Stratify, Paired2x2), numDEpi, ph2simon, ph2single, TrialSize functions, mcnemarSampleSize, wpRmanova, wpCorrelation, gsdesign*, selectionDesign. Checked against hand formulas, round-trips, quadrature, brute force: no other fault.
Not covered: independent check of WebPower's and powerSurvEpi's pilot life tables (run only), gsdesign futility boundaries against an independent computation, extreme scales (only lightly).

Confirmed: high 2, medium 3, low 1.
