| claim kind | verified | refuted | unverifiable |
|---|---:|---:|---:|
| label | 118 | 0 | 0 |
| choice | 52 | 0 | 0 |
| constraint | 9 | 3 | 6 |
| applies | 3 | 0 | 76 |
| error | 45 | 2 | 12 |
| details | 0 | 0 | 20 |
| constraint-none | 0 | 0 | 89 |

Refuted:

- aov error The response contains a non-finite value: the trigger call did not throw
- mvrnorm constraint n ((value >= 1) and (isInteger(value))): 1.5 invalid but accepted
- getRandomSeed error the random number generator has not been seeded yet: the trigger call did not throw
- clmm constraint options.nAGQ ((value >= -100 and value <= 100) and (isInteger(value))): -99.5 invalid but accepted
- pairs constraint options.ref ((value >= 1) and (isInteger(value))): 1.5 invalid but accepted
