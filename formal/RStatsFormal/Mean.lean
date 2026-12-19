import Mathlib

/-!
# Mean

A first formal specification for the arithmetic mean used by rStats.js.

This file specifies the mathematical function over exact real numbers. It does
not, by itself, prove that the JavaScript implementation using IEEE-754
numbers is equivalent to this specification.
-/

/-- Arithmetic mean of a finite list of real observations. -/
def RStats.mean (xs : List ℝ) : ℝ :=
  xs.sum / (xs.length : ℝ)

@[simp]
theorem RStats.mean_nil : RStats.mean [] = 0 := by
  simp [RStats.mean]

@[simp]
theorem RStats.mean_singleton (x : ℝ) : RStats.mean [x] = x := by
  simp [RStats.mean]
