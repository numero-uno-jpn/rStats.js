import type { Draft, RCodeFunction } from "./types.js";
type Entry = RCodeFunction & {
    arity: number;
};
export declare const LINEAR: {
    corTest: Entry;
    lm: Entry;
    aov: Entry;
    aovSummary: Entry;
    TukeyHSD: Entry;
    anova: Entry;
    Anova: RCodeFunction & {
        arity: number;
    };
    confint: RCodeFunction & {
        arity: number;
    };
    predict: Entry;
    lmRstandard: RCodeFunction & {
        arity: number;
    };
    lmRstudent: Entry;
    lmHatvalues: Entry;
    lmCooksDistance: Entry;
    lmCovratio: Entry;
    lmDfbeta: Entry;
    lmDfbetas: Entry;
    lmDffits: Entry;
    lmInfluence: Entry;
    lmInfluenceMeasures: Entry;
    glmHatvalues: Entry;
    glmCooksDistance: RCodeFunction & {
        arity: number;
    };
    glmRstandard: RCodeFunction & {
        arity: number;
    };
    glmRstudent: Entry;
    glmDfbeta: Entry;
    glmInfluence: Entry;
    glmInfluenceMeasures: Entry;
    vcovHC: RCodeFunction & {
        arity: number;
    };
    vcovCL: Entry;
    coeftest: Entry;
    partialR: Entry;
    step: Entry;
    stepAIC: Entry;
    drop1: Entry;
    add1: Entry;
    extractAIC: RCodeFunction & {
        arity: number;
    };
    polr: Entry;
    polrSummary: Entry;
    polrConfint: Entry;
    polrPredict: {
        arity: number;
        options: {
            newdata: "written";
            rowNames: "refused";
            type: "written";
        };
        write([fit, given]: readonly unknown[], draft: Draft): string | undefined;
    };
};
export {};
