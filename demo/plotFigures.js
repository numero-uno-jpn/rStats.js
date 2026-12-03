// The figures of the demo's Plots tab: for each, its example data (demo/plot-data.json, from oracle/demoplots.R), the
// columns of the user's own CSV, the rStats.js calls that make the plot data (/plot), the drawing with Observable Plot
// and with Plotly.js, the code a user copies, and the values compared with R. `L` is the library's namespace (every
// area); `Plot` and `Plotly` are the loaded plotting libraries. Also run by test/demoPlots.test.ts (compute and checks).

/** The value of a step function given as rows sorted by x (steps after each point) at t */
export function stepAt(rows, t, key = "y") {
  let v = NaN;
  for (const r of rows) {
    if (r.x <= t) v = r[key];
    else break;
  }
  return v;
}

const js = (v) => JSON.stringify(v);
/** An array in code: in full when short, else its first values and a comment */
function arr(v, max = 40) {
  if (v.length <= max) return js(v);
  return `[${v.slice(0, 8).map((x) => js(x)).join(", ")}, /* … ${v.length} values in all */]`;
}
const num = (s) => (s === "" || s == null ? NaN : Number(s));

const COLORS = ["#2456c8", "#d1495b", "#2a9d8f", "#e9a03b", "#7b5ea7", "#5c6b73"];

/** Plotly layout defaults shared by the figures */
function layout(extra = {}) {
  return {
    margin: { l: 60, r: 20, t: 30, b: 50 },
    paper_bgcolor: "rgba(0,0,0,0)",
    plot_bgcolor: "rgba(0,0,0,0)",
    font: { color: getComputedStyle(document.documentElement).getPropertyValue("--text").trim() || "#222" },
    legend: { orientation: "h", y: -0.2 },
    ...extra,
  };
}

/** A band as two Plotly traces (lower, then upper filled to it) */
function bandTraces(xs, lo, hi, color, name, shape) {
  return [
    { x: xs, y: lo, mode: "lines", line: { width: 0, shape }, showlegend: false, hoverinfo: "skip" },
    { x: xs, y: hi, mode: "lines", line: { width: 0, shape }, fill: "tonexty", fillcolor: color, name, hoverinfo: "skip" },
  ];
}

const groupsOf = (rows, key = "group") => [...new Set(rows.map((r) => r[key]))];

// ---- the control charts: qcc (xbar), cusum and ewma on subgroups, one row per subgroup ----

const SUBGROUPS = [[72, 84, 79], [56, 87, 33], [55, 73, 22], [44, 80, 54], [97, 26, 48], [83, 89, 91], [12, 31, 45]];
const subgroupsFromCsv = (rows) => {
  const cols = Object.keys(rows[0] ?? {}).filter((k) => k !== "label");
  return { rows: rows.map((r) => cols.map((c) => num(r[c]))) };
};
const SUBGROUP_CSV = { columns: ["one column per measurement of a subgroup, one row per subgroup"], example: "m1,m2,m3\n72,84,79\n56,87,33\n55,73,22\n44,80,54\n97,26,48\n83,89,91\n12,31,45" };
const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;

export const FIGURES = [
  // ------------------------------------------------------------------ survival and ROC
  {
    id: "km", section: "survival", fns: ["survfit", "survPlotData"],
    title: { en: "Kaplan-Meier curves with a risk table", ja: "Kaplan-Meier 曲線とリスク表" },
    datasets: { lung: { en: "survival::lung (by sex)", ja: "survival::lung (性別ごと)" }, aml: { en: "survival::aml (by maintenance)", ja: "survival::aml (維持療法の有無ごと)" } },
    csv: { columns: ["time", "status", "group"], example: "time,status,group\n5,1,A\n8,0,A\n12,1,B\n15,1,B\n20,0,B" },
    fromCsv: (rows) => ({ time: rows.map((r) => num(r.time)), status: rows.map((r) => num(r.status)), group: rows.map((r) => String(r.group ?? "all")) }),
    compute: (L, d) => L.survPlotData(L.survfit(d.time, d.status, { group: d.group }), d.riskTimes ? { riskTimes: d.riskTimes } : {}),
    observable: (Plot, pd) => Plot.plot({
      y: { domain: [0, 1], label: pd.meta.yLabel, grid: true }, x: { label: pd.meta.xLabel }, color: { legend: true },
      marks: [
        // one band per stratum (a single areaY over every stratum drew a stray band)
        ...groupsOf(pd.layers.steps).map((g) => Plot.areaY(pd.layers.steps.filter((r) => r.group === g), { x: "x", y1: "ymin", y2: "ymax", fill: () => g, fillOpacity: 0.12, curve: "step-after" })),
        Plot.line(pd.layers.steps, { x: "x", y: "y", stroke: "group", curve: "step-after", strokeWidth: 2 }),
        Plot.dot(pd.layers.censor, { x: "x", y: "y", stroke: "group", symbol: "plus", r: 3.5 }),
      ],
    }),
    plotly: (pd) => ({
      data: groupsOf(pd.layers.steps).flatMap((g, i) => {
        const s = pd.layers.steps.filter((r) => r.group === g);
        const c = pd.layers.censor.filter((r) => r.group === g);
        return [
          ...bandTraces(s.map((r) => r.x), s.map((r) => r.ymin), s.map((r) => r.ymax), COLORS[i] + "22", `${g} (95% CI)`, "hv"),
          { x: s.map((r) => r.x), y: s.map((r) => r.y), mode: "lines", line: { shape: "hv", color: COLORS[i], width: 2 }, name: g },
          { x: c.map((r) => r.x), y: c.map((r) => r.y), mode: "markers", marker: { symbol: "line-ns-open", size: 9, color: COLORS[i] }, showlegend: false, name: `${g} censored` },
        ];
      }),
      layout: layout({ yaxis: { range: [0, 1.02], title: pd.meta.yLabel }, xaxis: { title: pd.meta.xLabel } }),
    }),
    table: (pd) => ({ title: "Risk table (number at risk)", rows: pd.layers.riskTable }),
    code: (d) => ({
      setup: `const time = ${arr(d.time)};\nconst status = ${arr(d.status)};\nconst group = ${arr(d.group)};\nconst km = survPlotData(survfit(time, status, { group }));`,
      observable: `Plot.plot({ y: { domain: [0, 1] }, color: { legend: true }, marks: [\n  ...km.meta.groups.map((g) => Plot.areaY(km.layers.steps.filter((r) => r.group === g), { x: "x", y1: "ymin", y2: "ymax", fill: () => g, fillOpacity: 0.12, curve: "step-after" })),\n  Plot.line(km.layers.steps, { x: "x", y: "y", stroke: "group", curve: "step-after" }),\n  Plot.dot(km.layers.censor, { x: "x", y: "y", stroke: "group", symbol: "plus" }),\n] })`,
      plotly: `const traces = km.meta.groups.map((g) => {\n  const c = fromRows(km.layers.steps.filter((r) => r.group === g));\n  return { x: c.x, y: c.y, name: g, mode: "lines", line: { shape: "hv" } };\n});\nPlotly.newPlot("km", traces, { yaxis: { range: [0, 1] } });`,
    }),
    checks: (L, pd, d, r) => {
      const groups = groupsOf(pd.layers.steps).sort();
      const surv = groups.flatMap((g) => r.times.map((t) => stepAt(pd.layers.steps.filter((s) => s.group === g), t)));
      const risk = groups.flatMap((g) => r.times.map((t) => pd.layers.riskTable.find((x) => x.group === g && x.x === t)?.nRisk));
      return [
        { label: "S(t) at the risk-table times, by group", js: surv, r: r.surv },
        { label: "number at risk", js: risk, r: r.nRisk },
      ];
    },
  },
  {
    id: "cuminc", section: "survival", fns: ["cuminc", "cumincPlotData"],
    title: { en: "Cumulative incidence with competing risks", ja: "競合リスクの累積発生" },
    datasets: { crisk: { en: "a seeded sample (two causes, two groups)", ja: "乱数の種を固定した標本 (2 つの原因、2 群)" } },
    csv: { columns: ["time", "status (0 = censored, 1, 2, ... = cause)", "group"], example: "time,status,group\n2,1,A\n3,2,A\n5,0,A\n4,1,B\n6,1,B\n8,2,B" },
    fromCsv: (rows) => ({ time: rows.map((r) => num(r.time)), status: rows.map((r) => num(r.status)), group: rows.map((r) => String(r.group ?? "all")) }),
    compute: (L, d) => L.cumincPlotData(L.cuminc(d.time, d.status, { group: d.group })),
    observable: (Plot, pd) => Plot.plot({
      y: { domain: [0, 1], label: pd.meta.yLabel, grid: true }, x: { label: pd.meta.xLabel }, color: { legend: true },
      marks: [Plot.line(pd.layers.steps, { x: "x", y: "y", stroke: "group", curve: "step-after", strokeWidth: 2 })],
    }),
    plotly: (pd) => ({
      data: groupsOf(pd.layers.steps).map((g, i) => {
        const s = pd.layers.steps.filter((r) => r.group === g);
        return { x: s.map((r) => r.x), y: s.map((r) => r.y), mode: "lines", line: { shape: "hv", color: COLORS[i % 6] }, name: g };
      }),
      layout: layout({ yaxis: { range: [0, 1], title: pd.meta.yLabel }, xaxis: { title: pd.meta.xLabel } }),
    }),
    code: (d) => ({
      setup: `const ci = cumincPlotData(cuminc(${arr(d.time)}, ${arr(d.status)}, { group: ${arr(d.group)} }));`,
      observable: `Plot.plot({ color: { legend: true }, marks: [\n  Plot.line(ci.layers.steps, { x: "x", y: "y", stroke: "group", curve: "step-after" }),\n] })`,
      plotly: `const names = [...new Set(ci.layers.steps.map((r) => r.group))];\nPlotly.newPlot("ci", names.map((g) => ({ ...fromRows(ci.layers.steps.filter((r) => r.group === g)), name: g, line: { shape: "hv" } })));`,
    }),
    checks: (L, pd, d, r) => [{
      label: "estimates at the time points (timepoints)",
      js: r.names.flatMap((name) => r.times.map((t) => stepAt(pd.layers.steps.filter((s) => s.group === name), t))),
      r: r.est.flat(),
    }],
  },
  {
    id: "roc", section: "survival", fns: ["roc", "rocPlotData"],
    title: { en: "ROC curve with the AUC and the best Youden point", ja: "ROC 曲線 (AUC と Youden 指数の最適点)" },
    datasets: { aSAH: { en: "pROC::aSAH (s100b)", ja: "pROC::aSAH (s100b)" }, aSAHwfns: { en: "pROC::aSAH (wfns)", ja: "pROC::aSAH (wfns)" } },
    csv: { columns: ["outcome", "marker"], example: "outcome,marker\n0,0.1\n0,0.4\n1,0.35\n1,0.8\n0,0.2\n1,0.9" },
    fromCsv: (rows) => ({ outcome: rows.map((r) => String(r.outcome)), marker: rows.map((r) => num(r.marker)) }),
    compute: (L, d) => L.rocPlotData(L.roc(d.outcome, d.marker)),
    observable: (Plot, pd) => Plot.plot({
      aspectRatio: 1, x: { domain: [0, 1], label: pd.meta.xLabel }, y: { domain: [0, 1], label: pd.meta.yLabel, grid: true },
      marks: [
        Plot.line(pd.layers.diagonal, { x: "x", y: "y", strokeDasharray: "4,4", stroke: "gray" }),
        Plot.line(pd.layers.curve, { x: "x", y: "y", strokeWidth: 2, stroke: COLORS[0] }),
        Plot.dot(pd.layers.best, { x: "x", y: "y", r: 5, fill: COLORS[1] }),
        Plot.text([`AUC = ${pd.meta.auc.toFixed(4)}`], { frameAnchor: "bottom-right", dx: -10, dy: -10 }),
      ],
    }),
    plotly: (pd) => ({
      data: [
        { ...xy(pd.layers.diagonal), mode: "lines", line: { dash: "dash", color: "gray" }, name: "chance" },
        { ...xy(pd.layers.curve), mode: "lines", line: { color: COLORS[0], width: 2 }, name: `AUC = ${pd.meta.auc.toFixed(4)}` },
        { ...xy(pd.layers.best), mode: "markers", marker: { size: 10, color: COLORS[1] }, name: "best (Youden)" },
      ],
      layout: layout({ xaxis: { range: [0, 1], title: pd.meta.xLabel }, yaxis: { range: [0, 1], title: pd.meta.yLabel, scaleanchor: "x" } }),
    }),
    code: (d) => ({
      setup: `const r = rocPlotData(roc(${arr(d.outcome)}, ${arr(d.marker)}));`,
      observable: `Plot.plot({ aspectRatio: 1, marks: [\n  Plot.line(r.layers.diagonal, { x: "x", y: "y", strokeDasharray: "4,4" }),\n  Plot.line(r.layers.curve, { x: "x", y: "y" }),\n  Plot.dot(r.layers.best, { x: "x", y: "y", fill: "red" }),\n] })`,
      plotly: `Plotly.newPlot("roc", [{ ...fromRows(r.layers.curve), mode: "lines", name: "AUC " + r.meta.auc.toFixed(3) }]);`,
    }),
    checks: (L, pd, d, r) => [
      { label: "AUC", js: [pd.meta.auc], r: [r.auc] },
      { label: "largest Youden index (sensitivity + specificity − 1)", js: [pd.layers.best[0].youden], r: [r.youden] },
    ],
  },
  // ------------------------------------------------------------------ meta-analysis
  {
    id: "forest", section: "meta", fns: ["metagen", "forestPlotData"],
    title: { en: "Forest plot of a meta-analysis", ja: "メタ分析の forest plot" },
    datasets: { bcg: { en: "metafor::dat.bcg (log risk ratios)", ja: "metafor::dat.bcg (対数リスク比)" } },
    csv: { columns: ["TE", "seTE", "label"], example: "TE,seTE,label\n0.21,0.11,A\n0.52,0.21,B\n-0.08,0.16,C\n0.35,0.12,D" },
    fromCsv: (rows) => ({ TE: rows.map((r) => num(r.TE)), seTE: rows.map((r) => num(r.seTE)), labels: rows.map((r, i) => String(r.label ?? `Study ${i + 1}`)) }),
    compute: (L, d) => L.forestPlotData(L.metagen(d.TE, d.seTE), { labels: d.labels, prediction: true }),
    observable: (Plot, pd) => Plot.plot({
      height: 60 + 24 * (pd.layers.studies.length + pd.layers.pooled.length), marginLeft: 170, marginTop: 20,
      y: { axis: null, domain: [Math.min(...pd.layers.pooled.map((p) => p.y)) - 0.8, pd.layers.studies.length + 0.8] },
      x: { label: "Estimate (log scale of the measure)", grid: true },
      marks: [
        Plot.ruleX([0], { stroke: "gray" }),
        Plot.link(pd.layers.studies, { x1: "lower", x2: "upper", y1: "y", y2: "y" }),
        Plot.dot(pd.layers.studies, { x: "estimate", y: "y", r: (r) => 2 + Math.sqrt(r.weight), fill: COLORS[0], symbol: "square" }),
        Plot.line(pd.layers.diamonds, { x: "x", y: "y", z: "group", fill: COLORS[1], stroke: COLORS[1] }),
        Plot.link(pd.layers.pooled.filter((p) => p.type === "prediction"), { x1: "lower", x2: "upper", y1: "y", y2: "y", stroke: COLORS[1], strokeDasharray: "3,3" }),
        Plot.text([...pd.layers.studies, ...pd.layers.pooled], { x: (r) => Math.min(...pd.layers.studies.map((s) => s.lower)), y: "y", text: "label", textAnchor: "end", dx: -12 }),
      ],
    }),
    plotly: (pd) => {
      const all = [...pd.layers.studies, ...pd.layers.pooled];
      return {
        data: [
          { x: pd.layers.studies.map((r) => r.estimate), y: pd.layers.studies.map((r) => r.y), mode: "markers", text: pd.layers.studies.map((r) => `${r.label}: ${r.weight.toFixed(1)}%`),
            marker: { symbol: "square", size: pd.layers.studies.map((r) => 4 + 1.5 * Math.sqrt(r.weight)), color: COLORS[0] },
            error_x: { type: "data", symmetric: false, array: pd.layers.studies.map((r) => r.upper - r.estimate), arrayminus: pd.layers.studies.map((r) => r.estimate - r.lower), color: "#444" }, name: "studies" },
          ...groupsOf(pd.layers.diamonds).map((g) => {
            const dm = pd.layers.diamonds.filter((q) => q.group === g);
            return { x: dm.map((q) => q.x), y: dm.map((q) => q.y), mode: "lines", fill: "toself", line: { color: COLORS[1] }, fillcolor: COLORS[1], name: g };
          }),
        ],
        layout: layout({ yaxis: { tickvals: all.map((r) => r.y), ticktext: all.map((r) => r.label), zeroline: false }, xaxis: { zeroline: true }, margin: { l: 180, r: 20, t: 30, b: 50 }, height: 140 + 24 * all.length, showlegend: false }),
      };
    },
    table: (pd) => ({ title: "Studies (weights in %)", rows: pd.layers.studies }),
    code: (d) => ({
      setup: `const fp = forestPlotData(metagen(${arr(d.TE)}, ${arr(d.seTE)}), { labels: ${arr(d.labels)}, prediction: true });`,
      observable: `Plot.plot({ marginLeft: 170, y: { axis: null }, marks: [\n  Plot.ruleX([0]),\n  Plot.link(fp.layers.studies, { x1: "lower", x2: "upper", y1: "y", y2: "y" }),\n  Plot.dot(fp.layers.studies, { x: "estimate", y: "y", r: (d) => 2 + Math.sqrt(d.weight), symbol: "square" }),\n  Plot.line(fp.layers.diamonds, { x: "x", y: "y", z: "group", fill: "currentColor" }),\n  Plot.text([...fp.layers.studies, ...fp.layers.pooled], { x: -2, y: "y", text: "label", textAnchor: "end" }),\n] })`,
      plotly: `const s = fromRows(fp.layers.studies);\nPlotly.newPlot("forest", [{ x: s.estimate, y: s.label, mode: "markers",\n  error_x: { type: "data", symmetric: false, array: s.upper.map((u, i) => u - s.estimate[i]), arrayminus: s.lower.map((l, i) => s.estimate[i] - l) } }],\n  { yaxis: { autorange: "reversed" } });`,
    }),
    checks: (L, pd, d, r) => {
      const pooled = (t) => pd.layers.pooled.find((p) => p.type === t);
      return [
        { label: "study intervals (lower)", js: pd.layers.studies.map((s) => s.lower), r: r.lower },
        { label: "study intervals (upper)", js: pd.layers.studies.map((s) => s.upper), r: r.upper },
        { label: "random-effects weights (%)", js: pd.layers.studies.map((s) => s.weight), r: r.weight },
        { label: "common and random effects estimates", js: [pooled("common").estimate, pooled("random").estimate], r: [r.TEcommon, r.TErandom] },
        { label: "random-effects interval", js: [pooled("random").lower, pooled("random").upper], r: [r.lowerRandom, r.upperRandom] },
        { label: "tau² and I² (REML at the maximum)", js: [pd.meta.tau2, pd.meta.I2], r: [r.tau2, r.I2] },
      ];
    },
  },
  {
    id: "funnel", section: "meta", fns: ["metagen", "funnelPlotData"],
    title: { en: "Contour-enhanced funnel plot", ja: "等高線つき funnel plot" },
    datasets: { bcg: { en: "metafor::dat.bcg (log risk ratios)", ja: "metafor::dat.bcg (対数リスク比)" } },
    csv: { columns: ["TE", "seTE"], example: "TE,seTE\n0.21,0.11\n0.52,0.21\n-0.08,0.16\n0.35,0.12" },
    fromCsv: (rows) => ({ TE: rows.map((r) => num(r.TE)), seTE: rows.map((r) => num(r.seTE)) }),
    compute: (L, d) => L.funnelPlotData(L.metagen(d.TE, d.seTE), { contours: [0.9, 0.95, 0.99] }),
    observable: (Plot, pd) => Plot.plot({
      y: { reverse: true, label: pd.meta.yLabel }, x: { label: pd.meta.xLabel }, color: { legend: true, type: "ordinal", scheme: "greys" },
      marks: [
        ...[0.99, 0.95, 0.9].map((lv) => Plot.areaX(pd.layers.contours.filter((c) => c.level === lv), { y: "y", x1: "xmin", x2: "xmax", fill: () => lv, fillOpacity: 0.35 })),
        Plot.line(pd.layers.region, { x: "xmin", y: "y", strokeDasharray: "4,3" }),
        Plot.line(pd.layers.region, { x: "xmax", y: "y", strokeDasharray: "4,3" }),
        Plot.line(pd.layers.reference, { x: "x", y: "y", stroke: COLORS[1] }),
        Plot.dot(pd.layers.studies, { x: "x", y: "y", fill: COLORS[0], r: 4 }),
      ],
    }),
    plotly: (pd) => ({
      data: [
        ...[0.99, 0.95, 0.9].flatMap((lv, i) => {
          const c = pd.layers.contours.filter((q) => q.level === lv);
          return [{ x: [...c.map((q) => q.xmin), ...c.map((q) => q.xmax).reverse()], y: [...c.map((q) => q.y), ...c.map((q) => q.y).reverse()], fill: "toself", mode: "lines", line: { width: 0 }, fillcolor: ["#bbb", "#ccc", "#e2e2e2"][i], name: `p < ${(1 - lv).toFixed(2)}` }];
        }),
        { x: pd.layers.region.map((r) => r.xmin), y: pd.layers.region.map((r) => r.y), mode: "lines", line: { dash: "dash", color: "#444" }, name: "95% region" },
        { x: pd.layers.region.map((r) => r.xmax), y: pd.layers.region.map((r) => r.y), mode: "lines", line: { dash: "dash", color: "#444" }, showlegend: false },
        { ...xy(pd.layers.studies), mode: "markers", marker: { color: COLORS[0], size: 8 }, name: "studies" },
      ],
      layout: layout({ yaxis: { autorange: "reversed", title: pd.meta.yLabel }, xaxis: { title: pd.meta.xLabel } }),
    }),
    code: (d) => ({
      setup: `const fu = funnelPlotData(metagen(${arr(d.TE)}, ${arr(d.seTE)}), { contours: [0.9, 0.95, 0.99] });`,
      observable: `Plot.plot({ y: { reverse: true }, marks: [\n  Plot.areaX(fu.layers.contours.filter((c) => c.level === 0.95), { y: "y", x1: "xmin", x2: "xmax", fillOpacity: 0.3 }),\n  Plot.line(fu.layers.region, { x: "xmin", y: "y", strokeDasharray: "4,3" }),\n  Plot.line(fu.layers.region, { x: "xmax", y: "y", strokeDasharray: "4,3" }),\n  Plot.dot(fu.layers.studies, { x: "x", y: "y" }),\n] })`,
      plotly: `Plotly.newPlot("funnel", [{ ...fromRows(fu.layers.studies), mode: "markers" }], { yaxis: { autorange: "reversed" } });`,
    }),
    checks: (L, pd, d, r) => {
      const last = pd.layers.region.at(-1);
      return [
        { label: "reference line (common effect)", js: [pd.meta.reference], r: [r.reference] },
        { label: "95% region at the largest standard error", js: [last.y, last.xmin, last.xmax], r: [r.maxSe, r.xmin, r.xmax] },
      ];
    },
  },
  {
    id: "netgraph", section: "meta", fns: ["netmeta", "netgraphData"],
    title: { en: "Network graph of a network meta-analysis", ja: "ネットワーク・メタアナリシスの網目図" },
    datasets: { senn: { en: "netmeta::Senn2013 (diabetes)", ja: "netmeta::Senn2013 (糖尿病)" } },
    csv: { columns: ["TE", "seTE", "treat1", "treat2", "studlab"], example: "TE,seTE,treat1,treat2,studlab\n0.3,0.1,A,B,s1\n0.5,0.2,A,C,s2\n0.2,0.15,B,C,s3\n0.4,0.2,A,B,s4" },
    fromCsv: (rows) => ({ TE: rows.map((r) => num(r.TE)), seTE: rows.map((r) => num(r.seTE)), treat1: rows.map((r) => String(r.treat1)), treat2: rows.map((r) => String(r.treat2)), studlab: rows.map((r) => String(r.studlab)) }),
    compute: (L, d) => L.netgraphData(L.netmeta(d.TE, d.seTE, d.treat1, d.treat2, d.studlab)),
    observable: (Plot, pd) => Plot.plot({
      aspectRatio: 1, inset: 60, x: { axis: null }, y: { axis: null },
      marks: [
        Plot.link(pd.layers.edges, { x1: "x1", y1: "y1", x2: "x2", y2: "y2", strokeWidth: (e) => 1 + 2 * e.studies, stroke: COLORS[0], strokeOpacity: 0.7 }),
        Plot.dot(pd.layers.nodes, { x: "x", y: "y", r: 6, fill: COLORS[1] }),
        Plot.text(pd.layers.nodes, { x: "x", y: "y", text: "label", dy: -14, fontSize: 12 }),
      ],
    }),
    plotly: (pd) => ({
      data: [
        ...pd.layers.edges.map((e) => ({ x: [e.x1, e.x2], y: [e.y1, e.y2], mode: "lines", line: { width: 1 + 2 * e.studies, color: COLORS[0] }, opacity: 0.7, hoverinfo: "text", text: `${e.from}–${e.to}: ${e.studies}`, showlegend: false })),
        { ...xy(pd.layers.nodes), mode: "markers+text", text: pd.layers.nodes.map((n) => n.label), textposition: "top center", marker: { size: 12, color: COLORS[1] }, showlegend: false },
      ],
      layout: layout({ xaxis: { visible: false }, yaxis: { visible: false, scaleanchor: "x" } }),
    }),
    table: (pd) => ({ title: "Direct comparisons", rows: pd.layers.edges.map(({ from, to, studies }) => ({ from, to, studies })) }),
    code: (d) => ({
      setup: `const ng = netgraphData(netmeta(TE, seTE, treat1, treat2, studlab)); // ${d.TE.length} comparisons`,
      observable: `Plot.plot({ aspectRatio: 1, inset: 60, axis: null, marks: [\n  Plot.link(ng.layers.edges, { x1: "x1", y1: "y1", x2: "x2", y2: "y2", strokeWidth: (e) => 1 + 2 * e.studies }),\n  Plot.dot(ng.layers.nodes, { x: "x", y: "y", r: 6 }),\n  Plot.text(ng.layers.nodes, { x: "x", y: "y", text: "label", dy: -14 }),\n] })`,
      plotly: `Plotly.newPlot("net", ng.layers.edges.map((e) => ({ x: [e.x1, e.x2], y: [e.y1, e.y2], mode: "lines", line: { width: 1 + 2 * e.studies } })));`,
    }),
    checks: (L, pd, d, r) => {
      const key = (e) => [e.from, e.to].sort().join(":");
      const m = new Map(pd.layers.edges.map((e) => [key(e), e.studies]));
      return [{ label: "studies per direct comparison", js: r.pairs.map((p) => m.get(p) ?? NaN), r: r.studies }];
    },
  },
  // ------------------------------------------------------------------ distributions
  {
    id: "qq", section: "dist", fns: ["qqPlotData"],
    title: { en: "Normal Q-Q plot with qqline", ja: "正規 Q-Q プロットと qqline" },
    datasets: { eruptions: { en: "faithful$eruptions", ja: "faithful$eruptions" }, precip: { en: "precip", ja: "precip" } },
    csv: { columns: ["x"], example: "x\n3.1\n1.2\n5.5\n1.2\n9.0\n4.4" },
    fromCsv: (rows) => ({ x: rows.map((r) => num(r.x)) }),
    compute: (L, d) => L.qqPlotData(d.x),
    observable: (Plot, pd) => Plot.plot({
      x: { label: pd.meta.xLabel, grid: true }, y: { label: pd.meta.yLabel, grid: true },
      marks: [Plot.line(pd.layers.line, { x: "x", y: "y", stroke: COLORS[1] }), Plot.dot(pd.layers.points, { x: "x", y: "y", r: 2.5, fill: COLORS[0] })],
    }),
    plotly: (pd) => ({
      data: [{ ...xy(pd.layers.points), mode: "markers", marker: { color: COLORS[0], size: 5 }, name: "data" }, { ...xy(pd.layers.line), mode: "lines", line: { color: COLORS[1] }, name: "qqline" }],
      layout: layout({ xaxis: { title: pd.meta.xLabel }, yaxis: { title: pd.meta.yLabel } }),
    }),
    code: (d) => ({
      setup: `const qq = qqPlotData(${arr(d.x)});`,
      observable: `Plot.plot({ marks: [\n  Plot.line(qq.layers.line, { x: "x", y: "y", stroke: "red" }),\n  Plot.dot(qq.layers.points, { x: "x", y: "y" }),\n] })`,
      plotly: `Plotly.newPlot("qq", [\n  { ...fromRows(qq.layers.points), mode: "markers" },\n  { ...fromRows(qq.layers.line), mode: "lines" },\n]);`,
    }),
    checks: (L, pd, d, r) => [
      { label: "theoretical quantiles of the first 5 values", js: pd.layers.points.filter((p) => p.index < 5).sort((a, b) => a.index - b.index).map((p) => p.x), r: r.x },
      { label: "qqline: intercept and slope", js: [pd.meta.intercept, pd.meta.slope], r: [r.intercept, r.slope] },
    ],
  },
  {
    id: "density", section: "dist", fns: ["densityPlotData", "histPlotData"],
    title: { en: "Histogram with a kernel density curve", ja: "ヒストグラムとカーネル密度曲線" },
    datasets: { eruptions: { en: "faithful$eruptions", ja: "faithful$eruptions" }, precip: { en: "precip", ja: "precip" } },
    csv: { columns: ["x"], example: "x\n3.1\n1.2\n5.5\n1.2\n9.0\n4.4" },
    fromCsv: (rows) => ({ x: rows.map((r) => num(r.x)) }),
    compute: (L, d) => {
      const dens = L.densityPlotData(d.x);
      const h = L.histPlotData(d.x);
      return { layers: { curve: dens.layers.curve, rug: dens.layers.rug, bars: h.layers.bars }, meta: { ...dens.meta } };
    },
    observable: (Plot, pd) => Plot.plot({
      x: { label: pd.meta.xLabel }, y: { label: "Density", grid: true },
      marks: [
        Plot.rectY(pd.layers.bars, { x1: "x0", x2: "x1", y: "density", fill: COLORS[0], fillOpacity: 0.35, inset: 0.5 }),
        Plot.line(pd.layers.curve, { x: "x", y: "y", stroke: COLORS[1], strokeWidth: 2 }),
        Plot.ruleX(pd.layers.rug, { x: "x", y1: 0, y2: 0.04 * Math.max(...pd.layers.curve.map((r) => r.y)), strokeOpacity: 0.5 }),
      ],
    }),
    plotly: (pd) => ({
      data: [
        { x: pd.layers.bars.map((b) => b.mid), y: pd.layers.bars.map((b) => b.density), width: pd.layers.bars.map((b) => b.x1 - b.x0), type: "bar", marker: { color: COLORS[0], opacity: 0.4 }, name: "histogram" },
        { ...xy(pd.layers.curve), mode: "lines", line: { color: COLORS[1], width: 2 }, name: `density (bw ${pd.meta.bw.toPrecision(4)})` },
      ],
      layout: layout({ xaxis: { title: pd.meta.xLabel }, yaxis: { title: "Density" }, bargap: 0 }),
    }),
    code: (d) => ({
      setup: `const x = ${arr(d.x)};\nconst dens = densityPlotData(x), h = histPlotData(x);`,
      observable: `Plot.plot({ marks: [\n  Plot.rectY(h.layers.bars, { x1: "x0", x2: "x1", y: "density", fillOpacity: 0.35 }),\n  Plot.line(dens.layers.curve, { x: "x", y: "y", stroke: "red" }),\n  Plot.ruleX(dens.layers.rug, { x: "x", y1: 0, y2: 0.02 }),\n] })`,
      plotly: `const b = fromRows(h.layers.bars);\nPlotly.newPlot("dens", [\n  { x: b.mid, y: b.density, type: "bar" },\n  { ...fromRows(dens.layers.curve), mode: "lines" },\n]);`,
    }),
    checks: (L, pd, d, r, rh) => [
      { label: "bandwidth (bw.nrd0)", js: [pd.meta.bw], r: [r.bw] },
      { label: "density at 5 of the 512 points", js: r.idx.map((i) => pd.layers.curve[i].y), r: r.y, tol: 1e-10 },
      { label: "histogram counts (Sturges)", js: pd.layers.bars.map((b) => b.count), r: rh.counts },
    ],
    rKey: ["density", "hist"],
  },
  {
    id: "ecdf", section: "dist", fns: ["ecdfPlotData"],
    title: { en: "Empirical distribution function", ja: "経験分布関数" },
    datasets: { eruptions: { en: "faithful$eruptions", ja: "faithful$eruptions" }, precip: { en: "precip", ja: "precip" } },
    csv: { columns: ["x"], example: "x\n3.1\n1.2\n5.5\n1.2\n9.0\n4.4" },
    fromCsv: (rows) => ({ x: rows.map((r) => num(r.x)) }),
    compute: (L, d) => L.ecdfPlotData(d.x),
    observable: (Plot, pd) => Plot.plot({
      y: { domain: [0, 1], label: pd.meta.yLabel, grid: true }, x: { label: pd.meta.xLabel },
      marks: [Plot.line(pd.layers.steps, { x: "x", y: "y", curve: "step-after", stroke: COLORS[0], strokeWidth: 2 })],
    }),
    plotly: (pd) => ({ data: [{ ...xy(pd.layers.steps), mode: "lines", line: { shape: "hv", color: COLORS[0] }, name: "Fn(x)" }], layout: layout({ yaxis: { range: [0, 1.02] } }) }),
    code: (d) => ({
      setup: `const e = ecdfPlotData(${arr(d.x)});`,
      observable: `Plot.plot({ marks: [Plot.line(e.layers.steps, { x: "x", y: "y", curve: "step-after" })] })`,
      plotly: `Plotly.newPlot("ecdf", [{ ...fromRows(e.layers.steps), mode: "lines", line: { shape: "hv" } }]);`,
    }),
    checks: (L, pd, d, r) => [{ label: "Fn at the 10%, 50% and 90% quantiles", js: r.at.map((t) => stepAt(pd.layers.steps, t)), r: r.F }],
  },
  {
    id: "boxplot", section: "dist", fns: ["boxplotData"],
    title: { en: "Box plots by group", ja: "群ごとの箱ひげ図" },
    datasets: { sprays: { en: "InsectSprays (count by spray)", ja: "InsectSprays (殺虫剤ごとの数)" }, mpgcyl: { en: "mtcars (mpg by cylinders)", ja: "mtcars (気筒数ごとの mpg)" } },
    csv: { columns: ["value", "group"], example: "value,group\n1,a\n2,a\n3,a\n40,a\n2,b\n3,b\n5,b" },
    fromCsv: (rows) => ({ value: rows.map((r) => num(r.value)), group: rows.map((r) => String(r.group)) }),
    compute: (L, d) => {
      const groups = {};
      d.value.forEach((v, i) => (groups[d.group[i]] ??= []).push(v));
      return L.boxplotData(groups);
    },
    observable: (Plot, pd) => Plot.plot({
      x: { label: null }, y: { grid: true, label: "value" },
      marks: [
        Plot.ruleX(pd.layers.boxes, { x: "group", y1: "lower", y2: "upper" }),
        Plot.barY(pd.layers.boxes, { x: "group", y1: "q1", y2: "q3", fill: COLORS[0], fillOpacity: 0.35, stroke: COLORS[0], insetLeft: 8, insetRight: 8 }),
        Plot.tickY(pd.layers.boxes, { x: "group", y: "median", strokeWidth: 2, insetLeft: 8, insetRight: 8 }),
        Plot.dot(pd.layers.outliers, { x: "group", y: "y", r: 3, stroke: COLORS[1] }),
      ],
    }),
    plotly: (pd) => ({
      data: [{
        type: "box", name: "boxes", x: pd.layers.boxes.map((b) => b.group), q1: pd.layers.boxes.map((b) => b.q1), median: pd.layers.boxes.map((b) => b.median),
        q3: pd.layers.boxes.map((b) => b.q3), lowerfence: pd.layers.boxes.map((b) => b.lower), upperfence: pd.layers.boxes.map((b) => b.upper), marker: { color: COLORS[0] },
      }, { x: pd.layers.outliers.map((o) => o.group), y: pd.layers.outliers.map((o) => o.y), mode: "markers", marker: { color: COLORS[1] }, name: "outliers" }],
      layout: layout({ showlegend: false }),
    }),
    code: () => ({
      setup: `const bx = boxplotData({ a: [/* values */], b: [/* values */] });`,
      observable: `Plot.plot({ marks: [\n  Plot.ruleX(bx.layers.boxes, { x: "group", y1: "lower", y2: "upper" }),\n  Plot.barY(bx.layers.boxes, { x: "group", y1: "q1", y2: "q3", fillOpacity: 0.35 }),\n  Plot.tickY(bx.layers.boxes, { x: "group", y: "median" }),\n  Plot.dot(bx.layers.outliers, { x: "group", y: "y" }),\n] })`,
      plotly: `const b = fromRows(bx.layers.boxes);\nPlotly.newPlot("box", [{ type: "box", x: b.group, q1: b.q1, median: b.median, q3: b.q3, lowerfence: b.lower, upperfence: b.upper }]);`,
    }),
    checks: (L, pd, d, r) => [
      { label: "boxplot.stats per group (whiskers, hinges, median)", js: r.groups.flatMap((g) => { const b = pd.layers.boxes.find((x) => x.group === g); return [b.lower, b.q1, b.median, b.q3, b.upper]; }), r: r.stats.flat() },
      { label: "outliers", js: r.groups.flatMap((g) => pd.layers.outliers.filter((o) => o.group === g).map((o) => o.y)), r: r.out.flat() },
    ],
  },
  // ------------------------------------------------------------------ models
  {
    id: "lmdiag", section: "models", fns: ["lm", "lmDiagnosticsData"],
    title: { en: "Regression diagnostics (plot.lm's four panels)", ja: "回帰の診断図 (plot.lm の 4 枚)" },
    datasets: { mtcars: { en: "mtcars (mpg ~ wt)", ja: "mtcars (mpg ~ wt)" }, cars: { en: "cars (dist ~ speed)", ja: "cars (dist ~ speed)" } },
    csv: { columns: ["x", "y"], example: "x,y\n1,1.1\n2,1.9\n3,3.2\n4,3.9\n10,7\n6,5.5\n7,6.1" },
    fromCsv: (rows) => ({ x: rows.map((r) => num(r.x)), y: rows.map((r) => num(r.y)) }),
    compute: (L, d) => L.lmDiagnosticsData(L.lm(d.x, d.y)),
    panels: true,
    observable: (Plot, pd) => {
      const L = pd.layers;
      const panel = (title, xl, yl, pts, smooth, extra = [], opts = {}) => Plot.plot({
        width: 340, height: 260, title, grid: true, ...opts, x: { label: xl, ...opts.x }, y: { label: yl, ...opts.y },
        marks: [...extra, Plot.dot(pts, { x: "x", y: "y", r: 2.5, fill: COLORS[0] }), smooth ? Plot.line(smooth, { x: "x", y: "y", stroke: COLORS[1] }) : null,
          Plot.text(pts.filter((p) => p.extreme), { x: "x", y: "y", text: (p) => String(p.index + 1), dx: 8, fontSize: 10 })].filter(Boolean),
      });
      const wrap = document.createElement("div");
      wrap.className = "panel-grid";
      wrap.append(
        panel("Residuals vs Fitted", "Fitted values", "Residuals", L.residualsFitted, L.residualsFittedSmooth, [Plot.ruleY([0], { strokeDasharray: "3,3" })]),
        panel("Q-Q Residuals", "Theoretical quantiles", "Standardized residuals", L.qq, null, [Plot.line([{ x: -2.5, y: -2.5 }, { x: 2.5, y: 2.5 }], { x: "x", y: "y", strokeDasharray: "3,3" })]),
        panel("Scale-Location", "Fitted values", "√|standardized residuals|", L.scaleLocation, L.scaleLocationSmooth),
        panel("Residuals vs Leverage", "Leverage", "Standardized residuals", L.leverage, L.leverageSmooth, [Plot.line(L.cookContours, { x: "x", y: "y", z: (r) => `${r.level}${r.side}`, stroke: "gray", strokeDasharray: "4,3" })],
          { y: { domain: [Math.min(-3, ...L.leverage.map((p) => p.y)), Math.max(3, ...L.leverage.map((p) => p.y))] } }),
      );
      return wrap;
    },
    plotly: (pd) => {
      const L = pd.layers;
      const p = (pts, sm, ax, name) => [{ ...xy(pts), mode: "markers", marker: { color: COLORS[0], size: 5 }, xaxis: `x${ax}`, yaxis: `y${ax}`, name, showlegend: false },
        ...(sm ? [{ ...xy(sm), mode: "lines", line: { color: COLORS[1] }, xaxis: `x${ax}`, yaxis: `y${ax}`, showlegend: false }] : [])];
      return {
        data: [...p(L.residualsFitted, L.residualsFittedSmooth, "", "Residuals vs Fitted"), ...p(L.qq, null, 2, "Q-Q"), ...p(L.scaleLocation, L.scaleLocationSmooth, 3, "Scale-Location"), ...p(L.leverage, L.leverageSmooth, 4, "Leverage")],
        layout: layout({ grid: { rows: 2, columns: 2, pattern: "independent" }, height: 560, annotations: pd.meta.titles.map((t, i) => ({ text: t, xref: `x${i ? i + 1 : ""} domain`, yref: `y${i ? i + 1 : ""} domain`, x: 0.5, y: 1.12, showarrow: false })) }),
      };
    },
    code: (d) => ({
      setup: `const diag = lmDiagnosticsData(lm(${arr(d.x)}, ${arr(d.y)}));`,
      observable: `Plot.plot({ marks: [\n  Plot.ruleY([0]),\n  Plot.dot(diag.layers.residualsFitted, { x: "x", y: "y" }),\n  Plot.line(diag.layers.residualsFittedSmooth, { x: "x", y: "y", stroke: "red" }),\n] })`,
      plotly: `Plotly.newPlot("diag", [\n  { ...fromRows(diag.layers.residualsFitted), mode: "markers" },\n  { ...fromRows(diag.layers.residualsFittedSmooth), mode: "lines" },\n]);`,
    }),
    checks: (L, pd, d, r) => [
      { label: "leverages (hatvalues)", js: pd.layers.leverage.map((p) => p.x), r: r.hat },
      { label: "Cook's distances", js: pd.layers.leverage.map((p) => p.cooks), r: r.cooks },
      { label: "standardized residuals (rstandard)", js: pd.layers.qq.map((p) => p.y), r: r.rstandard },
      { label: "lowess smooth of the residuals", js: pd.layers.residualsFittedSmooth.map((p) => p.y), r: r.smooth, tol: 1e-12 },
    ],
  },
  {
    id: "band", section: "models", fns: ["lm", "predictionBandData", "coefPlotData"],
    title: { en: "Regression line with confidence and prediction bands", ja: "回帰直線と信頼帯・予測帯" },
    datasets: { mtcars: { en: "mtcars (mpg ~ wt)", ja: "mtcars (mpg ~ wt)" }, cars: { en: "cars (dist ~ speed)", ja: "cars (dist ~ speed)" } },
    csv: { columns: ["x", "y"], example: "x,y\n1,1.1\n2,1.9\n3,3.2\n4,3.9\n5,5.1\n6,5.5\n7,6.1" },
    fromCsv: (rows) => ({ x: rows.map((r) => num(r.x)), y: rows.map((r) => num(r.y)) }),
    compute: (L, d) => {
      const fit = L.lm(d.x, d.y);
      const lo = Math.min(...d.x), hi = Math.max(...d.x);
      const grid = Array.from({ length: 41 }, (_, i) => lo + ((hi - lo) * i) / 40);
      const b = L.predictionBandData(fit, grid);
      const c = L.coefPlotData(fit);
      return { layers: { band: b.layers.band, points: d.x.map((x, i) => ({ x, y: d.y[i] })), coefficients: c.layers.coefficients }, meta: { xLabel: d.xName ?? "x", yLabel: d.yName ?? "y" } };
    },
    observable: (Plot, pd) => Plot.plot({
      x: { label: pd.meta.xLabel }, y: { label: pd.meta.yLabel, grid: true },
      marks: [
        Plot.areaY(pd.layers.band, { x: "x", y1: "predLower", y2: "predUpper", fill: COLORS[0], fillOpacity: 0.12 }),
        Plot.areaY(pd.layers.band, { x: "x", y1: "confLower", y2: "confUpper", fill: COLORS[0], fillOpacity: 0.3 }),
        Plot.line(pd.layers.band, { x: "x", y: "fit", stroke: COLORS[0], strokeWidth: 2 }),
        Plot.dot(pd.layers.points, { x: "x", y: "y", r: 3, fill: COLORS[1] }),
      ],
    }),
    plotly: (pd) => {
      const b = pd.layers.band, xs = b.map((r) => r.x);
      return {
        data: [
          ...bandTraces(xs, b.map((r) => r.predLower), b.map((r) => r.predUpper), COLORS[0] + "22", "95% prediction band"),
          ...bandTraces(xs, b.map((r) => r.confLower), b.map((r) => r.confUpper), COLORS[0] + "55", "95% confidence band"),
          { x: xs, y: b.map((r) => r.fit), mode: "lines", line: { color: COLORS[0], width: 2 }, name: "fit" },
          { ...xy(pd.layers.points), mode: "markers", marker: { color: COLORS[1] }, name: "data" },
        ],
        layout: layout({ xaxis: { title: pd.meta.xLabel }, yaxis: { title: pd.meta.yLabel } }),
      };
    },
    table: (pd) => ({ title: "Coefficients with 95% confidence intervals", rows: pd.layers.coefficients }),
    code: (d) => ({
      setup: `const fit = lm(${arr(d.x)}, ${arr(d.y)});\nconst band = predictionBandData(fit, xs); // xs: a grid over x`,
      observable: `Plot.plot({ marks: [\n  Plot.areaY(band.layers.band, { x: "x", y1: "predLower", y2: "predUpper", fillOpacity: 0.12 }),\n  Plot.areaY(band.layers.band, { x: "x", y1: "confLower", y2: "confUpper", fillOpacity: 0.3 }),\n  Plot.line(band.layers.band, { x: "x", y: "fit" }),\n] })`,
      plotly: `const b = fromRows(band.layers.band);\nPlotly.newPlot("band", [\n  { x: b.x, y: b.confLower, mode: "lines", line: { width: 0 } },\n  { x: b.x, y: b.confUpper, mode: "lines", fill: "tonexty", line: { width: 0 } },\n  { x: b.x, y: b.fit, mode: "lines" },\n]);`,
    }),
    checks: (L, pd, d, r, rc) => {
      const fit = L.lm(d.x, d.y);
      const b = L.predictionBandData(fit, r.x).layers.band;
      return [
        { label: "fit and 95% confidence band at 5 points (predict)", js: b.flatMap((q) => [q.fit, q.confLower, q.confUpper]), r: r.x.flatMap((_, i) => [r.fit[i], r.confLower[i], r.confUpper[i]]) },
        { label: "95% prediction band at 5 points", js: b.flatMap((q) => [q.predLower, q.predUpper]), r: r.x.flatMap((_, i) => [r.predLower[i], r.predUpper[i]]) },
        { label: "coefficients and confint", js: pd.layers.coefficients.flatMap((c) => [c.estimate, c.lower, c.upper]), r: rc.estimate.flatMap((e, i) => [e, rc.lower[i], rc.upper[i]]) },
      ];
    },
    rKey: ["band", "coef"],
  },
  // ------------------------------------------------------------------ time series and multivariate
  {
    id: "acf", section: "ts", fns: ["acf", "acfPlotData"],
    title: { en: "Autocorrelation with its white-noise band", ja: "自己相関と白色雑音の帯" },
    datasets: { nile: { en: "Nile (yearly flow)", ja: "Nile (年ごとの流量)" }, usacc: { en: "USAccDeaths (monthly)", ja: "USAccDeaths (月ごと)" } },
    csv: { columns: ["y"], example: "y\n1\n3\n2\n5\n4\n6\n5\n8\n7\n9\n8\n10" },
    fromCsv: (rows) => ({ y: rows.map((r) => num(r.y)) }),
    compute: (L, d) => L.acfPlotData(L.acf(d.y)),
    observable: (Plot, pd) => Plot.plot({
      y: { label: pd.meta.yLabel, grid: true }, x: { label: pd.meta.xLabel },
      marks: [
        Plot.ruleY([0]),
        Plot.ruleY([pd.meta.clim, -pd.meta.clim], { stroke: COLORS[1], strokeDasharray: "4,3" }),
        Plot.ruleX(pd.layers.bars, { x: "lag", y1: 0, y2: "acf", strokeWidth: 2, stroke: COLORS[0] }),
      ],
    }),
    plotly: (pd) => ({
      data: [
        { x: pd.layers.bars.map((b) => b.lag), y: pd.layers.bars.map((b) => b.acf), type: "bar", width: 0.15, marker: { color: COLORS[0] }, name: "ACF" },
        { x: pd.layers.band.map((b) => b.lag), y: pd.layers.band.map((b) => b.upper), mode: "lines", line: { dash: "dash", color: COLORS[1] }, name: "95% band" },
        { x: pd.layers.band.map((b) => b.lag), y: pd.layers.band.map((b) => b.lower), mode: "lines", line: { dash: "dash", color: COLORS[1] }, showlegend: false },
      ],
      layout: layout({ xaxis: { title: "Lag" }, yaxis: { title: pd.meta.yLabel } }),
    }),
    code: (d) => ({
      setup: `const a = acfPlotData(acf(${arr(d.y)}));`,
      observable: `Plot.plot({ marks: [\n  Plot.ruleY([a.meta.clim, -a.meta.clim], { strokeDasharray: "4,3" }),\n  Plot.ruleX(a.layers.bars, { x: "lag", y1: 0, y2: "acf" }),\n] })`,
      plotly: `const b = fromRows(a.layers.bars);\nPlotly.newPlot("acf", [{ x: b.lag, y: b.acf, type: "bar" }]);`,
    }),
    checks: (L, pd, d, r) => [
      { label: "autocorrelations", js: pd.layers.bars.map((b) => b.acf), r: r.acf },
      { label: "band ±qnorm(0.975)/√n", js: [pd.meta.clim], r: [r.clim] },
    ],
  },
  {
    id: "forecast", section: "ts", fns: ["rwf", "snaive", "forecastPlotData"],
    title: { en: "Forecast fan with 80% and 95% intervals", ja: "予測の扇形 (80% と 95% の区間)" },
    datasets: { nile: { en: "Nile with a random walk with drift (rwf)", ja: "Nile、ドリフトつきランダムウォーク (rwf)" }, usacc: { en: "USAccDeaths with the seasonal naive method (snaive)", ja: "USAccDeaths、季節ナイーブ法 (snaive)" } },
    csv: { columns: ["y"], example: "y\n1\n3\n2\n5\n4\n6\n5\n8\n7\n9\n8\n10" },
    fromCsv: (rows) => ({ y: rows.map((r) => num(r.y)), start: 1, frequency: 1 }),
    compute: (L, d) => {
      const fc = d.frequency > 1 ? L.snaive(d.y, { frequency: d.frequency, h: 2 * d.frequency }) : L.rwf(d.y, { h: 10, drift: true });
      return L.forecastPlotData(d.y, fc, { start: d.start ?? 1, frequency: d.frequency ?? 1 });
    },
    observable: (Plot, pd) => Plot.plot({
      y: { grid: true }, x: { label: "time" },
      marks: [
        ...pd.meta.levels.slice().sort((a, b) => b - a).map((lv, i) => Plot.areaY(pd.layers.intervals.filter((r) => r.level === lv), { x: "x", y1: "lower", y2: "upper", fill: COLORS[0], fillOpacity: 0.15 + 0.2 * i })),
        Plot.line(pd.layers.history, { x: "x", y: "y" }),
        Plot.line(pd.layers.mean, { x: "x", y: "y", stroke: COLORS[0], strokeWidth: 2 }),
      ],
    }),
    plotly: (pd) => ({
      data: [
        { ...xy(pd.layers.history), mode: "lines", line: { color: "#555" }, name: "series" },
        ...pd.meta.levels.slice().sort((a, b) => b - a).flatMap((lv, i) => {
          const iv = pd.layers.intervals.filter((r) => r.level === lv);
          return bandTraces(iv.map((r) => r.x), iv.map((r) => r.lower), iv.map((r) => r.upper), i ? COLORS[0] + "66" : COLORS[0] + "33", `${lv}%`);
        }),
        { ...xy(pd.layers.mean), mode: "lines", line: { color: COLORS[0], width: 2 }, name: "forecast" },
      ],
      layout: layout({ title: { text: pd.meta.title, font: { size: 13 } } }),
    }),
    code: (d) => ({
      setup: d.frequency > 1
        ? `const y = ${arr(d.y)};\nconst fan = forecastPlotData(y, snaive(y, { frequency: ${d.frequency}, h: ${2 * d.frequency} }), { start: ${d.start}, frequency: ${d.frequency} });`
        : `const y = ${arr(d.y)};\nconst fan = forecastPlotData(y, rwf(y, { h: 10, drift: true }), { start: ${d.start ?? 1} });`,
      observable: `Plot.plot({ marks: [\n  Plot.areaY(fan.layers.intervals.filter((r) => r.level === 95), { x: "x", y1: "lower", y2: "upper", fillOpacity: 0.2 }),\n  Plot.areaY(fan.layers.intervals.filter((r) => r.level === 80), { x: "x", y1: "lower", y2: "upper", fillOpacity: 0.35 }),\n  Plot.line(fan.layers.history, { x: "x", y: "y" }),\n  Plot.line(fan.layers.mean, { x: "x", y: "y", stroke: "steelblue" }),\n] })`,
      plotly: `Plotly.newPlot("fan", [\n  { ...fromRows(fan.layers.history), mode: "lines" },\n  { ...fromRows(fan.layers.mean), mode: "lines" },\n]);`,
    }),
    checks: (L, pd, d, r) => [
      { label: `point forecasts (${r.method})`, js: pd.layers.mean.map((m) => m.y), r: r.mean },
      { label: "95% interval", js: pd.layers.intervals.filter((i) => i.level === 95).flatMap((i) => [i.lower, i.upper]), r: r.mean.flatMap((_, i) => [r.lower95[i], r.upper95[i]]) },
    ],
  },
  {
    id: "dendrogram", section: "ts", fns: ["dist", "hclust", "dendrogramData"],
    title: { en: "Dendrogram of a hierarchical clustering", ja: "階層クラスタリングの樹形図" },
    datasets: { usarrests: { en: "USArrests (scaled, average linkage)", ja: "USArrests (標準化、群平均法)" } },
    csv: { columns: ["label", "x1", "x2", "…"], example: "label,a,b\np,1,2\nq,2,3.5\nr,6,3\ns,7,6\nt,15,5.5" },
    fromCsv: (rows) => {
      const cols = Object.keys(rows[0] ?? {}).filter((k) => k !== "label");
      return { rows: rows.map((r) => cols.map((c) => num(r[c]))), labels: rows.map((r, i) => String(r.label ?? i + 1)), columns: cols };
    },
    compute: (L, d) => {
      const z = L.scale(d.rows).scaled;
      const hc = L.hclust(L.dist(z), { method: "average" });
      return L.dendrogramData({ ...hc, labels: d.labels });
    },
    observable: (Plot, pd) => Plot.plot({
      height: 420, marginBottom: 110, x: { axis: null }, y: { label: pd.meta.yLabel, grid: true },
      marks: [
        Plot.link(pd.layers.segments, { x1: "x1", y1: "y1", x2: "x2", y2: "y2", stroke: COLORS[0] }),
        Plot.text(pd.layers.leaves, { x: "x", y: "y", text: "label", rotate: -90, textAnchor: "end", dy: 0, dx: -4, fontSize: 9 }),
      ],
    }),
    plotly: (pd) => ({
      data: pd.layers.segments.map((s) => ({ x: [s.x1, s.x2], y: [s.y1, s.y2], mode: "lines", line: { color: COLORS[0] }, hoverinfo: "skip", showlegend: false })),
      layout: layout({ height: 440, xaxis: { tickvals: pd.layers.leaves.map((l) => l.x), ticktext: pd.layers.leaves.map((l) => l.label), tickangle: -90 }, yaxis: { title: "Height" }, margin: { l: 60, r: 20, t: 30, b: 120 } }),
    }),
    code: () => ({
      setup: `const tree = dendrogramData(hclust(dist(scale(rows).scaled), { method: "average" }));`,
      observable: `Plot.plot({ x: { axis: null }, marks: [\n  Plot.link(tree.layers.segments, { x1: "x1", y1: "y1", x2: "x2", y2: "y2" }),\n  Plot.text(tree.layers.leaves, { x: "x", y: "y", text: "label", rotate: -90, textAnchor: "end" }),\n] })`,
      plotly: `Plotly.newPlot("tree", tree.layers.segments.map((s) => ({ x: [s.x1, s.x2], y: [s.y1, s.y2], mode: "lines" })));`,
    }),
    checks: (L, pd, d, r) => [
      { label: "merge heights", js: pd.layers.nodes.map((n) => n.y), r: r.height },
      { label: "leaf order (1-based)", js: pd.layers.leaves.map((l) => l.index), r: r.order },
    ],
  },
  {
    id: "biplot", section: "ts", fns: ["prcomp", "biplotData"],
    title: { en: "Biplot of principal components", ja: "主成分のバイプロット" },
    datasets: { usarrests: { en: "USArrests (scaled)", ja: "USArrests (標準化)" } },
    csv: { columns: ["label", "x1", "x2", "…"], example: "label,a,b,c\np,1,2,0.5\nq,2,3.5,1.1\nr,6,3,0.2\ns,7,6,1.9\nt,15,5.5,0.7" },
    fromCsv: (rows) => {
      const cols = Object.keys(rows[0] ?? {}).filter((k) => k !== "label");
      return { rows: rows.map((r) => cols.map((c) => num(r[c]))), labels: rows.map((r, i) => String(r.label ?? i + 1)), columns: cols };
    },
    compute: (L, d) => {
      const p = L.prcomp(d.rows, { scale: true });
      const b = L.biplotData(p, { variableNames: d.columns });
      const obs = b.layers.observations.map((o) => ({ ...o, label: d.labels[o.index - 1] }));
      // the arrows share the observations' axes, scaled to fit (R's biplot draws them on axes of their own)
      const k = (0.8 * Math.max(...obs.map((o) => Math.hypot(o.x, o.y)))) / Math.max(...b.layers.variables.map((v) => Math.hypot(v.x, v.y)));
      return { layers: { observations: obs, variables: b.layers.variables.map((v) => ({ ...v, xs: v.x * k, ys: v.y * k })) }, meta: { ...b.meta, sdev: p.sdev, rotation: p.rotation } };
    },
    observable: (Plot, pd) => Plot.plot({
      aspectRatio: 1, x: { label: pd.meta.xLabel, grid: true }, y: { label: pd.meta.yLabel, grid: true },
      marks: [
        Plot.text(pd.layers.observations, { x: "x", y: "y", text: "label", fontSize: 8, fill: "gray" }),
        Plot.arrow(pd.layers.variables, { x1: 0, y1: 0, x2: "xs", y2: "ys", stroke: COLORS[1], strokeWidth: 1.5 }),
        Plot.text(pd.layers.variables, { x: "xs", y: "ys", text: "variable", fill: COLORS[1], dy: -8, fontWeight: "bold" }),
      ],
    }),
    plotly: (pd) => ({
      data: [
        { ...xy(pd.layers.observations), mode: "text", text: pd.layers.observations.map((o) => o.label), textfont: { size: 9, color: "gray" }, name: "observations" },
        ...pd.layers.variables.map((v) => ({ x: [0, v.xs], y: [0, v.ys], mode: "lines+text", text: ["", v.variable], textposition: "top center", line: { color: COLORS[1] }, showlegend: false })),
      ],
      layout: layout({ xaxis: { title: pd.meta.xLabel }, yaxis: { title: pd.meta.yLabel, scaleanchor: "x" } }),
    }),
    code: () => ({
      setup: `const bp = biplotData(prcomp(rows, { scale: true }), { variableNames });`,
      observable: `Plot.plot({ aspectRatio: 1, marks: [\n  Plot.dot(bp.layers.observations, { x: "x", y: "y" }),\n  Plot.arrow(bp.layers.variables, { x1: 0, y1: 0, x2: "x", y2: "y" }), // on axes of their own in R\n] })`,
      plotly: `Plotly.newPlot("bp", [{ ...fromRows(bp.layers.observations), mode: "markers" }]);`,
    }),
    checks: (L, pd, d, r) => [
      { label: "component standard deviations (prcomp)", js: pd.meta.sdev, r: r.sdev },
      { label: "|loadings| of PC1 and PC2", js: pd.meta.rotation.flatMap((row) => [Math.abs(row[0]), Math.abs(row[1])]), r: r.absRotation.flat() },
    ],
  },
  // ------------------------------------------------------------------ the figures of 1.23.0 to 1.28.0 (inline data; the checks are against the library's own functions, see selfChecks)
  {
    id: "survtable", section: "survival", fns: ["survfit", "survTableData"],
    title: { en: "Risk table under a survival curve", ja: "生存曲線の下のリスク表" },
    datasets: { toy: { en: "a small sample (two groups)", ja: "小さな標本 (2 群)" } },
    inline: { toy: { time: [5, 8, 2, 9, 4, 7, 3, 6, 10, 1, 12, 11, 15, 14, 13, 16], status: [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1], group: ["A", "A", "A", "A", "A", "A", "A", "A", "B", "B", "B", "B", "B", "B", "B", "B"], times: [0, 4, 8, 12, 16] } },
    csv: { columns: ["time", "status", "group"], example: "time,status,group\n5,1,A\n8,0,A\n12,1,B\n15,1,B\n20,0,B\n3,1,A\n9,1,B" },
    fromCsv: (rows) => ({ time: rows.map((r) => num(r.time)), status: rows.map((r) => num(r.status)), group: rows.map((r) => String(r.group ?? "all")), times: null }),
    compute: (L, d) => L.survTableData(L.survfit(d.time, d.status, { group: d.group }), d.times ? { times: d.times } : {}),
    observable: (Plot, pd) => Plot.plot({
      x: { label: pd.meta.xLabel }, y: { label: null, domain: pd.meta.groups }, marginLeft: 80, height: 40 + 40 * pd.meta.groups.length,
      marks: [Plot.text(pd.layers.rows, { x: "x", y: "group", text: "nRisk", fontSize: 13 }), Plot.ruleX(pd.layers.rows, { x: "x", strokeOpacity: 0.1 })],
    }),
    plotly: (pd) => ({
      data: pd.meta.groups.map((g) => {
        const s = pd.layers.rows.filter((r) => r.group === g);
        return { x: s.map((r) => r.x), y: s.map(() => g), mode: "text", text: s.map((r) => String(r.nRisk)), textfont: { size: 14 }, name: g, showlegend: false };
      }),
      layout: layout({ height: 120 + 40 * pd.meta.groups.length, xaxis: { title: pd.meta.xLabel }, yaxis: { type: "category" }, margin: { l: 90, r: 20, t: 20, b: 50 } }),
    }),
    table: (pd) => ({ title: "Events and censorings by time", rows: pd.layers.rows.map((r) => ({ group: r.group, time: r.x, nRisk: r.nRisk, nEvent: r.nEvent, nCensor: r.nCensor, cumEvent: r.cumEvent, surv: r.surv })) }),
    code: (d) => ({
      setup: `const tab = survTableData(survfit(${arr(d.time)}, ${arr(d.status)}, { group: ${arr(d.group)} })${d.times ? `, { times: ${js(d.times)} }` : ""});`,
      observable: `Plot.plot({ y: { domain: tab.meta.groups }, marks: [\n  Plot.text(tab.layers.rows, { x: "x", y: "group", text: "nRisk" }),\n] })`,
      plotly: `Plotly.newPlot("tab", tab.meta.groups.map((g) => {\n  const c = fromRows(tab.layers.rows.filter((r) => r.group === g));\n  return { x: c.x, y: c.x.map(() => g), mode: "text", text: c.nRisk.map(String) };\n}));`,
    }),
    selfChecks: (L, pd, d) => {
      const rows = pd.layers.rows;
      const names = pd.meta.groups;
      const first = names.map((g) => rows.find((r) => r.group === g).nRisk);
      const sizes = names.map((g) => d.group.filter((x) => `group=${x}` === g || x === g).length);
      const events = names.map((g) => Math.max(...rows.filter((r) => r.group === g).map((r) => r.cumEvent)));
      const total = names.map((g) => d.status.filter((s, i) => (`group=${d.group[i]}` === g || d.group[i] === g) && s === 1 && d.time[i] <= Math.max(...rows.map((r) => r.x))).length);
      return [
        { label: "number at risk at the first time = the group's size", js: first, r: sizes },
        { label: "cumulative events at the last time = the group's events", js: events, r: total },
      ];
    },
  },
  {
    id: "coxforest", section: "survival", fns: ["coxph", "coxphForestData"],
    title: { en: "Forest plot of Cox hazard ratios", ja: "Cox のハザード比のフォレスト図" },
    datasets: { toy: { en: "a small sample (two covariates)", ja: "小さな標本 (共変量 2 つ)" } },
    inline: { toy: { time: [5, 3, 8, 1, 9, 4, 7, 2, 6, 11, 10, 12, 14, 13, 16, 15], status: [1, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1], x: [61, 70, 55, 74, 58, 66, 60, 72, 59, 52, 64, 50, 68, 57, 63, 71], z: [1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 0, 1, 1, 0] } },
    csv: { columns: ["time", "status", "x", "z"], example: "time,status,x,z\n5,1,61,1\n3,1,70,0\n8,0,55,1\n1,1,74,0\n9,0,58,0\n4,1,66,1\n7,1,60,1\n2,1,72,0\n6,0,59,1\n11,1,52,0" },
    fromCsv: (rows) => ({ time: rows.map((r) => num(r.time)), status: rows.map((r) => num(r.status)), x: rows.map((r) => num(r.x)), z: rows.map((r) => num(r.z)) }),
    compute: (L, d) => L.coxphForestData(L.coxph("Surv(time, status) ~ x + z", d)),
    observable: (Plot, pd) => Plot.plot({
      marginLeft: 70, x: { type: "log", label: pd.meta.xLabel, grid: true }, y: { label: null },
      marks: [Plot.ruleX([1], { stroke: "gray", strokeDasharray: "4,4" }), Plot.link(pd.layers.rows.filter((r) => !r.reference), { x1: "lower", x2: "upper", y: "term", stroke: COLORS[0] }), Plot.dot(pd.layers.rows.filter((r) => !r.reference), { x: "estimate", y: "term", fill: COLORS[0], r: 5 })],
    }),
    plotly: (pd) => {
      const rows = pd.layers.rows.filter((r) => !r.reference);
      return {
        data: [{ x: rows.map((r) => r.estimate), y: rows.map((r) => r.term), mode: "markers", marker: { color: COLORS[0], size: 9 }, error_x: { type: "data", symmetric: false, array: rows.map((r) => r.upper - r.estimate), arrayminus: rows.map((r) => r.estimate - r.lower) }, showlegend: false }],
        layout: layout({ xaxis: { type: "log", title: pd.meta.xLabel }, yaxis: { type: "category" }, shapes: [{ type: "line", x0: 1, x1: 1, y0: 0, y1: 1, yref: "paper", line: { dash: "dot", color: "gray" } }], margin: { l: 80, r: 20, t: 20, b: 50 } }),
      };
    },
    table: (pd) => ({ title: "Hazard ratios", rows: pd.layers.rows.map((r) => ({ term: r.term, estimate: r.estimate, lower: r.lower, upper: r.upper, pValue: r.pValue })) }),
    code: (d) => ({
      setup: `const fit = coxph("Surv(time, status) ~ x + z", { time: ${arr(d.time)}, status: ${arr(d.status)}, x: ${arr(d.x)}, z: ${arr(d.z)} });\nconst fp = coxphForestData(fit);`,
      observable: `Plot.plot({ x: { type: "log" }, marks: [\n  Plot.ruleX([1]),\n  Plot.link(fp.layers.rows, { x1: "lower", x2: "upper", y: "term" }),\n  Plot.dot(fp.layers.rows, { x: "estimate", y: "term" }),\n] })`,
      plotly: `Plotly.newPlot("fp", [{ x: fp.layers.rows.map((r) => r.estimate), y: fp.layers.rows.map((r) => r.term), mode: "markers" }], { xaxis: { type: "log" } });`,
    }),
    selfChecks: (L, pd, d) => {
      const fit = L.coxph("Surv(time, status) ~ x + z", d);
      const rows = pd.layers.rows.filter((r) => !r.reference);
      return [
        { label: "hazard ratios = exp(coefficients)", js: rows.map((r) => r.estimate), r: Array.from(fit.coefficients, Math.exp) },
        { label: "limits = exp(coef ± qnorm(0.975) se)", js: rows.flatMap((r) => [r.lower, r.upper]), r: Array.from(fit.coefficients, (b, i) => [Math.exp(b - 1.959963984540054 * fit.stdError[i]), Math.exp(b + 1.959963984540054 * fit.stdError[i])]).flat(), tol: 1e-7 },
      ];
    },
  },
  {
    id: "labbe", section: "meta", fns: ["rmaMh", "labbePlotData"],
    title: { en: "L'Abbé plot (arm-level log odds)", ja: "L'Abbé プロット (群ごとの対数オッズ)" },
    datasets: { bcg: { en: "six trials (BCG-like counts)", ja: "6 つの試験 (BCG に似た計数)" } },
    inline: { bcg: { ai: [4, 6, 3, 62, 33, 180], bi: [119, 300, 228, 13536, 5036, 1361], ci: [11, 29, 11, 248, 47, 372], di: [128, 274, 209, 12619, 5761, 1079] } },
    csv: { columns: ["ai", "bi", "ci", "di"], example: "ai,bi,ci,di\n4,119,11,128\n6,300,29,274\n3,228,11,209\n62,13536,248,12619" },
    fromCsv: (rows) => ({ ai: rows.map((r) => num(r.ai)), bi: rows.map((r) => num(r.bi)), ci: rows.map((r) => num(r.ci)), di: rows.map((r) => num(r.di)) }),
    compute: (L, d) => L.labbePlotData(L.rmaMh({ measure: "OR", ...d })),
    observable: (Plot, pd) => Plot.plot({
      aspectRatio: 1, x: { label: pd.meta.xLabel, grid: true }, y: { label: pd.meta.yLabel, grid: true },
      marks: [Plot.line(pd.layers.identity, { x: "x", y: "y", stroke: "gray", strokeDasharray: "4,4" }), Plot.line(pd.layers.pooled, { x: "x", y: "y", stroke: COLORS[1] }), Plot.dot(pd.layers.studies, { x: "x", y: "y", r: "size", fill: COLORS[0], fillOpacity: 0.6, channels: { study: "label" }, tip: true })],
    }),
    plotly: (pd) => ({
      data: [
        { ...xy(pd.layers.identity), mode: "lines", line: { dash: "dot", color: "gray" }, name: "no effect" },
        { ...xy(pd.layers.pooled), mode: "lines", line: { color: COLORS[1] }, name: "pooled" },
        { ...xy(pd.layers.studies), mode: "markers", text: pd.layers.studies.map((s) => s.label), marker: { color: COLORS[0], opacity: 0.6, size: pd.layers.studies.map((s) => 8 + 22 * s.size) }, name: "studies" },
      ],
      layout: layout({ xaxis: { title: pd.meta.xLabel }, yaxis: { title: pd.meta.yLabel, scaleanchor: "x" } }),
    }),
    code: (d) => ({
      setup: `const fit = rmaMh({ measure: "OR", ai: ${arr(d.ai)}, bi: ${arr(d.bi)}, ci: ${arr(d.ci)}, di: ${arr(d.di)} });\nconst lb = labbePlotData(fit);`,
      observable: `Plot.plot({ aspectRatio: 1, marks: [\n  Plot.line(lb.layers.identity, { x: "x", y: "y" }),\n  Plot.line(lb.layers.pooled, { x: "x", y: "y" }),\n  Plot.dot(lb.layers.studies, { x: "x", y: "y", r: "size" }),\n] })`,
      plotly: `Plotly.newPlot("lb", [{ ...fromRows(lb.layers.studies), mode: "markers" }]);`,
    }),
    selfChecks: (L, pd, d) => [
      { label: "x = log odds of the second group, y = of the first", js: pd.layers.studies.flatMap((s) => [s.x, s.y]), r: d.ai.flatMap((a, i) => [Math.log(d.ci[i] / d.di[i]), Math.log(a / d.bi[i])]) },
    ],
  },
  {
    id: "baujat", section: "meta", fns: ["rmaMh", "baujatPlotData"],
    title: { en: "Baujat plot (contribution to Q against influence)", ja: "Baujat プロット (Q への寄与と影響)" },
    datasets: { bcg: { en: "six trials (BCG-like counts)", ja: "6 つの試験 (BCG に似た計数)" } },
    inline: { bcg: { ai: [4, 6, 3, 62, 33, 180], bi: [119, 300, 228, 13536, 5036, 1361], ci: [11, 29, 11, 248, 47, 372], di: [128, 274, 209, 12619, 5761, 1079] } },
    csv: { columns: ["ai", "bi", "ci", "di"], example: "ai,bi,ci,di\n4,119,11,128\n6,300,29,274\n3,228,11,209\n62,13536,248,12619" },
    fromCsv: (rows) => ({ ai: rows.map((r) => num(r.ai)), bi: rows.map((r) => num(r.bi)), ci: rows.map((r) => num(r.ci)), di: rows.map((r) => num(r.di)) }),
    compute: (L, d) => L.baujatPlotData(L.rmaMh({ measure: "OR", ...d })),
    observable: (Plot, pd) => Plot.plot({
      x: { label: pd.meta.xLabel, grid: true }, y: { label: pd.meta.yLabel, grid: true },
      marks: [Plot.dot(pd.layers.studies, { x: "x", y: "y", fill: COLORS[0], r: 5 }), Plot.text(pd.layers.studies, { x: "x", y: "y", text: "label", dy: -9 })],
    }),
    plotly: (pd) => ({
      data: [{ ...xy(pd.layers.studies), mode: "markers+text", text: pd.layers.studies.map((s) => s.label), textposition: "top center", marker: { color: COLORS[0], size: 9 }, showlegend: false }],
      layout: layout({ xaxis: { title: pd.meta.xLabel }, yaxis: { title: pd.meta.yLabel } }),
    }),
    code: (d) => ({
      setup: `const fit = rmaMh({ measure: "OR", ai: ${arr(d.ai)}, bi: ${arr(d.bi)}, ci: ${arr(d.ci)}, di: ${arr(d.di)} });\nconst bj = baujatPlotData(fit);`,
      observable: `Plot.plot({ marks: [\n  Plot.dot(bj.layers.studies, { x: "x", y: "y" }),\n  Plot.text(bj.layers.studies, { x: "x", y: "y", text: "label", dy: -9 }),\n] })`,
      plotly: `Plotly.newPlot("bj", [{ ...fromRows(bj.layers.studies), mode: "markers+text", text: bj.layers.studies.map((s) => s.label) }]);`,
    }),
    selfChecks: (L, pd, d) => {
      const rows = pd.layers.studies;
      return [
        { label: "one point per study, in the order of the input", js: rows.map((s) => s.id), r: d.ai.map((_, i) => i + 1) },
        { label: "both coordinates are non-negative", js: rows.flatMap((s) => [s.x >= 0 ? 1 : 0, s.y >= 0 ? 1 : 0]), r: rows.flatMap(() => [1, 1]) },
      ];
    },
  },
  {
    id: "emmip", section: "models", fns: ["lm", "emmipData"],
    title: { en: "Interaction plot of estimated marginal means (emmip)", ja: "推定周辺平均の交互作用プロット (emmip)" },
    datasets: { toy: { en: "a two-factor sample (A, B)", ja: "2 因子の標本 (A、B)" } },
    inline: { toy: { y: [5.1, 6.4, 6.9, 8.2, 7.4, 9.9, 5.8, 7.1, 9.3, 9.0, 11.2, 7.4, 5.6, 7.0, 7.9, 9.6, 8.8, 12.1], A: ["a1", "a1", "a1", "a1", "a2", "a2", "a2", "a2", "a3", "a3", "a3", "a3", "a1", "a2", "a2", "a3", "a3", "a3"], B: ["b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2", "b1", "b2"] } },
    csv: { columns: ["y", "A", "B"], example: "y,A,B\n5.1,a1,b1\n6.4,a1,b2\n6.9,a1,b1\n8.2,a1,b2\n7.4,a2,b1\n9.9,a2,b2\n5.8,a2,b1\n7.1,a2,b2\n9.3,a3,b1\n9.0,a3,b2\n11.2,a3,b1\n7.4,a3,b2" },
    fromCsv: (rows) => ({ y: rows.map((r) => num(r.y)), A: rows.map((r) => String(r.A)), B: rows.map((r) => String(r.B)) }),
    compute: (L, d) => L.emmipData(L.lm("y ~ A * B", d), "B ~ A"),
    observable: (Plot, pd) => Plot.plot({
      x: { label: pd.meta.xLabel }, y: { label: pd.meta.yLabel, grid: true }, color: { legend: true },
      marks: [Plot.line(pd.layers.lines, { x: "xvar", y: "yvar", stroke: "tvar", strokeWidth: 2 }), Plot.ruleX(pd.layers.lines, { x: "xvar", y1: (r) => r.yvar - r.SE, y2: (r) => r.yvar + r.SE, stroke: "tvar" }), Plot.dot(pd.layers.lines, { x: "xvar", y: "yvar", stroke: "tvar", fill: "tvar" })],
    }),
    plotly: (pd) => ({
      data: [...new Set(pd.layers.lines.map((r) => r.tvar))].map((g, i) => {
        const s = pd.layers.lines.filter((r) => r.tvar === g);
        return { x: s.map((r) => r.xvar), y: s.map((r) => r.yvar), mode: "lines+markers", line: { color: COLORS[i % 6] }, error_y: { type: "data", array: s.map((r) => r.SE), visible: true }, name: g };
      }),
      layout: layout({ xaxis: { title: pd.meta.xLabel, type: "category" }, yaxis: { title: pd.meta.yLabel } }),
    }),
    code: (d) => ({
      setup: `const fit = lm("y ~ A * B", { y: ${arr(d.y)}, A: ${arr(d.A)}, B: ${arr(d.B)} });\nconst ip = emmipData(fit, "B ~ A");`,
      observable: `Plot.plot({ color: { legend: true }, marks: [\n  Plot.line(ip.layers.lines, { x: "xvar", y: "yvar", stroke: "tvar" }),\n  Plot.dot(ip.layers.lines, { x: "xvar", y: "yvar", stroke: "tvar" }),\n] })`,
      plotly: `const names = [...new Set(ip.layers.lines.map((r) => r.tvar))];\nPlotly.newPlot("ip", names.map((g) => ({ ...fromRows(ip.layers.lines.filter((r) => r.tvar === g)), name: g, mode: "lines+markers" })));`,
    }),
    selfChecks: (L, pd, d) => {
      const em = L.emmSummary(L.emmeans(L.lm("y ~ A * B", d), ["A", "B"]));
      const key = (a, b) => `${a}|${b}`;
      const ref = new Map(em.data.A.map((a, i) => [key(a, em.data.B[i]), em.data.emmean[i]]));
      const rows = pd.layers.lines;
      return [{ label: "means = emmeans(fit, c(\"A\", \"B\"))", js: rows.map((r) => r.yvar), r: rows.map((r) => ref.get(key(r.xvar, r.tvar))), tol: 1e-9 }];
    },
  },
  {
    id: "emmplot", section: "models", fns: ["lm", "emmeans", "emmPlotData"],
    title: { en: "Estimated marginal means with confidence intervals (plot.emmGrid)", ja: "推定周辺平均と信頼区間 (plot.emmGrid)" },
    datasets: { toy: { en: "three groups", ja: "3 群" } },
    inline: { toy: { y: [5.1, 6.4, 6.9, 8.2, 7.4, 9.9, 5.8, 7.1, 9.3, 9.0, 11.2, 7.4], g: ["a", "a", "a", "a", "b", "b", "b", "b", "c", "c", "c", "c"] } },
    csv: { columns: ["y", "g"], example: "y,g\n5.1,a\n6.4,a\n6.9,a\n7.4,b\n9.9,b\n5.8,b\n9.3,c\n9.0,c\n11.2,c" },
    fromCsv: (rows) => ({ y: rows.map((r) => num(r.y)), g: rows.map((r) => String(r.g)) }),
    compute: (L, d) => L.emmPlotData(L.emmeans(L.lm("y ~ g", d), "g")),
    observable: (Plot, pd) => Plot.plot({
      marginLeft: 60, x: { label: pd.meta.xLabel, grid: true }, y: { label: null },
      marks: [Plot.link(pd.layers.means, { x1: "lower.CL", x2: "upper.CL", y: "pri.fac", stroke: COLORS[0], strokeWidth: 3 }), Plot.dot(pd.layers.means, { x: "the.emmean", y: "pri.fac", fill: COLORS[1], r: 5 })],
    }),
    plotly: (pd) => ({
      data: [{ x: pd.layers.means.map((r) => r["the.emmean"]), y: pd.layers.means.map((r) => r["pri.fac"]), mode: "markers", marker: { color: COLORS[1], size: 9 }, error_x: { type: "data", symmetric: false, array: pd.layers.means.map((r) => r["upper.CL"] - r["the.emmean"]), arrayminus: pd.layers.means.map((r) => r["the.emmean"] - r["lower.CL"]) }, showlegend: false }],
      layout: layout({ xaxis: { title: pd.meta.xLabel }, yaxis: { type: "category" }, margin: { l: 70, r: 20, t: 20, b: 50 } }),
    }),
    code: (d) => ({
      setup: `const fit = lm("y ~ g", { y: ${arr(d.y)}, g: ${arr(d.g)} });\nconst ep = emmPlotData(emmeans(fit, "g"));`,
      observable: `Plot.plot({ marks: [\n  Plot.link(ep.layers.means, { x1: "lower.CL", x2: "upper.CL", y: "pri.fac" }),\n  Plot.dot(ep.layers.means, { x: "the.emmean", y: "pri.fac" }),\n] })`,
      plotly: `Plotly.newPlot("ep", [{ x: ep.layers.means.map((r) => r["the.emmean"]), y: ep.layers.means.map((r) => r["pri.fac"]), mode: "markers" }]);`,
    }),
    selfChecks: (L, pd, d) => {
      const s = L.emmSummary(L.emmeans(L.lm("y ~ g", d), "g")).data;
      return [
        { label: "means = emmSummary(emmeans(fit, \"g\"))", js: pd.layers.means.map((r) => r["the.emmean"]), r: Array.from(s.emmean) },
        { label: "confidence limits", js: pd.layers.means.flatMap((r) => [r["lower.CL"], r["upper.CL"]]), r: Array.from(s["lower.CL"], (v, i) => [v, s["upper.CL"][i]]).flat() },
      ];
    },
  },
  {
    id: "ordinalprob", section: "models", fns: ["polr", "ordinalProbData"],
    title: { en: "Category probabilities of an ordinal model", ja: "順序モデルのカテゴリ確率" },
    datasets: { toy: { en: "three ordered categories (1, 2, 3) and a covariate", ja: "順序のある 3 カテゴリ (1、2、3) と共変量" } },
    inline: { toy: { y: ["1", "1", "1", "2", "1", "2", "2", "3", "2", "3", "3", "1", "3", "2", "1", "3", "2", "3"], x: [1, 1.5, 0.5, 2, 2.5, 2.5, 3, 3.5, 3.5, 4, 5, 3, 4.5, 2.2, 1.2, 4.1, 3.1, 3.9] } },
    csv: { columns: ["y (ordered categories: 1, 2, 3, ...)", "x"], example: "y,x\n1,1\n1,1.5\n1,0.5\n2,2\n1,2.5\n2,2.5\n2,3\n3,3.5\n2,3.5\n3,4\n3,5\n1,3\n3,4.5\n2,2.2" },
    fromCsv: (rows) => ({ y: rows.map((r) => String(r.y)), x: rows.map((r) => num(r.x)) }),
    compute: (L, d) => L.ordinalProbData(L.polr("y ~ x", d), "x"),
    observable: (Plot, pd) => Plot.plot({
      x: { label: pd.meta.xLabel, grid: true }, y: { label: pd.meta.yLabel, domain: [0, 1], grid: true }, color: { legend: true },
      marks: [Plot.line(pd.layers.curves, { x: "x", y: "prob", stroke: "category", strokeWidth: 2 })],
    }),
    plotly: (pd) => ({
      data: [...new Set(pd.layers.curves.map((r) => r.category))].map((c, i) => {
        const s = pd.layers.curves.filter((r) => r.category === c);
        return { x: s.map((r) => r.x), y: s.map((r) => r.prob), mode: "lines", line: { color: COLORS[i % 6] }, name: c };
      }),
      layout: layout({ xaxis: { title: pd.meta.xLabel }, yaxis: { title: pd.meta.yLabel, range: [0, 1] } }),
    }),
    code: (d) => ({
      setup: `const fit = polr("y ~ x", { y: ${arr(d.y)}, x: ${arr(d.x)} });\nconst op = ordinalProbData(fit, "x");`,
      observable: `Plot.plot({ color: { legend: true }, marks: [\n  Plot.line(op.layers.curves, { x: "x", y: "prob", stroke: "category" }),\n] })`,
      plotly: `const cats = [...new Set(op.layers.curves.map((r) => r.category))];\nPlotly.newPlot("op", cats.map((c) => ({ ...fromRows(op.layers.curves.filter((r) => r.category === c)), name: c, mode: "lines" })));`,
    }),
    selfChecks: (L, pd) => {
      const sums = new Map();
      for (const r of pd.layers.curves) sums.set(r.x, (sums.get(r.x) ?? 0) + r.prob);
      return [{ label: "the category probabilities sum to 1 at every x", js: [...sums.values()], r: [...sums.values()].map(() => 1), tol: 1e-9 }];
    },
  },
  {
    id: "blandaltman", section: "quality", fns: ["blandAltman", "blandAltmanPlotData"],
    title: { en: "Bland-Altman plot", ja: "Bland-Altman プロット" },
    datasets: { toy: { en: "two measurement methods on ten subjects", ja: "10 人の被験者を 2 つの方法で測定" } },
    inline: { toy: { x: [10.1, 12.3, 9.8, 15.2, 11.1, 13.4, 14.8, 9.9, 12.0, 16.3], y: [10.6, 12.0, 10.4, 15.9, 11.0, 14.1, 15.3, 10.3, 12.9, 16.8] } },
    csv: { columns: ["x (method 1)", "y (method 2)"], example: "x,y\n10.1,10.6\n12.3,12.0\n9.8,10.4\n15.2,15.9\n11.1,11.0\n13.4,14.1" },
    fromCsv: (rows) => ({ x: rows.map((r) => num(r.x)), y: rows.map((r) => num(r.y)) }),
    compute: (L, d) => L.blandAltmanPlotData(L.blandAltman(d.x, d.y)),
    observable: (Plot, pd) => Plot.plot({
      x: { label: pd.meta.xLabel, grid: true }, y: { label: pd.meta.yLabel, grid: true },
      marks: [Plot.dot(pd.layers.points, { x: "x", y: "y", fill: COLORS[0] }), Plot.ruleY(pd.layers.lines, { y: "y", stroke: (r) => (r.kind === "mean difference" ? COLORS[1] : "gray"), strokeDasharray: (r) => (r.kind === "mean difference" ? null : "5,4") }), Plot.text(pd.layers.lines, { y: "y", text: "kind", frameAnchor: "right", dy: -6, fontSize: 10 })],
    }),
    plotly: (pd) => ({
      data: [{ ...xy(pd.layers.points), mode: "markers", marker: { color: COLORS[0] }, name: "differences" }],
      layout: layout({ xaxis: { title: pd.meta.xLabel }, yaxis: { title: pd.meta.yLabel }, shapes: pd.layers.lines.map((l) => ({ type: "line", xref: "paper", x0: 0, x1: 1, y0: l.y, y1: l.y, line: { dash: l.kind === "mean difference" ? "solid" : "dash", color: l.kind === "mean difference" ? COLORS[1] : "gray" } })), annotations: pd.layers.lines.map((l) => ({ xref: "paper", x: 1, y: l.y, text: l.kind, showarrow: false, xanchor: "right", yshift: 8, font: { size: 10 } })) }),
    }),
    table: (pd) => ({ title: "Limits with their confidence intervals", rows: pd.layers.intervals }),
    code: (d) => ({
      setup: `const ba = blandAltmanPlotData(blandAltman(${arr(d.x)}, ${arr(d.y)}));`,
      observable: `Plot.plot({ marks: [\n  Plot.dot(ba.layers.points, { x: "x", y: "y" }),\n  Plot.ruleY(ba.layers.lines, { y: "y" }),\n] })`,
      plotly: `Plotly.newPlot("ba", [{ ...fromRows(ba.layers.points), mode: "markers" }], { shapes: ba.layers.lines.map((l) => ({ type: "line", xref: "paper", x0: 0, x1: 1, y0: l.y, y1: l.y })) });`,
    }),
    selfChecks: (L, pd, d) => [
      { label: "differences = x − y, means = (x + y) / 2", js: pd.layers.points.flatMap((p) => [p.x, p.y]), r: d.x.flatMap((a, i) => [(a + d.y[i]) / 2, a - d.y[i]]), tol: 1e-12 },
      { label: "mean difference line", js: [pd.layers.lines.find((l) => l.kind === "mean difference").y], r: [d.x.reduce((s, a, i) => s + a - d.y[i], 0) / d.x.length], tol: 1e-12 },
    ],
  },
  ...["qcc", "cusum", "ewma"].map((kind) => qualityFigure(kind)),
];

function qualityFigure(kind) {
  const common = { section: "quality", datasets: { toy: { en: "seven subgroups of three", ja: "大きさ 3 の群が 7 つ" } }, inline: { toy: { rows: SUBGROUPS } }, csv: SUBGROUP_CSV, fromCsv: subgroupsFromCsv };
  const setup = (d, call) => `const groups = ${js(d.rows)};\nconst chart = ${call};`;
  if (kind === "qcc") {
    return {
      ...common, id: "qccchart", fns: ["qcc", "qccPlotData"],
      title: { en: "Shewhart chart (xbar)", ja: "Shewhart 管理図 (xbar)" },
      compute: (L, d) => L.qccPlotData(L.qcc(d.rows, { type: "xbar" })),
      observable: (Plot, pd) => Plot.plot({
        x: { label: pd.meta.xLabel }, y: { label: pd.meta.yLabel, grid: true },
        marks: [
          Plot.line(pd.layers.limits, { x: "x", y: "ucl", stroke: COLORS[1], curve: "step" }), Plot.line(pd.layers.limits, { x: "x", y: "lcl", stroke: COLORS[1], curve: "step" }),
          Plot.line(pd.layers.limits, { x: "x", y: "center", stroke: "gray" }), Plot.line(pd.layers.points, { x: "x", y: "y", stroke: COLORS[0] }),
          Plot.dot(pd.layers.points, { x: "x", y: "y", fill: (r) => (r.status === "in control" ? COLORS[0] : COLORS[1]) }),
        ],
      }),
      plotly: (pd) => ({
        data: [
          { x: pd.layers.limits.map((r) => r.x), y: pd.layers.limits.map((r) => r.ucl), mode: "lines", line: { shape: "hv", color: COLORS[1] }, name: "UCL" },
          { x: pd.layers.limits.map((r) => r.x), y: pd.layers.limits.map((r) => r.lcl), mode: "lines", line: { shape: "hv", color: COLORS[1] }, name: "LCL" },
          { x: pd.layers.limits.map((r) => r.x), y: pd.layers.limits.map((r) => r.center), mode: "lines", line: { color: "gray" }, name: "center" },
          { ...xy(pd.layers.points), mode: "lines+markers", line: { color: COLORS[0] }, marker: { color: pd.layers.points.map((r) => (r.status === "in control" ? COLORS[0] : COLORS[1])) }, name: "group means" },
        ],
        layout: layout({ xaxis: { title: pd.meta.xLabel }, yaxis: { title: pd.meta.yLabel } }),
      }),
      code: (d) => ({
        setup: setup(d, `qccPlotData(qcc(groups, { type: "xbar" }))`),
        observable: `Plot.plot({ marks: [\n  Plot.line(chart.layers.limits, { x: "x", y: "ucl", curve: "step" }),\n  Plot.line(chart.layers.limits, { x: "x", y: "lcl", curve: "step" }),\n  Plot.line(chart.layers.points, { x: "x", y: "y" }),\n] })`,
        plotly: `Plotly.newPlot("chart", [{ ...fromRows(chart.layers.points), mode: "lines+markers" }]);`,
      }),
      selfChecks: (L, pd, d) => {
        const means = d.rows.map(mean);
        return [
          { label: "plotted points = the subgroup means", js: pd.layers.points.map((p) => p.y), r: means, tol: 1e-12 },
          { label: "center line = the mean of the subgroup means", js: [pd.layers.limits[0].center], r: [mean(means)], tol: 1e-12 },
          { label: "limits are symmetric about the center", js: [pd.layers.limits[0].ucl - pd.layers.limits[0].center], r: [pd.layers.limits[0].center - pd.layers.limits[0].lcl], tol: 1e-9 },
        ];
      },
    };
  }
  if (kind === "cusum") {
    return {
      ...common, id: "cusumchart", fns: ["cusum", "cusumPlotData"],
      title: { en: "CUSUM chart", ja: "CUSUM 管理図" },
      compute: (L, d) => L.cusumPlotData(L.cusum(d.rows)),
      observable: (Plot, pd) => Plot.plot({
        x: { label: pd.meta.xLabel }, y: { label: pd.meta.yLabel, grid: true }, color: { legend: true },
        marks: [Plot.ruleY(pd.layers.boundaries, { y: "y", stroke: COLORS[1], strokeDasharray: "5,4" }), Plot.ruleY([0]), Plot.line(pd.layers.sums, { x: "x", y: "y", stroke: "side" }), Plot.dot(pd.layers.sums, { x: "x", y: "y", stroke: "side", fill: (r) => (r.violation ? COLORS[1] : "none") })],
      }),
      plotly: (pd) => ({
        data: ["upper", "lower"].map((side, i) => {
          const s = pd.layers.sums.filter((r) => r.side === side);
          return { x: s.map((r) => r.x), y: s.map((r) => r.y), mode: "lines+markers", line: { color: COLORS[i] }, name: side };
        }),
        layout: layout({ xaxis: { title: pd.meta.xLabel }, yaxis: { title: pd.meta.yLabel }, shapes: pd.layers.boundaries.map((b) => ({ type: "line", xref: "paper", x0: 0, x1: 1, y0: b.y, y1: b.y, line: { dash: "dash", color: COLORS[1] } })) }),
      }),
      code: (d) => ({
        setup: setup(d, `cusumPlotData(cusum(groups))`),
        observable: `Plot.plot({ marks: [\n  Plot.ruleY(chart.layers.boundaries, { y: "y" }),\n  Plot.line(chart.layers.sums, { x: "x", y: "y", stroke: "side" }),\n] })`,
        plotly: `const upper = fromRows(chart.layers.sums.filter((r) => r.side === "upper"));\nPlotly.newPlot("chart", [{ x: upper.x, y: upper.y, mode: "lines+markers" }]);`,
      }),
      selfChecks: (L, pd, d) => {
        // the upper sum is max(0, previous + z - k) with z the standardized group mean and k = 1/2 (seShift 1)
        const means = d.rows.map(mean);
        const centre = pd.meta.center;
        const se = pd.meta.stdDev / Math.sqrt(d.rows[0].length);
        let up = 0;
        const ref = means.map((m) => (up = Math.max(0, up + (m - centre) / se - pd.meta.seShift / 2)));
        return [{ label: "upper sums by the recurrence max(0, S + z − k)", js: pd.layers.sums.filter((r) => r.side === "upper").map((r) => r.y), r: ref, tol: 1e-9 }];
      },
    };
  }
  return {
    ...common, id: "ewmachart", fns: ["ewma", "ewmaPlotData"],
    title: { en: "EWMA chart", ja: "EWMA 管理図" },
    compute: (L, d) => L.ewmaPlotData(L.ewma(d.rows)),
    observable: (Plot, pd) => Plot.plot({
      x: { label: pd.meta.xLabel }, y: { label: pd.meta.yLabel, grid: true },
      marks: [Plot.line(pd.layers.smooth, { x: "x", y: "ucl", stroke: COLORS[1], curve: "step" }), Plot.line(pd.layers.smooth, { x: "x", y: "lcl", stroke: COLORS[1], curve: "step" }), Plot.ruleY(pd.layers.center, { y: "y", stroke: "gray" }), Plot.dot(pd.layers.points, { x: "x", y: "y", fill: "gray", r: 3 }), Plot.line(pd.layers.smooth, { x: "x", y: "y", stroke: COLORS[0], strokeWidth: 2 })],
    }),
    plotly: (pd) => ({
      data: [
        { x: pd.layers.smooth.map((r) => r.x), y: pd.layers.smooth.map((r) => r.ucl), mode: "lines", line: { shape: "hv", color: COLORS[1] }, name: "UCL" },
        { x: pd.layers.smooth.map((r) => r.x), y: pd.layers.smooth.map((r) => r.lcl), mode: "lines", line: { shape: "hv", color: COLORS[1] }, name: "LCL" },
        { ...xy(pd.layers.points), mode: "markers", marker: { color: "gray", size: 6 }, name: "group means" },
        { ...xy(pd.layers.smooth), mode: "lines+markers", line: { color: COLORS[0] }, name: "EWMA" },
      ],
      layout: layout({ xaxis: { title: pd.meta.xLabel }, yaxis: { title: pd.meta.yLabel } }),
    }),
    code: (d) => ({
      setup: setup(d, `ewmaPlotData(ewma(groups))`),
      observable: `Plot.plot({ marks: [\n  Plot.line(chart.layers.smooth, { x: "x", y: "ucl", curve: "step" }),\n  Plot.line(chart.layers.smooth, { x: "x", y: "lcl", curve: "step" }),\n  Plot.line(chart.layers.smooth, { x: "x", y: "y" }),\n] })`,
      plotly: `Plotly.newPlot("chart", [{ ...fromRows(chart.layers.smooth), mode: "lines+markers" }]);`,
    }),
    selfChecks: (L, pd, d) => {
      // z_i = lambda y_i + (1 - lambda) z_(i-1), starting from the center line
      const means = d.rows.map(mean);
      let z = pd.layers.center[0].y;
      const ref = means.map((m) => (z = pd.meta.lambda * m + (1 - pd.meta.lambda) * z));
      return [{ label: "smoothed values by the recurrence z = λ y + (1 − λ) z", js: pd.layers.smooth.map((r) => r.y), r: ref, tol: 1e-9 }];
    },
  };
}

function xy(rows) {
  return { x: rows.map((r) => r.x), y: rows.map((r) => r.y) };
}

export const SECTIONS = {
  survival: { en: "Survival and ROC", ja: "生存時間と ROC" },
  meta: { en: "Meta-analysis", ja: "メタ分析" },
  dist: { en: "Distributions", ja: "分布" },
  models: { en: "Models", ja: "モデル" },
  ts: { en: "Time series and multivariate", ja: "時系列と多変量" },
  quality: { en: "Quality control and agreement", ja: "品質管理と一致度" },
};

/** The inputs of a figure from the example data (demo/plot-data.json) */
export function exampleInput(fig, data, datasetId) {
  if (fig.inline) return { ...fig.inline[datasetId] };
  const d = data.datasets[datasetId];
  if (fig.id === "km") return { ...d, riskTimes: data.r.km[datasetId]?.times };
  return { ...d };
}

/** R's values of a figure for a dataset (one object, or several when the figure has rKey) */
export function rValues(fig, data, datasetId) {
  const keys = fig.rKey ?? [fig.id === "km" ? "km" : fig.id];
  return keys.map((k) => data.r[k]?.[datasetId]);
}

/** One check with its largest relative difference and whether it is within the tolerance */
function finishCheck(c, self) {
  const tol = c.tol ?? 1e-9;
  // R's NA (null in JSON, as timepoints after a curve's last time) is not compared
  const js = c.js.map(Number), r = [].concat(c.r).map((v) => (v == null ? NaN : Number(v)));
  let worst = js.length === r.length ? 0 : Infinity;
  js.forEach((v, i) => {
    const e = r[i];
    if (Number.isNaN(e)) return;
    const d = Math.abs(v - e) / Math.max(Math.abs(e), 1e-300);
    worst = Math.max(worst, v === e ? 0 : Number.isNaN(d) ? Infinity : Math.abs(e) < 1e-12 ? Math.abs(v - e) : d);
  });
  return { label: c.label, js, r, worst, ok: worst <= tol, self };
}

/**
 * The checks with their largest relative difference and whether it is within the tolerance. A figure with R's values
 * (demo/plot-data.json) is compared with R; one with inline data (fig.inline) has selfChecks, which compare the plot
 * data with what the library's own functions give for the same data (R's values for those functions are the example
 * cards of the "Plot data" tab, compared with R in "Compare with R")
 */
export function runChecks(L, fig, pd, input, data, datasetId) {
  if (fig.selfChecks) return fig.selfChecks(L, pd, input).map((c) => finishCheck(c, true));
  const rv = rValues(fig, data, datasetId);
  if (rv.some((v) => v === undefined)) return [];
  return fig.checks(L, pd, input, ...rv).map((c) => finishCheck(c, false));
}

/** Japanese for the labels of the checks and of the extra tables (English is the key) */
export const LABELS_JA = {
  "S(t) at the risk-table times, by group": "リスク表の時刻の S(t) (群ごと)",
  "number at risk": "リスク集合の大きさ (number at risk)",
  "estimates at the time points (timepoints)": "時点ごとの推定値 (timepoints)",
  "AUC": "AUC",
  "largest Youden index (sensitivity + specificity − 1)": "最大の Youden 指数 (感度 + 特異度 − 1)",
  "study intervals (lower)": "研究ごとの区間 (下限)",
  "study intervals (upper)": "研究ごとの区間 (上限)",
  "random-effects weights (%)": "変量効果の重み (%)",
  "common and random effects estimates": "共通効果と変量効果の推定値",
  "random-effects interval": "変量効果の区間",
  "tau² and I² (REML at the maximum)": "tau² と I² (REML、最大点まで)",
  "reference line (common effect)": "基準の線 (共通効果)",
  "95% region at the largest standard error": "最大の標準誤差での 95% 域",
  "studies per direct comparison": "直接比較ごとの研究の数",
  "theoretical quantiles of the first 5 values": "最初の 5 個の値の理論分位点",
  "qqline: intercept and slope": "qqline の切片と傾き",
  "bandwidth (bw.nrd0)": "帯域幅 (bw.nrd0)",
  "density at 5 of the 512 points": "512 点のうち 5 点での密度",
  "histogram counts (Sturges)": "ヒストグラムの度数 (Sturges)",
  "Fn at the 10%, 50% and 90% quantiles": "10%・50%・90% 分位点での Fn",
  "boxplot.stats per group (whiskers, hinges, median)": "群ごとの boxplot.stats (ひげ・ヒンジ・中央値)",
  "outliers": "外れ値",
  "leverages (hatvalues)": "てこ比 (hatvalues)",
  "Cook's distances": "Cook の距離",
  "standardized residuals (rstandard)": "標準化残差 (rstandard)",
  "lowess smooth of the residuals": "残差の lowess 平滑線",
  "fit and 95% confidence band at 5 points (predict)": "5 点での当てはめ値と 95% 信頼帯 (predict)",
  "95% prediction band at 5 points": "5 点での 95% 予測帯",
  "coefficients and confint": "係数と confint",
  "autocorrelations": "自己相関",
  "band ±qnorm(0.975)/√n": "帯 ±qnorm(0.975)/√n",
  "95% interval": "95% 区間",
  "merge heights": "併合の高さ",
  "leaf order (1-based)": "葉の順序 (1 から)",
  "component standard deviations (prcomp)": "主成分の標準偏差 (prcomp)",
  "|loadings| of PC1 and PC2": "PC1 と PC2 の負荷量の絶対値",
  "Risk table (number at risk)": "リスク表 (number at risk)",
  "Studies (weights in %)": "研究 (重みは %)",
  "Direct comparisons": "直接比較",
  "Coefficients with 95% confidence intervals": "係数と 95% 信頼区間",
  "number at risk at the first time = the group's size": "最初の時刻のリスク集合の大きさ = 群の大きさ",
  "cumulative events at the last time = the group's events": "最後の時刻の累積事象数 = 群の事象数",
  "Events and censorings by time": "時刻ごとの事象と打ち切り",
  "hazard ratios = exp(coefficients)": "ハザード比 = exp(係数)",
  "limits = exp(coef ± qnorm(0.975) se)": "限界 = exp(係数 ± qnorm(0.975) × 標準誤差)",
  "Hazard ratios": "ハザード比",
  "x = log odds of the second group, y = of the first": "x = 第 2 群の対数オッズ、y = 第 1 群の対数オッズ",
  "one point per study, in the order of the input": "研究ごとに 1 点 (入力の順)",
  "both coordinates are non-negative": "2 つの座標はどちらも 0 以上",
  "means = emmeans(fit, c(\"A\", \"B\"))": "平均 = emmeans(fit, c(\"A\", \"B\"))",
  "means = emmSummary(emmeans(fit, \"g\"))": "平均 = emmSummary(emmeans(fit, \"g\"))",
  "confidence limits": "信頼限界",
  "the category probabilities sum to 1 at every x": "どの x でもカテゴリ確率の和は 1",
  "differences = x − y, means = (x + y) / 2": "差 = x − y、平均 = (x + y) / 2",
  "mean difference line": "平均の差の線",
  "Limits with their confidence intervals": "限界とその信頼区間",
  "plotted points = the subgroup means": "描く点 = 部分群の平均",
  "center line = the mean of the subgroup means": "中心線 = 部分群の平均の平均",
  "limits are symmetric about the center": "限界は中心線に対して対称",
  "upper sums by the recurrence max(0, S + z − k)": "上側の累積和 (漸化式 max(0, S + z − k))",
  "smoothed values by the recurrence z = λ y + (1 − λ) z": "平滑値 (漸化式 z = λ y + (1 − λ) z)",
};

/** A label in the current language */
export function labelIn(text, lang) {
  if (typeof text === "object") return text[lang] ?? text.en; // { en, ja } (the data sets' names)
  if (lang !== "ja") return text;
  if (LABELS_JA[text]) return LABELS_JA[text];
  const m = /^point forecasts \((.+)\)$/.exec(text);
  return m ? `点予測 (${m[1]})` : text;
}
