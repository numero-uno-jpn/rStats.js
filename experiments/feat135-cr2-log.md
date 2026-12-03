# 1.35.0: robust's CR2 against clubSandwich's procedure as an outside reader described it

The record, in order, of checking rStats.js's CR2 (`robustRma(..., { clubSandwich: true })`, 1.35.0, experiments 6
and 7 of `experiments/feat135-metafor-log.md`) against the account of clubSandwich 0.7.0's procedure in
`experiments/metafor135-chatgpt-answer.md` (item 5) and against Pustejovsky and Tipton (2018). Clean room: nobody read
the source of clubSandwich, metafor or sandwich, nor opened the URLs of the answer. The material was the answer, the
paper (arXiv 1601.01981, its text and equations), sandwich's help page of vcovCL (printed as text) and the output of
exported functions. clubSandwich is in no local image (`installed.packages()` of `rstats-oracle-amd64:4.6.2`,
`rstats-experiments:4.6.2` and the other R images on the machine): nothing is compared with its output.

## Step 1: the reader's A_j against the paper's (2026-12-03, on paper)

The paper (section 2): the working model Phi = diag(Phi_1, ..., Phi_m); the adjustment matrices satisfy criterion (6)
(which for full-rank B_i is Bell and McCaffrey's criterion (5), A_i (I - H_X)_i Phi (I - H_X)_i' A_i' = Phi_i);
the symmetric solution (7)-(8) is A_i = D_i' B_i^(+1/2) D_i, D_i the upper triangular Cholesky factor of Phi_i
(Phi_i = D_i' D_i), B_i = D_i (I - H_X)_i Phi (I - H_X)_i' D_i', B_i^(+1/2) the symmetric square root of B_i's
Moore-Penrose inverse. rStats.js's `cr2Parts` is this formula term by term (upperCholesky returns D with A = D'D;
the full rows of I - H, H = X C X'W; the Moore-Penrose root by eigen-decomposition).

The reader: Theta = diag(v_i + tau2) for rma.uni (rma.mv: the fit's marginal covariance), Theta_j = L_j L_j',
R_j = I - H_jj (the cluster's whole block of the hat matrix), G_j = L_j R_j Theta_j L_j', A_j = L_j' G_j^(-1/2) L_j,
eigenvalues at or below 1e-12 set to 0; with weights other than inverse-variance "the general form with the
contributions of all clusters".

1. With inverse-variance weights (W = Theta^-1), (I - H) Theta (I - H)' = (I - H) Theta because (I - H) X = 0, and its
   jj block is (I - H)_jj Theta_j = Theta_j - X_j M X_j' (Theta block-diagonal): the reader's R_j Theta_j is the paper's
   (I - H)_j Phi (I - H)_j' exactly, and symmetric (H = X M X'W, so H_jj Theta_j = X_j M X_j').
2. For rma.uni Theta_j is diagonal, L_j = Theta_j^(1/2) is its own transpose and every Cholesky factor: the reader's
   G_j is the paper's B_j and the reader's A_j the paper's A_j. Same matrix, nothing to fix.
3. With a non-diagonal Theta_j (rma.mv), A_j R_j Theta_j A_j for A_j = L_j' G^(-1/2) L_j and G = L_j R_j Theta_j L_j'
   is L_j' L_j, which is Theta_j only if Theta_j = L_j' L_j (L_j upper: the paper's D_j). With Theta_j = L_j L_j'
   (L_j lower) the criterion fails, so the account's "Theta_j = L_j L_j'" is a transposition slip (or L_j there is the
   upper factor); the consistent reading is the paper's, which rStats.js uses.
4. The threshold: rStats.js zeroes eigenvalues below 1e-12 times the largest (after dividing Phi by a power of two near
   its largest variance, so that the result is scale-equivariant, 1e+-300 tested). The account says "1e-12 or less";
   if clubSandwich's threshold is absolute, the two differ only where B_j's eigenvalues are near 1e-12 in absolute
   terms (variances near 1e-6, or a rank-deficient B_j whose rounding is above 1e-12). Not checked (no clubSandwich).

## Step 2: Satterthwaite and HTZ against the paper (on paper)

- (11): nu = (sum_i p_i'Phi p_i)^2 / sum_ij (p_i'Phi p_j)^2, p_i = (I - H)_i' A_i W_i X_i M c: rStats.js's
  `satterthwaite` (its g_j).
- (12)-(13): F = (eta - q + 1)/(eta q) Q on (q, eta - q + 1); Omega = G^(-1/2) C V C' G^(-1/2), G the working model's
  variance of C beta-hat; eta = q(q + 1) / sum_st sum_ij [p_si'Phi p_tj p_ti'Phi p_sj + p_si'Phi p_sj p_ti'Phi p_tj]:
  rStats.js's `htz` has the same two terms (its comment's [(g_is'Phi g_js)(g_it'Phi g_jt) + (g_is'Phi g_jt)(g_it'Phi
  g_js)]). rStats.js normalises by Omega^(-1/2) with Omega = sum_j T_jj = E[C V C'] instead of G: equal, because
  the CR2 matrix is unbiased under the working model (criterion 6). The reader's account says only "from the moments
  of the clusters' contributions": consistent, no detail to compare.

## Step 3: numbers (TS probe, not kept; then tests)

1. The reader's A_j written out independently (diagonal L_j, G_j, A_j; experiment 6's data with the unequal v2,
   EE): equal to rStats.js's CR2 to 6.7e-16.
2. "3 %": against sandwich's vcovCL(type = "HC2") (default cadjust; the fixture's cadjust = FALSE value times
   G/(G - 1) = 6/5, the ratio seen in the equal-variance case) the difference in this example is 1.1 % (the 3 % of
   the earlier record was the comparison of another quantity or example; not traced further). Candidates for what
   sandwich computes, all on the whitened model: (I - H*_jj)^(-1/2) between Theta_j^(a/2) and Theta_j^(b/2) for a, b in
   {-1, -1/2, 0, 1/2, 1} (25 forms, including the whitened Bell-McCaffrey a = 1, b = -1 and the plain a = b = 0), and
   the diagonal-only (1 - h*_i)^(-1/2): none equal sandwich's value (closest 0.7 %). Stopped guessing; designed
   experiment instead.

## Experiment 1 (designed): is sandwich's weighted HC2 unbiased under the working model? (`feat135-cr2-1`)

The CR2 of the paper is exactly unbiased when the working model is right (Theorem 1). Both estimators are quadratic
forms in y that ignore X beta, so their expectation under y ~ N(X beta, diag(v)) is the sum of their values at
y = sqrt(v_k) e_k. Run in `rstats-experiments:4.6.2` (sandwich), copied to `oracle/_metafor135-cr2x1.R` and run by
`oracle/metafor135.R` on x86_64 (fixture key `cr2x1`).

1. Equal variances within the clusters: sandwich's expectation = (X'WX)^-1 to all digits (and its value = rStats.js's
   CR2 to 1e-15, as experiment 7 of the earlier log found).
2. Unequal variances (v2): sandwich's expectation 0.0155785441 against (X'WX)^-1 0.0155761960 (1.5e-4 relative):
   sandwich's clustered HC2 of a weighted lm does not meet Bell and McCaffrey's criterion under the working model
   diag(1/w) when the weights differ within a cluster. rStats.js's CR2 meets it to rounding (test). So the difference
   is sandwich's estimator, not an error of rStats.js (that rStats.js has the A_j of the paper and of the reader's
   account is step 1 and its test; see step 4 for another unbiased choice).
   What sandwich computes exactly was not identified (not needed: it is not the reference of clubSandwich = TRUE).
3. My error: the first version looped with `for (nm in ...)`, the loop variable of `oracle/metafor135.R`, so the
   regenerated fixture held the output under the key "uneq" instead of "cr2x1". Renamed (`case`) and regenerated; the
   fixture's other keys are unchanged (compared with the previous file), and the x86_64 values agree with the arm64
   experiment's to 6e-15.

## Step 4: rStats.js's own vcovCL (TS probe, not kept)

D0525 (rStats.js's vcovCL since an earlier version) says its clustered HC2 uses the symmetric adjustment
(I - H*_gg)^(-1/2) of the whitened model and that sandwich uses its transpose for a weighted lm. On this example
rStats.js's vcovCL(lm(weights = 1/v), type = "HC2") is exactly the whitened candidate of step 3 (0.0846750564906),
0.44 % from robustRma's CR2 and 0.68 % from sandwich. It is unbiased under the working model too (the sum over
sqrt(v_k) e_k equals (X'WX)^-1 to 1.7e-15): criterion (5) has more than one solution when Theta_j is not a multiple of
the identity, and the whitened one, Theta_j^(1/2) (I - H*_jj)^(-1/2) Theta_j^(-1/2) in the X'W A e form, is not
symmetric. The paper's (7) is "a symmetric solution" with Phi = Theta, and the reader's A_j = L_j' G_j^(-1/2) L_j is
symmetric and equal to it: so unbiasedness alone does not pick clubSandwich's A_j, the reader's form does (test 1).
Three estimators then, equal where the variances are equal within each cluster: robustRma's CR2 (paper, reader),
vcovCL's whitened CR2 (unbiased, D0525), sandwich's weighted HC2 (not unbiased). Nothing changed in vcovCL (sandwich's
convention is its reference; the choice of D0525 is out of this task's scope).

## Tests added (`test/metafor135.test.ts`, "CR2 against clubSandwich's procedure ...")

- The reader's A_j, implemented in the test, equals rStats.js's CR2 (EE and REML fits, unequal variances) to 1e-13.
- Unbiasedness: sum_k V(sqrt(v_k) e_k) = (X'WX)^-1 (R's value) for the unequal and equal variances; with user weights
  M X'W Theta W X M (the general form with the full rows of I - H); rma.mv with a fixed sigma2 (non-diagonal working
  model, 6 clusters): sum_k V(F e_k) = the fit's vb (F the Cholesky factor of Phi) to 1e-11. sandwich: the equal case
  equals rStats.js and is unbiased, the unequal case misses by more than 1e-4.
- Satterthwaite's nu and the HTZ eta against the exact normal-theory moments of the quadratic forms d'Vd, whose
  matrices are recovered from robustRma by polarisation (two slopes, unequal variances): 1e-10.
- Mutation checks (temporary edits of `cr2Parts`, reverted): the lower Cholesky factor in place of D_j fails the
  rma.mv unbiasedness test; the HTZ term (p_si'Phi p_tj)^2 in place of p_si'Phi p_tj p_ti'Phi p_sj fails the eta test.

Conclusion: no change to the computation. The comments of `src/meta/rmaRobust.ts` and Choice 21 now say what was
checked.
