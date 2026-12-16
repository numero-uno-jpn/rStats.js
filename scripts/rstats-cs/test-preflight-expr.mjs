#!/usr/bin/env node
import assert from "node:assert/strict";
import { parsePreflightExpression, evaluatePreflightExpression } from "./lib/preflight-expr.mjs";

const expression = "length(values) < 2 or not allFinite(values)";
assert.equal(evaluatePreflightExpression(expression, { values: [1] }), true);
assert.equal(evaluatePreflightExpression(expression, { values: [1, 2] }), false);
assert.equal(evaluatePreflightExpression(expression, { values: [1, Infinity] }), true);
assert.equal(evaluatePreflightExpression("length(missing) < 2", {}), undefined);
assert.throws(() => parsePreflightExpression("process.exit()"), SyntaxError);
assert.throws(() => parsePreflightExpression("value.constructor"), SyntaxError);
assert.throws(() => parsePreflightExpression("unknownPredicate(value)"), /Unsupported predicate/);
console.log("preflight expression self-tests passed");
