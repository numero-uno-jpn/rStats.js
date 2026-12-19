import Mathlib
import RStatsFormal.Mean

/-!
# Population and sample variance

These definitions are mathematical specifications over exact real numbers.
The sample variance is defined only when at least two observations are
present; the Option result makes that precondition explicit.
-/

/-- Population variance, with divisor n. -/
def RStats.populationVariance (xs : List ℝ) : ℝ :=
  (xs.map (fun x => (x - RStats.mean xs) ^ 2)).sum / (xs.length : ℝ)

/-- Sample variance, with Bessel's correction (divisor n - 1). -/
def RStats.sampleVariance (xs : List ℝ) : Option ℝ :=
  if h : 1 < xs.length then
    some ((xs.map (fun x => (x - RStats.mean xs) ^ 2)).sum /
      ((xs.length - 1 : ℕ) : ℝ))
  else
    none

@[simp]
theorem RStats.populationVariance_nil :
    RStats.populationVariance [] = 0 := by
  simp [RStats.populationVariance]

@[simp]
theorem RStats.populationVariance_singleton (x : ℝ) :
    RStats.populationVariance [x] = 0 := by
  simp [RStats.populationVariance, RStats.mean]
