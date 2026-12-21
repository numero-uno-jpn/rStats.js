| claim kind | verified | refuted | unverifiable |
|---|---:|---:|---:|
| label | 118 | 0 | 0 |
| choice | 52 | 0 | 0 |
| constraint | 11 | 1 | 7 |
| applies | 6 | 1 | 73 |
| error | 46 | 1 | 8 |
| details | 0 | 0 | 20 |
| constraint-none | 0 | 0 | 99 |

Refuted:

- aov error The response contains a non-finite value in a multistratum fit.: the trigger call did not throw
- clmm constraint options.nAGQ ((value >= -100 and value <= 100)): -100.0001 invalid but accepted | 100.0001 invalid but accepted
- glmResiduals applies options.type (not type): false on base 0 (glm) but "pearson" changed the result
