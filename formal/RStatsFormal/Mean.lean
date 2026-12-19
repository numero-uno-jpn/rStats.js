import Mathlib

/-!
# Mean

A first formal specification for the arithmetic mean used by rStats.js.

The empty input is represented by none rather than assigning it an artificial
numeric mean. Values are exact real numbers; JavaScript IEEE-754 behavior is
a separate implementation-verification obligation.
-/

noncomputable section

/-- Arithmetic mean of a nonempty finite list of real observations. -/
def RStats.mean (xs : List ℝ) : Option ℝ :=
  if h : 0 < xs.length then
    some (xs.sum / (xs.length : ℝ))
  else
    none

@[simp]
theorem RStats.mean_nil : RStats.mean [] = none := by
  simp [RStats.mean]

@[simp]
theorem RStats.mean_singleton (x : ℝ) : RStats.mean [x] = some x := by
  simp [RStats.mean]

end
