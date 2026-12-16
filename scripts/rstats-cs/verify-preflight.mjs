#!/usr/bin/env node
/**
 * Verify preflight expressions against stored trigger examples and matching baseline calls.
 * Trigger payloads are parsed as data; no rStats.js function is imported or executed.
 */
import { readFile, readdir, writeFile } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { evaluatePreflightExpression } from "./lib/preflight-expr.mjs";
const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const readJson = async (path) => JSON.parse(await readFile(path,"utf8"));
const base = await readJson(resolve(root,"experiments/levels146/11-cd/base-calls.json"));
const overlayRoot = resolve(root,"spec/rstats-cs/overlays/preflight");
const files = (await readdir(overlayRoot)).filter((name)=>name.endsWith(".json")).sort();
const failures = [], summary = { expressions: 0, triggerTrue: 0, baselineFalse: 0, verified: 0, unsupported: 0 };
function decode(value) {
  if (Array.isArray(value)) return value.map(decode);
  if (!value || typeof value !== "object") return value;
  if (value.$num === "NaN") return NaN;
  if (value.$num === "Infinity") return Infinity;
  if (value.$num === "-Infinity") return -Infinity;
  if (value.$undefined === true) return undefined;
  return Object.fromEntries(Object.entries(value).map(([key,item])=>[key,decode(item)]));
}
function contextFor(overload, args) {
  const values = {};
  for (const [index,arg] of (overload.arguments ?? []).entries()) if (index < args.length) values[arg.id] = args[index];
  return values;
}
for (const name of files) {
  const overlay = await readJson(resolve(overlayRoot,name));
  const conditionFile = resolve(root,"experiments/levels146/11-cd/conditions",name);
  let conditions = [];
  try { conditions = (await readJson(conditionFile)).find((entry)=>entry.file===overlay.file)?.conditions ?? []; } catch {}
  for (const item of overlay.conditions ?? []) {
    if (!item.preflight) { if (item.preflightUnsupported) summary.unsupported++; continue; }
    summary.expressions++;
    const source = conditions.find((condition)=>condition.index===item.index && condition.when===item.when);
    const trigger = source?.trigger ? decode(JSON.parse(source.trigger)) : null;
    const args = trigger?.arguments;
    const triggerOverload = item.preflight.overloads[0];
    const triggerValues = args ? contextFor({arguments:[]},args) : {};
    const namedValues = {};
    if (args) {
      const contractArgs = item.argumentNames ?? [];
      contractArgs.forEach((key,index)=>{ if(index<args.length) namedValues[key]=args[index]; });
    }
    const triggerResult = args ? evaluatePreflightExpression(item.preflight.expression,namedValues) : undefined;
    if (triggerResult === true) summary.triggerTrue++;
    const candidates = base.functions?.find((fn)=>fn.name===overlay.function)?.calls ?? [];
    const baselineResults = [];
    for (const call of candidates) {
      const callArgs = decode(call.args ?? []);
      const valueMap = {};
      (item.argumentNames ?? []).forEach((key,index)=>{ if(index<callArgs.length)valueMap[key]=callArgs[index]; });
      baselineResults.push(evaluatePreflightExpression(item.preflight.expression,valueMap));
    }
    const baselineFalse = baselineResults.length>0 && baselineResults.every((value)=>value===false);
    if (baselineFalse) summary.baselineFalse++;
    if (triggerResult===true && baselineFalse) { summary.verified++; if(process.argv.includes("--write")) item.preflight.status="verified"; }
    else failures.push({file:name,index:item.index,triggerResult,baselineResults});
  }
  if(process.argv.includes("--write")) await writeFile(resolve(overlayRoot,name),JSON.stringify(overlay,null,2)+"\n");
}
await writeFile(resolve(root,"experiments/levels146/11-cd/preflight-verification-summary.md"),
  "# Preflight verification summary\n\n"+Object.entries(summary).map(([key,value])=>"- "+key+": "+value).join("\n")+"\n");
await writeFile(resolve(root,"experiments/levels146/11-cd/preflight-verification-failures.json"),JSON.stringify(failures,null,2)+"\n");
console.log(JSON.stringify(summary,null,2));
