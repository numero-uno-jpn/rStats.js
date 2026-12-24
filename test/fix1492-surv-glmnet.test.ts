// cvGlmnet's AUC against R's cv.glmnet on the same folds (experiments/fix1492/C2/04-auc.txt): unequal folds, without
// and with case weights. glmnet's own convergence threshold limits the agreement to the predictions' order, which the
// AUC depends on only
import { describe, expect, it } from "vitest";
import { cvGlmnet } from "../src/models/glmnet.js";

const x = [[0.217, -0.664, 0.685], [-0.542, -0.624, -0.115], [0.891, -0.08, -0.356], [0.596, 0.436, -0.106], [1.636, 1.971, 0.045], [0.689, -0.597, -1.726], [-1.281, -0.553, 1.556], [-0.213, 0.696, 0.776], [1.897, -0.156, -1.099], [1.777, 1.349, -1.728], [0.567, -1.069, 0.428], [0.016, 1.064, 0.745], [0.383, -1.313, 0.865], [-0.045, 2.064, 0.305], [0.034, 0.131, -0.114], [0.169, -0.232, 0.424], [1.165, -0.397, -0.798], [-0.044, 0.889, -0.604], [-0.1, 0.526, 1.715], [-0.283, -0.171, -0.716], [1.541, 0.159, -0.133], [0.165, -0.486, -1.0], [1.308, -0.959, 1.874], [1.288, 0.181, -0.337], [0.593, 0.722, 0.973], [-0.283, -0.37, 0.988], [1.256, 0.238, -0.941], [0.91, -0.666, 0.349], [-0.928, -0.797, -0.594], [1.24, -0.052, -2.382], [0.153, 1.287, 1.078], [1.052, -0.214, 0.668], [-0.754, -0.575, -0.965], [-1.482, -1.471, -1.975], [0.861, -1.033, -0.585], [-0.405, -1.307, 0.969], [-0.227, -0.838, 0.552], [0.934, -1.131, -0.082], [-0.466, 0.369, -1.677], [-0.638, -0.202, 1.213], [1.344, -1.278, 1.0], [0.182, -0.798, 0.719], [1.293, 0.159, -0.844], [-1.688, 0.615, 0.622], [-0.821, 0.688, -0.723], [-0.862, -0.047, -0.449], [0.099, 2.33, -1.196], [-0.376, -0.578, 0.39], [0.724, 0.968, -0.516], [-1.797, -0.278, 0.91]];
const y = [0, 0, 1, 1, 0, 0, 1, 1, 1, 0, 0, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0];
const foldid = Array.from({ length: 50 }, (_, i) => (i < 22 ? 0 : i < 37 ? 1 : 2));
const w = Array.from({ length: 50 }, (_, i) => [1, 8, 2, 1, 3][i % 5]!);

describe("cvGlmnet typeMeasure auc", () => {
  for (const [name, weights, cvm, cvsd, lambdaMin, lambda1se] of [
    ["unweighted", undefined, [0.6957272727, 0.6888787879], [0.1233225258, 0.1240707628], 0.1, 0.1],
    ["weighted", w, [0.5613488021, 0.6051522297], [0.09357740929, 0.14913246215], 0.03, 0.1],
  ] as const) {
    it(`is the folds' weighted AUC, not 1 - AUC (${name})`, () => {
      const f = cvGlmnet(x, y, { family: "binomial", typeMeasure: "auc", foldid, lambda: [0.1, 0.03], ...(weights === undefined ? {} : { weights }) });
      f.cvm.forEach((v, k) => expect(v).toBeCloseTo(cvm[k]!, 8));
      f.cvsd.forEach((v, k) => expect(v).toBeCloseTo(cvsd[k]!, 8));
      f.cvup.forEach((v, k) => expect(v).toBeCloseTo(cvm[k]! + cvsd[k]!, 8));
      expect(f.lambdaMin).toBe(lambdaMin);
      expect(f.lambda1se).toBe(lambda1se);
    });
  }
});
