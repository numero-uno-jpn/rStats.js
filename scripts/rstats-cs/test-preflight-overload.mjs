#!/usr/bin/env node
import assert from "node:assert/strict";
import { matchesOverload } from "./lib/preflight-overload.mjs";

const types = new Map([
  ["number", { id: "number", kind: "scalar" }],
  ["formula", { id: "formula", kind: "formula" }],
  ["data-frame", { id: "data-frame", kind: "table" }],
  ["numeric-vector", { id: "numeric-vector", kind: "vector" }],
  ["t-test-options", { id: "t-test-options", kind: "record" }],
  ["numeric-vector-or-t-test-options", { id: "numeric-vector-or-t-test-options", kind: "semantic", variants: ["numeric-vector", "t-test-options"] }],
  ["glm-options", { id: "glm-options", kind: "record" }],
]);
const samples = {
  id: "samples",
  arguments: [
    { id: "x", type: "numeric-vector", required: true },
    { id: "y", type: "numeric-vector-or-t-test-options", required: false },
    { id: "options", type: "t-test-options", required: false },
  ],
};
const formula = {
  id: "formula",
  arguments: [
    { id: "formula", type: "formula", required: true },
    { id: "data", type: "data-frame", required: true },
    { id: "options", type: "t-test-options", required: false },
  ],
};
assert.equal(matchesOverload(samples, [[1, 2, 3], { alternative: "less" }], types), true);
assert.equal(matchesOverload(samples, [[1, 2, 3], [4, 5, 6]], types), true);
assert.equal(matchesOverload(samples, ["y ~ g", { y: [1, 2], g: ["a", "b"] }], types), false);
assert.equal(matchesOverload(formula, ["y ~ g", { y: [1, 2], g: ["a", "b"] }], types), true);
assert.equal(matchesOverload(formula, [[1, 2, 3], [4, 5, 6]], types), false);
assert.equal(matchesOverload(formula, ["y ~ g"], types), false);
console.log("preflight overload matching self-tests passed");
