import Mathlib

/-!
# Population and sample variance

These definitions are mathematical specifications over exact real numbers.
Empty and undersized samples are represented explicitly by none, so the
specification does not silently assign a numeric result where the statistic
is undefined.
-/

noncomputable section

/-- Arithmetic mean used internally after the nonempty-input precondition. -/
private def RStats.meanValue (xs : List ℝ) : ℝ :=
  xs.sum / (xs.length : ℝ)

/-- Population variance, with divisor n; undefined for an empty list. -/
def RStats.populationVariance (xs : List ℝ) : Option ℝ :=
  if h : 0 < xs.length then
    some ((xs.map (fun x => (x - RStats.meanValue xs) ^ 2)).sum /
      (xs.length : ℝ))
  else
    none

/-- Sample variance, with Bessel's correction (divisor n - 1). -/
def RStats.sampleVariance (xs : List ℝ) : Option ℝ :=
  if h : 1 < xs.length then
    some ((xs.map (fun x => (x - RStats.meanValue xs) ^ 2)).sum /
      ((xs.length - 1 : ℕ) : ℝ))
  else
    none

@[simp]
theorem RStats.populationVariance_nil :
    RStats.populationVariance [] = none := by
  simp [RStats.populationVariance]

@[simp]
theorem RStats.populationVariance_singleton (x : ℝ) :
    RStats.populationVariance [x] = some 0 := by
  simp [RStats.populationVariance, RStats.meanValue]

@[simp]
theorem RStats.sampleVariance_nil :
    RStats.sampleVariance [] = none := by
  simp [RStats.sampleVariance]

@[simp]
theorem RStats.sampleVariance_singleton (x : ℝ) :
    RStats.sampleVariance [x] = none := by
  simp [RStats.sampleVariance]

end
