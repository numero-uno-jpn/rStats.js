#!/usr/bin/env node
import assert from "node:assert/strict";
import { parsePreflightExpression, evaluatePreflightExpression } from "./lib/preflight-expr.mjs";

const expression = "length(values) < 2 or not allFinite(values)";
assert.equal(evaluatePreflightExpression(expression, { values: [1] }), true);
assert.equal(evaluatePreflightExpression(expression, { values: [1, 2] }), false);
assert.equal(evaluatePreflightExpression(expression, { values: [1, Infinity] }), true);
assert.equal(evaluatePreflightExpression("length(missing) < 2", {}), undefined);
assert.equal(evaluatePreflightExpression("not allFinite(options.weights)", { options: {} }, { requires: ["options.weights"] }), false);
assert.equal(evaluatePreflightExpression("options.confLevel <= 0 or options.confLevel >= 1", { options: { confLevel: 0.95 } }, { requires: ["options.confLevel"] }), false);
assert.equal(evaluatePreflightExpression("not allFinite(options.weights)", { options: { weights: undefined } }, { requires: ["options.weights"] }), undefined);
assert.throws(() => parsePreflightExpression("process.exit()"), SyntaxError);
assert.throws(() => parsePreflightExpression("value.constructor"), SyntaxError);
assert.throws(() => parsePreflightExpression("unknownPredicate(value)"), /Unsupported predicate/);
assert.equal(evaluatePreflightExpression("not sameLength(a, b)", { a: [1, 2], b: [1] }), true);
assert.equal(evaluatePreflightExpression("sameLength(a, b)", { a: [1], b: [2] }), true);
assert.equal(evaluatePreflightExpression("allLess(a, b)", { a: [1, 2], b: [2, 3] }), true);
assert.equal(evaluatePreflightExpression("countDistinct(x) == 2", { x: ["a", "b", "a"] }), true);
assert.equal(evaluatePreflightExpression("allMissing(x)", { x: [NaN, null] }), true);
assert.equal(evaluatePreflightExpression("anyDuplicated(x)", { x: [1, 2, 1] }), true);
assert.equal(evaluatePreflightExpression("anyDuplicated(x)", { x: [1, 2, 3] }), false);
assert.equal(evaluatePreflightExpression("anyDuplicated(x)", { x: [NaN, NaN] }), true);
assert.equal(evaluatePreflightExpression("anyDuplicated(x)", { x: [0, -0] }), false);
assert.equal(evaluatePreflightExpression("anyDuplicated(x)", { x: [0, 0] }), true);
assert.equal(evaluatePreflightExpression("options.x != null", { options: { x: null } }), false);
assert.equal(evaluatePreflightExpression("length(x) == 1", { x: 2 }), true);
assert.equal(evaluatePreflightExpression("n < 1", { n: undefined }, { requires: ["n"] }), undefined);
console.log("preflight expression self-tests passed");
