// 1.43.0 stage 1: the per-row fields of the results of the fitting functions that would take `naAction`, and the
// extractors that read a fit's rows (by name), from the types (TypeScript 7 compiler API, as scripts/option-keys.mjs).
//
//   fnm exec --using=v24.19.0 -- node experiments/na143-rowfields.mjs
//
// A field is per-row when its name is one of ROW (an array whose length is the number of rows used). Written for
// rStats.js.
import { readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { API, SignatureKind, SymbolFlags } from "typescript/unstable/sync";

const root = fileURLToPath(new URL("..", import.meta.url));
const FITTERS = ["lm", "glm", "aov", "glmNb", "rlm", "nls", "loess", "rq", "betareg", "tobit", "survreg", "coxph", "polr", "clm", "multinom",
  "lda", "naiveBayes", "lmer", "glmer", "clmm", "geeglm", "coxme", "survfit", "manova", "ppr", "btm", "loglm", "lmrob", "svyglm", "gls", "glmnet"];
const ROW = /^(residuals|fitted|fittedValues|fitted\.values|linearPredictors|linearPredictor|weights|priorWeights|y|response|hat|hatValues|leverage|eta|mu|offset|workingResiduals|pearsonResiduals|devianceResiduals|responseResiduals|wt|w|model|rows|usedRows|inputRowCount|naAction|naRows|omitted|status|time|lp|linear|posterior|probabilities|fittedProbabilities|cluster|id|strata)$/;
const EXTRACT = /resid|Resid|fitted|Fitted|rstandard|Rstandard|rstudent|Rstudent|hat|Hat|cook|Cook|dfbeta|Dfbeta|dffits|Dffits|covratio|Covratio|influence|Influence|Predict$|^predict$/;

const api = new API({ cwd: root });
const project = api.updateSnapshot({ openProjects: [`${root}tsconfig.json`] }).getProjects()[0];
const checker = project.checker;
const fitters = {};
const extractors = [];
const seen = new Set();
for (const entryFile of readdirSync(`${root}src/entries`).filter((f) => f.endsWith(".ts"))) {
  const sf = project.program.getSourceFile(`${root}src/entries/${entryFile}`);
  for (const exp of checker.getExportsOfModule(checker.getSymbolAtLocation(sf))) {
    if (seen.has(exp.name)) continue;
    const target = exp.flags & SymbolFlags.Alias ? checker.getAliasedSymbol(exp) : exp;
    const type = checker.getTypeOfSymbol(target);
    const sigs = type ? checker.getSignaturesOfType(type, SignatureKind.Call) : [];
    if (sigs.length === 0) continue;
    seen.add(exp.name);
    if (EXTRACT.test(exp.name)) extractors.push(exp.name);
    if (!FITTERS.includes(exp.name)) continue;
    const fields = new Set();
    const keys = new Set();
    for (const sig of sigs) {
      const rt = checker.getReturnTypeOfSignature(sig);
      for (const m of rt.isUnionType() ? rt.getTypes() : [rt]) for (const p of checker.getPropertiesOfType(m)) if (ROW.test(p.name)) fields.add(p.name);
      for (const p of sig.getParameters()) {
        const pt = checker.getTypeOfSymbol(p);
        for (const m of pt.isUnionType() ? pt.getTypes() : [pt]) for (const q of checker.getPropertiesOfType(m)) if (/^(naAction|na\.action|subset)$/.test(q.name)) keys.add(q.name);
      }
    }
    fitters[exp.name] = { rowFields: [...fields].sort(), naKeys: [...keys] };
  }
}
const missing = FITTERS.filter((f) => !fitters[f]);
writeFileSync(`${root}experiments/na143-rowfields.json`, `${JSON.stringify({ fitters, extractors: extractors.sort(), missing }, null, 1)}\n`);
console.log(`fitters ${Object.keys(fitters).length} (not exported: ${missing.join(" ")}); extractors ${extractors.length}`);
for (const [k, v] of Object.entries(fitters)) console.log(`${k}: ${v.rowFields.join(" ")}${v.naKeys.length ? `  [keys: ${v.naKeys.join(" ")}]` : ""}`);
