import type { MetaResult } from "../meta/metagen.js";
import { type RmaResult } from "../models/metaAnalysis.js";
import { type RmaMhResult } from "../meta/rmaMh.js";
import { type RmaMvResult } from "../meta/rmaMv.js";
import type { RmaGlmmResult } from "../meta/rmaGlmm.js";
/**
 * Options for {@link forestPlotData}.
 *
 * @category Plot data
 */
export interface ForestPlotDataOptions {
    /** The study labels. Default the fit's `studlab` (rma.mh, rma.peto and rma.mv fits: their labels), else
     * `"Study 1"`, `"Study 2"`, ... */
    labels?: readonly string[];
    /** The level of the study intervals. Default the fit's `level` (0.95 unless the fit was given another); the pooled
     * intervals are the fit's. */
    level?: number;
    /** A transformation of the estimates and limits, such as `Math.exp` for log odds ratios. Default none. */
    transform?: (x: number) => number;
    /** Show the common effect estimate (meta's results only). Default `true`. */
    common?: boolean;
    /** Show the random effects estimate (meta's results only). Default `true`. */
    random?: boolean;
    /** Show the prediction interval (meta's results only). Default `false`. */
    prediction?: boolean;
}
/**
 * Plot data for a forest plot of a meta-analysis from {@link metagen} (and the other meta functions that return a
 * {@link MetaResult}) or of an intercept-only {@link rma} fit: one row per study (from the top: `y` = k, k - 1, ...,
 * 1), then the pooled estimates below 0.
 * Not an R function. R's plots draw these values without returning them.
 *
 * Layers: `studies` (`label`, `y`, `estimate`, `lower`, `upper`, `se`, `weight` in percent: the random effects
 * weights when the random effects estimate is shown, else the common effect ones; for rma 1 / (vi + tau2));
 * `pooled` (`label`, `y`, `estimate`, `lower`, `upper`, `type`: "common", "random", "prediction"); `diamonds`
 * (closed polygons `x`, `y`, `group`, one per pooled estimate). `meta` carries tau2, I2, Q and its p-value.
 *
 * @param fit The meta-analysis or intercept-only meta-regression fit to represent in the forest plot.
 * @param options Study labels, study-interval level, estimate transformation, and which pooled estimates or prediction interval to show.
 * @example
 * ```ts
 * const m = metagen([0.2, 0.5, -0.1], [0.1, 0.2, 0.15]);
 * forestPlotData(m, { labels: ["A", "B", "C"] }).layers.studies[0].label; // "A"
 * ```
 *
 * @throws RangeError for a meta-regression (rma with moderators) or a label count that differs from the studies.
 * @category Plot data
 */
export declare function forestPlotData(fit: MetaResult | RmaResult | RmaMhResult | RmaMvResult | RmaGlmmResult, options?: ForestPlotDataOptions): {
    /** The layers to draw. */
    layers: {
        /** One row per study. */
        studies: {
            /** The study label. */
            label: string;
            /** The row of the study (k for the top row, down to 1). */
            y: number;
            /** The study estimate (transformed when `transform` is given). */
            estimate: number;
            /** The lower limit of the study interval (at `level`). */
            lower: number;
            /** The upper limit of the study interval (at `level`). */
            upper: number;
            /** The standard error of the study estimate (on the original scale). */
            se: number;
            /** The weight of the study in percent. */
            weight: number;
        }[];
        /** The pooled estimate, one row below the studies. */
        pooled: {
            /** The row label of the pooled estimate. */
            label: string;
            /** The row of the pooled estimate. */
            y: number;
            /** The pooled estimate (transformed when `transform` is given). */
            estimate: number;
            /** The lower limit of the pooled interval. */
            lower: number;
            /** The upper limit of the pooled interval. */
            upper: number;
            /** Which pooled estimate: "common" for rma.mh, rma.peto and an equal-effects rma.glmm, else "random". */
            type: string;
        }[];
        /** The diamond of the pooled estimate, as a closed polygon. */
        diamonds: {
            /** The x position of the polygon vertex. */
            x: number;
            /** The y position of the polygon vertex. */
            y: number;
            /** The label of the pooled estimate the polygon belongs to. */
            group: string;
        }[];
    };
    /** Summary values for annotations. */
    meta: {
        /** The Q statistic of heterogeneity. */
        Q: number;
        /** The p-value of Q. */
        pvalQ: number;
        /** The suggested x axis label. */
        xLabel: string;
        /** The between-study variance. */
        tau2?: never;
        /** I2 of the fit. */
        I2?: never;
    } | {
        /** The between-study variance. */
        tau2: number;
        /** I2 of the fit. */
        I2: number;
        /** The likelihood ratio test statistic of heterogeneity. */
        Q: number;
        /** The p-value of the likelihood ratio test of heterogeneity. */
        pvalQ: number;
        /** The suggested x axis label. */
        xLabel: string;
    } | {
        /** I2 of the fit. */
        I2: number;
        /** The Q statistic of heterogeneity. */
        Q: number;
        /** The p-value of Q. */
        pvalQ: number;
        /** The suggested x axis label. */
        xLabel: string;
        /** The between-study variance. */
        tau2?: never;
    };
};
/**
 * Options for {@link funnelPlotData}.
 *
 * @category Plot data
 */
export interface FunnelPlotDataOptions {
    /** The level of the pseudo confidence region. Default the fit's `level` (0.95 unless the fit was given another). */
    level?: number;
    /** The centre of the region: `"common"` (default, as meta's funnel), `"random"`, or a number. */
    reference?: "common" | "random" | number;
    /**
     * Levels of a contour-enhanced funnel plot (Peters et al. 2008), around `contourCentre`, such as `[0.9, 0.95,
     * 0.99]`. Default none.
     */
    contours?: readonly number[];
    /** The centre of the contours (the null effect). Default `0`. */
    contourCentre?: number;
    /** The number of standard errors of the region's outline. Default `50`. */
    n?: number;
}
/**
 * Plot data for a funnel plot from a {@link MetaResult} or an {@link rma} fit: the studies' estimates against their
 * standard errors (plot the y axis reversed, 0 at the top), the reference line and the pseudo confidence region
 * reference +- z se for se from 0 to the largest standard error.
 * Not an R function. R's plots draw these values without returning them.
 *
 * Layers: `studies` (`x` = estimate, `y` = standard error); `region` (`y`, `xmin`, `xmax`); `reference` (two points
 * of the vertical line); `contours` (`level`, `y`, `xmin`, `xmax`).
 *
 * @param fit The meta-analysis result or fitted meta-analysis model whose study estimates and standard errors are plotted.
 * @param options The pseudo-region level and reference, and optional contour levels and centre.
 * @example
 * ```ts
 * funnelPlotData(metagen([0.2, 0.5, -0.1, 0.3], [0.1, 0.2, 0.15, 0.3])).layers.region.length; // 50
 * ```
 *
 * @category Plot data
 */
export declare function funnelPlotData(fit: MetaResult | RmaResult, options?: FunnelPlotDataOptions): {
    /** The layers to draw. */
    layers: {
        /** The study points. */
        studies: {
            /** The study estimate. */
            x: number;
            /** The standard error of the study. */
            y: number;
        }[];
        /** The pseudo confidence region, one row per standard error of the grid. */
        region: {
            /** The standard error at this point of the outline. */
            y: number;
            /** The left edge of the region, reference - z * se. */
            xmin: number;
            /** The right edge of the region, reference + z * se. */
            xmax: number;
        }[];
        /** The two end points of the vertical reference line. */
        reference: {
            /** The x position of the reference line. */
            x: number;
            /** The standard error at the end point (0 at the top). */
            y: number;
        }[];
        /** The contour lines of the contour-enhanced plot (empty without `contours`). */
        contours: {
            /** The level of the contour. */
            level: number;
            /** The standard error at this point of the contour. */
            y: number;
            /** The left edge of the contour, centre - z * se. */
            xmin: number;
            /** The right edge of the contour, centre + z * se. */
            xmax: number;
        }[];
    };
    /** Summary values for annotations. */
    meta: {
        /** The suggested x axis label. */
        xLabel: string;
        /** The suggested y axis label. */
        yLabel: string;
        /** The centre of the region (the reference line's x). */
        reference: number;
    };
};
/**
 * The comparisons netgraph needs from a {@link netmeta} fit.
 *
 * @category Plot data
 */
export interface NetgraphInput {
    /** The treatment names, in the order they are placed on the circle. */
    trts: readonly string[];
    /** The study label of each contrast. */
    studlab: readonly string[];
    /** The first treatment of each contrast. */
    treat1: readonly string[];
    /** The second treatment of each contrast. */
    treat2: readonly string[];
}
/**
 * Plot data for the network graph of a network meta-analysis from {@link netmeta}: the treatments on a circle (in
 * the fit's order, starting at the top and going clockwise, netgraph's default circle layout) and one edge per pair of
 * treatments compared directly, with the number of studies that compare them (netgraph's default line width).
 * Not an R function. R's plots draw these values without returning them.
 *
 * Layers: `nodes` (`label`, `x`, `y`); `edges` (`from`, `to`, `x1`, `y1`, `x2`, `y2`, `studies`).
 *
 * @param fit The network meta-analysis input or fit containing the treatments and direct comparisons.
 * @example
 * ```ts
 * const fit = netmeta([0.3, 0.5, 0.2, 0.4], [0.1, 0.2, 0.15, 0.2], ["A", "A", "B", "A"], ["B", "C", "C", "B"],
 *   ["s1", "s2", "s3", "s4"]);
 * netgraphData(fit).layers.edges.map((e) => e.studies); // [2, 1, 1]
 * ```
 *
 * @category Plot data
 */
export declare function netgraphData(fit: NetgraphInput): {
    /** The layers to draw. */
    layers: {
        /** One node per treatment on the unit circle. */
        nodes: {
            x: number;
            y: number;
            /** The treatment name. */
            label: string;
        }[];
        /** One edge per pair of treatments compared directly. */
        edges: {
            /** The first treatment of the edge (earlier in `trts`). */
            from: string;
            /** The second treatment of the edge (later in `trts`). */
            to: string;
            /** The x position of the first treatment. */
            x1: number;
            /** The y position of the first treatment. */
            y1: number;
            /** The x position of the second treatment. */
            x2: number;
            /** The y position of the second treatment. */
            y2: number;
            /** The number of studies that compare the two treatments. */
            studies: number;
        }[];
    };
    /** Summary values for annotations. */
    meta: {
        /** The number of treatments. */
        treatments: number;
    };
};
/**
 * Options for {@link labbePlotData}.
 *
 * @category Plot data
 */
export interface LabbePlotDataOptions {
    /** Put group 1 on the x axis and group 2 on the y axis (default false: group 2, the control, on the x axis). */
    flip?: boolean;
    /** The smallest and the largest point size (default [0.5, 3.5], as metafor's plim). */
    plim?: readonly [number, number];
}
/**
 * Plot data for a L'Abbé plot of an {@link rmaMh} or {@link rmaPeto} fit: the arm-level outcomes of the two groups
 * against each other (log odds for OR and PETO, log risks for RR, risks for RD, log rates for IRR, rates for IRD),
 * with the cells corrected as for the fit's study estimates (its first add and to), group 2 on the x axis. The point
 * sizes are the inverse standard errors of the study estimates rescaled linearly to plim. The values of
 * `metafor::labbe()` (its returned x, y, cex, ids and slab); the lines are the identity and the pooled effect
 * (y = x + estimate).
 * Not an R function. R's plots draw these values without returning them.
 *
 * Layers: `studies` (`x`, `y`, `size`, `id`, `label`); `identity` and `pooled` (two points each, across the range of
 * the points).
 *
 * @param fit The Mantel-Haenszel or Peto meta-analysis fit whose two-group outcomes are plotted.
 * @param options Which group is placed on each axis and the range of point sizes.
 * @example
 * ```ts
 * const f = rmaMh({ measure: "OR", ai: [4, 6, 3], bi: [119, 300, 228], ci: [11, 29, 11], di: [128, 274, 209] });
 * labbePlotData(f).layers.studies[0].x; // log(11 / 128)
 * ```
 *
 * @category Plot data
 */
export declare function labbePlotData(fit: RmaMhResult, options?: LabbePlotDataOptions): {
    /** The layers to draw. */
    layers: {
        /** The study points. */
        studies: {
            /** The outcome of the x-axis group (group 2 unless `flip`). */
            x: number;
            /** The outcome of the y-axis group (group 1 unless `flip`). */
            y: number;
            /** The point size, from the study's inverse standard error scaled to `plim`. */
            size: number;
            /** The number of the study (from 1, in the order of the fit). */
            id: number;
            /** The study label. */
            label: string;
        }[];
        /** The identity line (y = x), as two points. */
        identity: {
            /** The x position of the end point. */
            x: number;
            /** The y position of the end point. */
            y: number;
        }[];
        /** The line of the pooled effect (y = x + estimate), as two points. */
        pooled: {
            /** The x position of the end point. */
            x: number;
            /** The y position of the end point. */
            y: number;
        }[];
    };
    /** Summary values for annotations. */
    meta: {
        /** The effect measure of the fit. */
        measure: "PETO" | import("../meta/rmaMh.js").RmaMhMeasure;
        /** The pooled estimate of the fit. */
        estimate: number;
        /** The suggested x axis label. */
        xLabel: string;
        /** The suggested y axis label. */
        yLabel: string;
    };
};
/**
 * Plot data for a Baujat plot of an {@link rmaMh}, {@link rmaPeto} or {@link rma} fit: each study's contribution to Q,
 * (y_i - estimate)^2 / v_i, against its influence on the pooled estimate, (estimate - estimate without it)^2 /
 * var(estimate without it). For rma (Viechtbauer 2021): the squared Pearson residual (y_i - fitted_i)^2 / (v_i +
 * tau^2) against (fitted_i - fitted_i without the study)^2 / its variance in the fit without the study (tau^2
 * estimated again). The values `metafor::baujat()` returns (x, y, ids, slab).
 * Not an R function. R's plots draw these values without returning them.
 *
 * Layers: `studies` (`x`, `y`, `id`, `label`).
 *
 * @param fit The fitted meta-analysis model whose study contributions and influence are plotted.
 * @category Plot data
 */
export declare function baujatPlotData(fit: RmaMhResult | RmaResult): {
    /** The layers to draw. */
    layers: {
        /** One point per study. */
        studies: {
            /** The squared Pearson residual of the study. */
            x: number;
            /** The study's influence on the fitted value. */
            y: number;
            /** The number of the study (from 1). */
            id: number;
            /** The study label (its number). */
            label: string;
        }[];
    };
    /** Summary values for annotations. */
    meta: {
        /** The suggested x axis label. */
        xLabel: string;
        /** The suggested y axis label. */
        yLabel: string;
    };
};
