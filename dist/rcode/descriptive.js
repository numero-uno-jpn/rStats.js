// The R code of summaries of a sample and of the tests of normality and outliers (rCode).
//
// Written for rStats.js (no ported code) from the help pages of base and stats, e1071 (skewness, kurtosis), nortest and
// outliers (grubbs.test).
import { flag, num, simple } from "./simple.js";
const NA_RM = { naRm: flag("na.rm") };
const FAR = { message: "for data far from 0 against their spread R loses digits that rStats.js keeps.", difference: "D0118" };
const BORDER = "a rank that is a whole number but for the rounding of the computer: R can take the next value (types 1 to 3).";
export const DESCRIPTIVE = {
    mean: simple({ r: "mean", args: ["sample"], options: { trim: num("trim"), ...NA_RM }, check: (_a, { trim }, draft) => {
            if (trim !== undefined)
                draft.note("different-in-r", "a number of trimmed values that is whole but for the rounding of the computer (0.29 of 100) is rounded down by R.", { option: "trim", difference: "D1680" });
            return true;
        } }),
    sd: simple({ r: "sd", args: ["sample"], options: NA_RM }),
    variance: simple({ r: "var", args: ["sample"], options: NA_RM }),
    median: simple({ r: "median", args: ["sample"], options: NA_RM }),
    quantile: simple({
        r: "quantile", args: ["sample", { kind: "numbers", name: "probs", optional: true }], options: { type: num("type"), ...NA_RM },
        check: (_a, { type }, draft) => {
            if (type === 1 || type === 2 || type === 3)
                draft.note("different-in-r", BORDER, { option: "type", difference: "D1680" });
            return true;
        },
    }),
    IQR: simple({ r: "IQR", args: ["sample"], options: { type: num("type"), ...NA_RM } }),
    mad: simple({ r: "mad", args: ["sample"], options: { center: num("center"), constant: num("constant"), low: flag("low"), high: flag("high"), ...NA_RM } }),
    // (rStats.js always leaves out the missing values)
    skewness: simple({ r: "e1071::skewness", args: ["sample"], options: { type: num("type") }, always: ["na.rm = TRUE"], notes: [FAR] }),
    kurtosis: simple({ r: "e1071::kurtosis", args: ["sample"], options: { type: num("type") }, always: ["na.rm = TRUE"], notes: [FAR] }),
    table: simple({ r: "table", args: ["sample"], options: { useNA: { kind: ["no", "ifany", "always"], name: "useNA" } } }),
    shapiroTest: simple({ r: "shapiro.test", args: ["sample"] }),
    lillieTest: simple({ r: "nortest::lillie.test", args: ["sample"] }),
    cvmTest: simple({ r: "nortest::cvm.test", args: ["sample"] }),
    sfTest: simple({ r: "nortest::sf.test", args: ["sample"] }),
    adTest: simple({ r: "nortest::ad.test", args: ["sample"] }),
    grubbsTest: simple({
        r: "outliers::grubbs.test", args: ["sample"],
        // (rStats.js has type 10 only)
        options: { type: { kind: "number", name: "type" }, opposite: flag("opposite"), twoSided: flag("two.sided") },
        check: (_a, { type, twoSided }, draft) => {
            if (type !== undefined && type !== 10)
                return draft.refuse("value", "rStats.js has type 10 only", { option: "type" }) !== undefined;
            if (twoSided === true)
                draft.note("different-in-r", "where the one-sided p-value is above 0.5, R gives 2 - 2p as the two-sided one, rStats.js 1.", { option: "twoSided", difference: "D1564" });
            return true;
        },
    }),
};
