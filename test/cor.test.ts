import { cor, corTest } from "../src/index.js";
import { arg, defined, htestSuite } from "./helpers/htest.js";

htestSuite({
  name: "cor",
  call: (a) => ({ value: cor(arg.vec(a.x)!, arg.vec(a.y)!, defined({ method: arg.str(a.method) })) }),
  tolerance: 1e-15,
});

htestSuite({
  name: "corTest",
  call: (a) =>
    corTest(
      arg.vec(a.x)!,
      arg.vec(a.y)!,
      defined({
        alternative: arg.str<"two.sided" | "less" | "greater">(a.alternative),
        method: arg.str(a.method),
        exact: arg.bool(a.exact),
        confLevel: arg.num(a.confLevel),
        continuity: arg.bool(a.continuity),
      }),
    ),
  tolerance: 1e-12,
  knownDifference: (a, field, expected) =>
    a.method === "kendall" &&
    arg.vec(a.x)!.length === 2 &&
    Number.isNaN(expected) &&
    (field === "statistic" || field === "pValue")
      ? "R's Kendall variance for n = 2 takes 0/0 in the second tie term, which is 0 (issue #134)"
      : undefined,
  // (Data of size 1e-200: R 4.5.2's sums of squares underflowed to 0, and its cor was NaN with "the standard deviation
  // is zero"; the fixture, made with R 4.6.2, has no such warning there, and the substitute for it was removed)
});
