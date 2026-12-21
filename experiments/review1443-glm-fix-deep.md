# GLM fixes 1.44.3: deep

Findings: distributions1-deep G1, distributions2-deep G1, multivariate-deep G2, multivariate-deep H2. Files: src/distributions/hypergeometric.ts, src/distributions/summary.ts, src/multivariate/naiveBayes.ts, src/multivariate/ca.ts. Related tests: 40.

Round 1: 0 edit problems; fail


Round 2: 0 edit problems; fail


**Reverted** (still failing):
```
…=<dir>: the differing cases of each experiment written…
    478|     if (process.env.FUZZ_DUMP) writeFileSync(`${process.env.FUZZ_DUMP}…
    479|     expect(unexpected, "differences from R not listed as known").toEqu…
       |                                                                  ^
    480|     expect(stale, "known differences that no longer differ").toEqual([…
    481|   } finally {
 ❯ test/fuzz1351-distributions-dpq.test.ts:131:20

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[1/2]⎯

 FAIL  test/hyper.test.ts > dhyper > matches R (R version 4.6.2 (2026-10-29))
AssertionError: 88 case(s) exceeded the tolerance:
  {"x":"-1","m":"5","n":"5","k":"4","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"5","m":"5","n":"5","k":"4","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"Inf","m":"5","n":"5","k":"4","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"-Inf","m":"5","n":"5","k":"4","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"0","m":"10","n":"7","k":"8","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"9","m":"10","n":"7","k":"8","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"Inf","m":"10","n":"7","k":"8","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"-Inf","m":"10","n":"7","k":"8","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"2","m":"1","n":"1","k":"1","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"-1","m":"1","n":"1","k":"1","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"Inf","m":"1","n":"1","k":"1","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"-Inf","m":"1","n":"1","k":"1","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"1","m":"0","n":"5","k":"3","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"-1","m":"0","n":"5","k":"3","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"0.5","m":"0","n":"5","k":"3","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"1e-08","m":"0","n":"5","k":"3","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"Inf","m":"0","n":"5","k":"3","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"-Inf","m":"0","n":"5","k":"3","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"4","m":"5","n":"0","k":"3","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"2","m":"5","n":"0","k":"3","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"3.5","m":"5","n":"0","k":"3","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"3.0000000099999999","m":"5","n":"0","k":"3","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"Inf","m":"5","n":"0","k":"3","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"-Inf","m":"5","n":"0","k":"3","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"1","m":"5","n":"5","k":"0","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"-1","m":"5","n":"5","k":"0","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"0.5","m":"5","n":"5","k":"0","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"1e-08","m":"5","n":"5","k":"0","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"Inf","m":"5","n":"5","k":"0","log":true}
    expected -Infinity  actual 0  rel Infinity
  {"x":"-Inf","m":"5","n":"5","k":"0","log":true}
    expected -Infinity  actual 0  rel Infinity
  ... and 58 more: expected [ …(88) ] to have a length of +0 but got 88

- Expected
+ Received

- 0
+ 88

 ❯ test/helpers/suite.ts:160:56
    158|         return;
    159|       }
    160|       expect(mismatches, formatMismatches(mismatches)).toHaveLength(0);
       |                                                        ^
    161|       // A known difference that no case needs any more fails, so that…
    162|       // rStats.js was fixed) is removed

⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯⎯[2/2]⎯


tsc: pass
```
