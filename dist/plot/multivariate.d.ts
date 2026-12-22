import type { HclustFit } from "../multivariate/hclust.js";
import type { PrcompResult } from "../linalg/lu.js";
/**
 * Options for {@link dendrogramData}.
 *
 * @category Plot data
 */
export interface DendrogramDataOptions {
    /**
     * The fraction of the height range by which a leaf hangs below the merge that takes it in (R's `hang`). Default
     * `0.1`, as `plot.hclust`; a negative value puts every leaf at height 0.
     */
    hang?: number;
}
/**
 * Plot data for the dendrogram of a hierarchical clustering ({@link hclust}): the leaves at x = 1, ..., n in the
 * clustering's order, each merge at its height and centred over the two clusters it joins, as R's `plot.hclust`.
 * Not an R function. R's plots draw these values without returning them.
 *
 * Layers: `segments` (`x1`, `y1`, `x2`, `y2`: the vertical and horizontal lines of the tree, `merge`: the merge's
 * row, 1-based); `leaves` (`x`, `y`: the end of the leaf's line, `label`, `index`: the observation, 1-based);
 * `nodes` (`x`, `y`, `merge`).
 *
 *  * @param fit The hierarchical clustering result represented by the dendrogram.
 * @param options The fraction of the height range by which each leaf hangs below its merge.
@example
 * ```ts
 * const hc = hclust(dist([[1], [2], [6], [7], [15]]));
 * dendrogramData(hc).layers.leaves.map((l) => l.x); // [1, 2, 3, 4, 5]
 * ```
 *
 * @category Plot data
 */
export declare function dendrogramData(fit: HclustFit, options?: DendrogramDataOptions): {
    /** The data layers to draw. */
    layers: {
        /** The lines of the tree. */
        segments: {
            /** The x position of the line's first end. */
            x1: number;
            /** The height of the line's first end. */
            y1: number;
            /** The x position of the line's second end. */
            x2: number;
            /** The height of the line's second end. */
            y2: number;
            /** The row of the merge the line belongs to, 1-based. */
            merge: number;
        }[];
        /** The leaves, in the clustering's order. */
        leaves: {
            /** The leaf's x position (its place in the clustering's order, from 1). */
            x: number;
            /** The height of the end of the leaf's line (it hangs below its merge by `hang`; 0 with a negative `hang`). */
            y: number;
            /** The observation's label, or its index as a string. */
            label: string;
            /** The observation, 1-based. */
            index: number;
        }[];
        /** The merges, one per row of the fit's merge matrix. */
        nodes: {
            /** The merge's x position, centred over the two clusters it joins. */
            x: number;
            /** The merge's height. */
            y: number;
            /** The row of the merge, 1-based. */
            merge: number;
        }[];
    };
    /** Labels and settings of the clustering. */
    meta: {
        /** The y axis label. */
        yLabel: string;
        /** The agglomeration method of the fit. */
        method: import("../multivariate/hclust.js").HclustMethod;
    };
};
/**
 * Options for {@link biplotData}.
 *
 * @category Plot data
 */
export interface BiplotDataOptions {
    /** The two components, 1-based. Default `[1, 2]`. */
    choices?: readonly [number, number];
    /** The variables are scaled by lambda^scale, the observations by lambda^(1 - scale). Default `1` (as R). */
    scale?: number;
    /** Gabriel's principal component biplot: lambda = 1, observations times sqrt(n), variables over sqrt(n). Default `false`. */
    pcBiplot?: boolean;
}
/**
 * Plot data for a biplot of principal components ({@link prcomp}), as R's `biplot.prcomp`: the observations' scores and
 * the variables' loadings (draw these as arrows from the origin, usually on axes of their own), with lambda the
 * components' singular values sdev * sqrt(n).
 * Not an R function. R's plots draw these values without returning them.
 *
 * Layers: `observations` (`x`, `y`, `index`, 1-based); `variables` (`x`, `y`, `variable`: 1-based or the name given).
 *
 *  * @param fit The principal component analysis result whose observation scores and variable loadings are plotted.
 * @param options The selected components and scaling of the observation scores and variable loadings.
@example
 * ```ts
 * biplotData(prcomp([[1, 2], [2, 3.5], [3, 3], [4, 6]])).layers.variables.length; // 2
 * ```
 *
 * @throws RangeError for components out of range.
 * @category Plot data
 */
export declare function biplotData(fit: PrcompResult, options?: BiplotDataOptions & {
    variableNames?: readonly string[];
}): {
    /** The data layers to draw. */
    layers: {
        /** The observations' scores, one row per observation. */
        observations: {
            /** The observation's score on the first chosen component, scaled. */
            x: number;
            /** The observation's score on the second chosen component, scaled. */
            y: number;
            /** The observation, 1-based. */
            index: number;
        }[];
        /** The variables' loadings, one row per variable. */
        variables: {
            /** The variable's loading on the first chosen component, scaled. */
            x: number;
            /** The variable's loading on the second chosen component, scaled. */
            y: number;
            /** The variable's name if given by `variableNames`, else its 1-based index as a string. */
            variable: string;
        }[];
    };
    /** Labels for the axes. */
    meta: {
        /** The x axis label: the first chosen component. */
        xLabel: string;
        /** The y axis label: the second chosen component. */
        yLabel: string;
    };
};
