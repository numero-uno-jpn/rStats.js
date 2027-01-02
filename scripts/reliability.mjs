// Writes the numbers of the pages on reliability and fixes (docs/reliability.md, docs/fixes.md, docs/ja/) into their marked
// blocks, `<!-- reliability:<name> -->` ... `<!-- /reliability:<name> -->`, from the files that hold them, so that the
// page is brought up to date at each release (1.44.x, the debugging stage: experiments/debug144-log.md):
//
//   summary      the R version of the comparisons, the functions compared with R and the cases of the covering
//                arrays (briefs/check-1.35.1/coverage.json), the tests and the line coverage (briefs/debug/coverage.json)
//   random       the random comparison with R: the counts over all runs (reliability/random.json, written before this
//                by scripts/reliability-random.mjs)
//   random-faults   the faults of rStats.js found by the random comparison, by the release that repaired them, per million
//                comparisons (reliability/random.json's batches, reliability/bugs.json's foundBy "fuzz")
//   random-r     the candidates for a report on R or its packages found by it, and the verdicts (differences/reports.json)
//   coverage     the line coverage of src/ per area (briefs/debug/coverage.json; scripts/fuzz-branches.mjs --all)
//   nist         NIST's Statistical Reference Datasets: the smallest log relative error of each dataset, rStats.js's
//                (test/nist.test.ts, run here) and R's (test/fixtures/nist/r-estimates.json; scripts/nist-r.mjs)
//   differences  the entries of the differences database per classification (differences/entries/)
//   wrong-*      the entries of reliability/bugs.json where a valid call returned a wrong number, by area
//   bugs         every entry of reliability/bugs.json, newest first (docs/fixes.md)
//   earlier      the fixes of the releases before the ledger: the items under "### Fixed" of CHANGELOG.md per release
//                up to 1.44.0 (counted, not listed; the user's decision 2026-12-12)
//
//   node scripts/reliability.mjs [--check]     (--check: exit 1 when a page would change)
//
// Needs Node 22.18 or later (loads a .ts helper).
import { spawnSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { lre, NIST, readNist } from "../test/helpers/nist.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const json = (p) => JSON.parse(readFileSync(`${root}${p}`, "utf8"));
const ja = (lang) => lang === "ja";

// ---- the sources ----
const fuzz = json("briefs/check-1.35.1/coverage.json");
const cov = json("briefs/debug/coverage.json");
const rMeta = json("test/fixtures/fuzz135.json");
const bugs = json("reliability/bugs.json");
const random = json("reliability/random.json");
// the top-level items under "### Fixed" of each release up to 1.44.0 (the ledger starts with 1.44.1)
const changelog = readFileSync(`${root}CHANGELOG.md`, "utf8");
const earlier = (() => {
  const releases = [];
  for (const part of changelog.split(/^## /m).slice(1)) {
    const version = /^(\d+\.\d+\.\d+)/.exec(part)?.[1];
    if (version === undefined) continue;
    const [a, b, c] = version.split(".").map(Number);
    if (a > 1 || (a === 1 && (b > 44 || (b === 44 && c > 0)))) continue;
    const fixed = /^### Fixed\n([\s\S]*?)(?=^### |(?![\s\S]))/m.exec(part)?.[1] ?? "";
    releases.push({ version, fixes: (fixed.match(/^- /gm) ?? []).length });
  }
  return releases;
})();
// what the random comparison took in for each release, for the table random-faults (from the history of rstats-fuzz)
const WIDENED = {
  "1.49.3": ["the start: common tests, regression, mixed models, survival, time series", "開始: よく使う検定、回帰、混合モデル、生存時間、時系列"],
  "1.50.0": ["exponential smoothing (`ets`), many covariates, a share of data without anything unusual", "指数平滑 (`ets`)、多くの共変量、特別なところのないデータ"],
  "1.51.0": ["–", "–"],
  "1.52.0": ["–", "–"],
  "1.52.1": ["models with a difficult search (`clmm`, `rmaMv`, `structTS`, `factanal`, …), options left at their defaults before", "探索の難しいモデル (`clmm`・`rmaMv`・`structTS`・`factanal` など)、それまで既定値のままだったオプション"],
  "1.52.2": ["distributions to the far tails, many more tests, the documented examples with random data; 261 kinds of differences left from earlier runs judged", "分布関数の遠い裾、多くの検定、説明文書の例に乱数のデータを入れたもの。前の運転から残っていた差 261 種類の判定"],
  "1.52.3": ["what follows a fit (tests, means, predictions), tables of counts, effect sizes, numerical tools", "当てはめの後の計算 (検定、平均、予測)、件数の表、効果量、数値計算の道具"],
  "1.52.3 itself": ["–", "–"],
};
const reports = ((r) => r.reports ?? r)(json("differences/reports.json"));
const diffs = readdirSync(`${root}differences/entries`).flatMap((f) => {
  const d = json(`differences/entries/${f}`);
  return Array.isArray(d) ? d : (d.entries ?? []);
});

function nistRows() {
  const dir = mkdtempSync(join(tmpdir(), "reliability-"));
  try {
    const out = join(dir, "lre.json");
    const run = spawnSync(process.execPath, [`${root}node_modules/vitest/vitest.mjs`, "run", "test/nist.test.ts"], { cwd: root, encoding: "utf8", env: { ...process.env, NIST_LRE: out } });
    if (run.status !== 0) throw new Error(`test/nist.test.ts failed:\n${(run.stdout ?? "").slice(-2000)}`);
    const ours = JSON.parse(readFileSync(out, "utf8"));
    const r = json("test/fixtures/nist/r-estimates.json");
    return ours.map((row) => {
      const [name] = row.name.split(" ");
      const d = readNist(row.group, name);
      const est = r[row.group]?.[row.name] ?? {};
      const rl = Object.keys(d.certified).map((k) => lre(est[k] ?? undefined, d.certified[k], d.digits[k]));
      // no digit for want of a value: the fit stopped with an error, or a coefficient is not estimated (Filip)
      const rMin = Math.round(10 * Math.min(...rl)) / 10;
      const none = (stopped, digits) => (stopped ? "stopped" : row.group === "lls" && digits === 0 ? "dropped" : undefined);
      return { ...row, rMin, noValue: none(row.note !== undefined, row.min), rNoValue: none("error" in est, rMin) };
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// ---- the blocks ----
const fmt = (n) => n.toLocaleString("en-US");
const pct = (n) => `${n.toFixed(1)} %`;
const testsLine = /Tests\s+(?:(\d+) failed \| )?(\d+) passed/.exec(cov.run ?? "");
const testsPassed = testsLine ? Number(testsLine[2]) : NaN;

const blocks = {
  summary: (lang) => {
    const rows = ja(lang)
      ? [
          ["照合の相手", `R ${rMeta.r_version.replace(/^R version /, "").split(" (")[0]} (x86_64)、CRAN のパッケージは日付を決めたスナップショットから (oracle/Dockerfile*)`],
          ["R と照合した関数", `${fmt(fuzz.totals.functions)} (網羅の配列で照合していないもの ${fuzz.totals.uncoveredFunctions})`],
          ["網羅の配列のケース (R と照合)", `${fmt(fuzz.sources.reduce((s, x) => s + x.cases, 0))} (${fuzz.sources.length} の実験)`],
          ["試験", `${fmt(testsPassed)} 件`],
          ["src の行の網羅率", `${pct(cov.total.lineCoverage)} (${fmt(cov.total.linesMapped)} 行)`],
        ]
      : [
          ["Compared with", `R ${rMeta.r_version.replace(/^R version /, "").split(" (")[0]} (x86_64), CRAN packages from a dated snapshot (oracle/Dockerfile*)`],
          ["Functions compared with R", `${fmt(fuzz.totals.functions)} (${fuzz.totals.uncoveredFunctions} not on the covering arrays)`],
          ["Cases of the covering arrays (compared with R)", `${fmt(fuzz.sources.reduce((s, x) => s + x.cases, 0))} (${fuzz.sources.length} experiments)`],
          ["Tests", fmt(testsPassed)],
          ["Line coverage of src/", `${pct(cov.total.lineCoverage)} (${fmt(cov.total.linesMapped)} lines)`],
        ];
    return [ja(lang) ? "| 項目 | 値 |" : "| | |", "|---|---|", ...rows.map(([a, b]) => `| ${a} | ${b} |`)].join("\n");
  },
  random: (lang) => {
    const { total, kinds, functions } = random;
    const day = random.read.slice(0, 10);
    const none = Object.keys(functions).filter((f) => functions[f].unexplained === 0 && f !== "many").map((f) => `\`${f}\``);
    const all = Object.values(kinds).reduce((t, n) => t + n, 0);
    const rows = ja(lang)
      ? [
          ["データの数 (全部の運転の合計)", `${fmt(total.run)} (${random.runs} 回の運転、${day} まで。版は 1.49.2 から ${random.version} まで)`],
          ["両方の結果を比べられたもの", fmt(total.compared)],
          ["関数 (関数の組を含む)", fmt(Object.keys(functions).length)],
          ["説明のつかない差が 0", none.join("、")],
          ["差の種類", `${fmt(all)} (R の側 ${kinds.r}、どちらとも言えない ${kinds.tie}、rStats.js の誤り ${kinds.fault}、比べ方の問題 ${kinds.tool}、未判定 ${kinds.open})`],
        ]
      : [
          ["Data sets (all runs together)", `${fmt(total.run)} (${random.runs} runs up to ${day}, of the versions from 1.49.2 to ${random.version})`],
          ["With results of both to compare", fmt(total.compared)],
          ["Functions or sets of functions", fmt(Object.keys(functions).length)],
          ["No unexplained difference", none.join(", ")],
          ["Kinds of differences", `${fmt(all)} (on R's side ${kinds.r}, neither better ${kinds.tie}, faults of rStats.js ${kinds.fault}, of the comparison itself ${kinds.tool}, not judged yet ${kinds.open})`],
        ];
    return [ja(lang) ? "| 項目 | 値 |" : "| | |", "|---|---|", ...rows.map(([a, b]) => `| ${a} | ${b} |`)].join("\n");
  },
  "random-faults": (lang) => {
    const per = (n, compared) => (n / (compared / 1e6)).toFixed(2);
    // the functions of a fault: those with a wrong result, else the names in its text
    const namesOf = (e) => e.wrong?.functions ?? [...e.en.matchAll(/`([A-Za-z]\w*)`/g)].map((m) => m[1]);
    const rows = random.batches.map((b) => {
      const found = b.release === null ? [] : bugs.bugs.filter((e) => e.foundBy === "fuzz" && e.fixed === b.release), high = found.filter((e) => e.severity === "high").length;
      const name = b.release ?? (ja(lang) ? `(${b.tested} そのもの)` : `(${b.tested} itself)`);
      const known = new Set(random.batches.slice(0, random.batches.indexOf(b)).flatMap((e) => e.added ?? random.first));
      const dataOf = (e) => { const d = e.wrong?.data ?? e.data; if (d !== "ordinary" && d !== "special") throw new Error(`${e.id}: data ordinary or special?`); return d; };
      const ordinary = found.filter((e) => dataOf(e) === "ordinary"), values = ordinary.filter((e) => e.wrong !== undefined && e.wrong !== null).length;
      const isNew = (e) => { const of = namesOf(e); return of.some((f) => b.added.includes(f)) && !of.some((f) => known.has(f)); };
      const widened = WIDENED[b.release ?? `${b.tested} itself`];
      if (widened === undefined) throw new Error(`WIDENED: no text for ${b.release ?? b.tested}`);
      const functions = b.added === null || b.added.length === 0 ? fmt(b.functions) : `${fmt(b.functions)} (+${b.added.length})`;
      return `| ${name} | ${b.from} | ${functions} | ${widened[ja(lang) ? 1 : 0]} | ${fmt(b.compared)} | ${found.length} | ${per(found.length, b.compared)} | ${b.added === null ? "–" : found.filter(isNew).length} | ${high} | ${ordinary.length}${ordinary.length > 0 ? ` (${values})` : ""} | ${per(ordinary.length, b.compared)} |`;
    });
    return [ja(lang) ? "| 直した版 | 運転の開始 | 対象の関数 | 新しく加えたもの | R と比べた件数 | rStats.js の誤り | 100 万件あたり | うち新しい対象の関数 | うち重大 | うちふつうのデータで起きうるもの (値が違うもの) | ふつうのデータ、100 万件あたり |"
      : "| Repaired in | Runs from | Functions covered | What was added | Compared with R | Faults of rStats.js | Per million | In newly covered functions | Serious ones | Possible with ordinary data (wrong values) | Ordinary data, per million |",
    "|---|---|--:|---|--:|--:|--:|--:|--:|--:|--:|", ...rows].join("\n");
  },
  "random-r": (lang) => {
    const entries = new Map(diffs.map((e) => [e.id, e]));
    // (the version at which the difference was entered; those of 1.52.1 on come from the random comparison, the earlier ones from reviews)
    const at = random.batches.map((b) => b.release ?? b.tested), first = at.indexOf("1.52.1");
    const rows = [], sum = [0, 0, 0, 0, 0];
    random.batches.forEach((b, i) => {
      if (i < first || b.release === null) return;
      const of = reports.filter((r) => entries.get(r.entries[0])?.version === b.release).map((r) => entries.get(r.entries[0]).bug.verdict);
      const n = (v) => of.filter((e) => e === v).length;
      // (the candidates of the runs before 1.52.1 were collected with that release's)
      const compared = i === first ? random.batches.slice(0, i + 1).reduce((t, e) => t + e.compared, 0) : b.compared;
      const row = [compared, of.length, n("confirmed"), n("not-a-bug"), n("suspected")];
      row.forEach((v, k) => (sum[k] += v));
      rows.push([b.functions, i === first ? (ja(lang) ? `${b.release} まで` : `up to ${b.release}`) : b.release, row]);
    });
    rows.push(["", ja(lang) ? "**合計**" : "**all**", sum]);
    return [ja(lang) ? "| 版 | 対象の関数 | R と比べた件数 | 不具合の候補 | 100 万件あたり | 不具合と確認 | 不具合ではない | 判定待ち |"
      : "| Release | Functions covered | Compared with R | Candidates | Per million | Confirmed as bugs | Not bugs | Not judged yet |", "|---|--:|--:|--:|--:|--:|--:|--:|",
      ...rows.map(([functions, name, [c, n, ...v]]) => `| ${name} | ${functions} | ${fmt(c)} | ${n} | ${(n / (c / 1e6)).toFixed(2)} | ${v.join(" | ")} |`)].join("\n");
  },
  coverage: (lang) => {
    const head = ja(lang) ? "| 分野 | 行 | 網羅率 | 呼ばれない関数 |" : "| Area | Lines | Covered | Functions never called |";
    const rows = Object.entries(cov.areas).sort().map(([a, v]) => `| ${a} | ${fmt(v.linesMapped)} | ${pct(v.lineCoverage)} | ${v.functionsNeverCalled} / ${v.functions} |`);
    const t = cov.total;
    rows.push(`| **${ja(lang) ? "全体" : "total"}** | ${fmt(t.linesMapped)} | ${pct(t.lineCoverage)} | ${t.functionsNeverCalled} / ${t.functions} |`);
    return [head, "|---|---:|---:|---:|", ...rows].join("\n");
  },
  nist: (lang, rows) => {
    const head = ja(lang) ? "| 群 | データ | rStats.js | R |" : "| Group | Dataset | rStats.js | R |";
    const name = { univ: ja(lang) ? "1 変量" : "univariate", anova: ja(lang) ? "分散分析" : "ANOVA", lls: ja(lang) ? "線形回帰" : "linear regression", nls: ja(lang) ? "非線形回帰" : "nonlinear regression" };
    const words = ja(lang) ? { stopped: "停止", dropped: "列が落ちる" } : { stopped: "stopped", dropped: "column dropped" };
    const cell = (digits, noValue) => words[noValue] ?? digits.toFixed(1);
    return [head, "|---|---|---:|---:|", ...rows.map((r) => `| ${name[r.group]} | ${r.name} | ${cell(r.min, r.noValue)} | ${cell(r.rMin, r.rNoValue)} |`)].join("\n");
  },
  differences: (lang) => {
    const label = ja(lang)
      ? { "design-choice": "設計上の選択", "r-fails": "R が失敗する入力", "r-inaccurate": "R が不正確", "r-bug": "R の誤り", matched: "R に合わせた", unsupported: "未対応", note: "注記" }
      : { "design-choice": "design choice", "r-fails": "R fails", "r-inaccurate": "R inaccurate", "r-bug": "R bug", matched: "matched to R", unsupported: "unsupported", note: "note" };
    const c = new Map();
    for (const e of diffs) c.set(e.classification ?? "note", (c.get(e.classification ?? "note") ?? 0) + 1);
    const rows = [...c].sort((a, b) => b[1] - a[1]).map(([k, n]) => `| ${label[k] ?? k} | ${n} |`);
    return [ja(lang) ? "| 分類 | 件数 |" : "| Classification | Entries |", "|---|---:|", ...rows, `| **${ja(lang) ? "全体" : "total"}** | ${diffs.length} |`].join("\n");
  },
  earlier: (lang) => {
    const n = earlier.reduce((t, r) => t + r.fixes, 0);
    const withFixes = earlier.filter((r) => r.fixes > 0).length;
    return ja(lang)
      ? `1.44.0 までの ${earlier.length} 版のうち ${withFixes} 版の CHANGELOG.md の「Fixed」に、修正の項目が合わせて ${fmt(n)} 件あります (1 項目に複数の修正を含むことがあります)。`
      : `Up to 1.44.0, the "Fixed" sections of CHANGELOG.md list ${fmt(n)} items in ${withFixes} of ${earlier.length} releases (an item may hold several fixes).`;
  },
  bugs: (lang) => {
    const head = ja(lang) ? "| 番号 | 内容 | 重さ | 入った版 | 直した版 | 見つけ方 |" : "| Id | What | Severity | Since | Fixed in | Found by |";
    const found = ja(lang)
      ? { review: "独立レビュー", contract: "契約の試験", nist: "NIST StRD", fuzz: "R との照合", user: "利用者", test: "試験", audit: "機械の点検", jev: "Jev (判定 AI)" }
      : { review: "independent review", contract: "contract audit", nist: "NIST StRD", fuzz: "comparison with R", user: "user", test: "tests", audit: "machine check", jev: "Jev (judging model)" };
    const sev = ja(lang) ? { high: "高", medium: "中", low: "低" } : { high: "high", medium: "medium", low: "low" };
    const rows = [...bugs.bugs].reverse().map((b) => `| ${b.id} | ${b[lang]} | ${sev[b.severity]} | ${b.since ?? "?"} | ${b.fixed ?? (ja(lang) ? "未" : "open")} | ${found[b.foundBy] ?? b.foundBy} |`);
    return [head, "|---|---|---|---|---|---|", ...rows].join("\n");
  },
};

// ---- the wrong results: the entries of the ledger with `wrong` (a valid call returned a wrong number) ----
const wrong = bugs.bugs.filter((b) => b.wrong !== undefined);
const kindName = {
  formula: { en: "formula or procedure", ja: "計算式・手順" },
  argument: { en: "argument or setting lost or mixed up", ja: "引数・設定の無視や取り違え" },
  missing: { en: "missing values, weight 0", ja: "欠測・重み 0 の扱い" },
  rounding: { en: "lost digits, rounding", ja: "桁落ち・丸め" },
  optimum: { en: "stopped at a worse solution", ja: "良くない解で停止" },
  extreme: { en: "extreme or degenerate data", ja: "極端・退化したデータ" },
};
const areaName = {
  general: ["Many areas", "全般"], descriptive: ["Descriptive statistics", "記述統計・管理図"], distributions: ["Distributions", "分布"], tests: ["Tests, agreement, power", "検定・一致度・検出力"],
  regression: ["Regression", "回帰"], mixed: ["Mixed models", "混合モデル"], emmeans: ["Estimated marginal means", "推定周辺平均 (emmeans)"], survival: ["Survival", "生存時間"], meta: ["Meta-analysis", "メタ分析"],
  causal: ["Causal inference", "因果推論"], multivariate: ["Multivariate", "多変量"], timeseries: ["Time series", "時系列"], smoothing: ["Smoothing", "平滑化"], numerics: ["Numerical methods", "数値計算"], linalg: ["Linear algebra", "線形代数"],
};
const cellText = (t) => t.replaceAll("|", "\\|");
Object.assign(blocks, {
  "wrong-summary": (lang) => {
    const count = (kind, data) => wrong.filter((b) => (kind === undefined || b.wrong.kind === kind) && (data === undefined || b.wrong.data === data)).length;
    const row = (name, kind) => `| ${name} | ${count(kind, "ordinary")} | ${count(kind, "special")} | ${count(kind)} |`;
    return [
      ja(lang) ? "| 種類 | ふつうのデータ・使い方 | 特別な条件だけ | 計 |" : "| Kind | Ordinary data and usage | Special conditions only | All |",
      "|---|---:|---:|---:|",
      ...Object.entries(kindName).map(([k, n]) => row(n[lang], k)),
      row(ja(lang) ? "**計**" : "**all**"),
    ].join("\n");
  },
  "wrong-ordinary": (lang) => wrongTables(lang, "ordinary"),
  "wrong-special": (lang) => wrongTables(lang, "special"),
});
function wrongTables(lang, data) {
  const same = ja(lang) ? " (R も同じ)" : " (R too)";
  return Object.entries(areaName).flatMap(([area, names]) => {
    const rows = wrong.filter((b) => b.area === area && b.wrong.data === data).reverse();
    if (rows.length === 0) return [];
    return [
      `### ${names[ja(lang) ? 1 : 0]}\n`,
      ja(lang) ? "| 関数 | 条件 | 種類 | 起きたこと | 直した版 | 番号 |" : "| Function | When | Kind | What happened | Fixed in | Id |",
      "|---|---|---|---|---|---|",
      ...rows.map(({ id, fixed, wrong: w }) => {
        const fns = Array.isArray(w.functions) ? w.functions.map((f) => `\`${f}\``).join(ja(lang) ? "、" : ", ") : w.functions[lang];
        return `| ${fns} | ${cellText(w[lang].when)} | ${kindName[w.kind][lang]} | ${cellText(w[lang].result)}${w.sameInR ? same : ""} | ${fixed ?? (ja(lang) ? "未" : "open")} | ${id} |`;
      }),
      "",
    ];
  }).join("\n").trimEnd();
}
// the blocks of each page
const pages = {
  "reliability.md": ["summary", "random", "random-faults", "random-r", "coverage", "nist", "differences", "wrong-summary", "wrong-ordinary", "wrong-special"],
  "fixes.md": ["earlier", "bugs"],
};

const check = process.argv.includes("--check");
const nist = nistRows();
let changed = false;
for (const [lang, file, names] of Object.entries(pages).flatMap(([p, names]) => [["en", `docs/${p}`, names], ["ja", `docs/ja/${p}`, names]])) {
  const before = readFileSync(`${root}${file}`, "utf8");
  let text = before;
  for (const name of names) {
    const make = blocks[name];
    // (the block may be empty, as on a new page)
    const re = new RegExp(`(<!-- reliability:${name} -->\\n)[\\s\\S]*?(<!-- /reliability:${name} -->)`);
    if (!re.test(text)) throw new Error(`${file}: no block ${name}`);
    text = text.replace(re, (_, a, b) => `${a}${make(lang, nist)}\n${b}`);
  }
  if (text !== before) {
    changed = true;
    if (!check) writeFileSync(`${root}${file}`, text);
    console.log(`${check ? "would change" : "written"}: ${file}`);
  }
}
if (check && changed) process.exitCode = 1;
