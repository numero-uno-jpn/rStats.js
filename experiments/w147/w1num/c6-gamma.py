# High-precision gamma(x) for doubles x in (33, 171.6) and (-171.6, -33) (W1 numerics 6b). mpmath only.
# Output: one line per x: the double x as hex-float repr and gamma(x) to 25 significant digits.
import mpmath as mp, random, struct
mp.mp.dps = 50
random.seed(20261218)
xs = []
for _ in range(400):
    xs.append(random.uniform(33, 171.62))
for _ in range(200):
    xs.append(-random.uniform(33, 177))
xs += [34.0, 50.0, 100.0, 150.0, 170.0, 171.0, 171.5, 171.6, 33.5, 60.25, -33.5, -100.25, -150.5, -170.5, -171.5, -175.5]
for x in xs:
    v = mp.gamma(mp.mpf(x))
    print(repr(x), mp.nstr(v, 25))
