// Stage 3: the edits to the texts, run once. node experiments/spec-locales/fix.mjs
import { readLocale, writeLocale, hashOf, TRANSLATIONS } from "../../scripts/rstats-cs/lib/locales.mjs";

const load = (tag) => readLocale(tag);
const flat = (areas) => new Map([...areas.values()].flatMap((m) => Object.entries(m)));
const enAreas = load("en");
const en = {};
for (const messages of Object.values(Object.fromEntries(enAreas))) Object.assign(en, messages);
const enText = (id) => (typeof en[id] === "string" ? en[id] : en[id].text);
const dashed = new Set(Object.keys(en).filter((id) => enText(id).startsWith("- ")));
for (const messages of enAreas.values()) for (const id of Object.keys(messages)) if (dashed.has(id)) messages[id] = messages[id].slice(2);
for (const messages of enAreas.values()) Object.assign(en, messages);
writeLocale("en", enAreas);

// statistical power (not an exponent): every id whose English says power, but these
const EXPONENT = /^(SSweibull:(options\.)?pwr|promax:|(dist|isoMDS):options\.p:|cuminc:options\.rho|boxCox|dmTest:|pretty|polyroot|glm:|glmNb:|negativeBinomial|vcovHC|ksTest:options\.exact)/;
const isPower = (id) => /\bpower\b/i.test(enText(id)) && !EXPONENT.test(id);

const label = (id) => id.endsWith(":label");
const RULES = {
  "zh-Hans": [
    [(id) => isPower(id), (t, id) => enText(id) === "Target power" && label(id) ? "目标检验效能"
      : enText(id) === "Power" && label(id) ? "检验效能" : t.replace(/功效|幂次/g, "检验效能")],
    [(id) => /^(metabias|rocTest):options\.method:label$/.test(id), () => "检验方法"],
    [(id) => /^[dpqr]invgamma:alpha:/.test(id), (t) => t.replace("显著性水平 alpha", "α")],
    [(id) => /^nextn:factors:/.test(id), (t) => t.replace(/因子/g, "因数")],
  ],
  ko: [
    [(id) => isPower(id), (t, id) => enText(id) === "Target power" && label(id) ? "목표 검정력"
      : enText(id) === "Power" && label(id) ? "검정력" : t],
    [(id) => /^(metabias|rocTest):options\.method:label$/.test(id), () => "검정 방법"],
    [(id) => /^(kernelValue:i:label|kalmanSmooth:options\.nit:label)$/.test(id), (t) => t.replace("지수", "인덱스")],
    [(id) => /^nextn:factors:/.test(id), (t) => t.replace(/요인/g, "인수")],
    [(id) => label(id) && enText(id) === "Frequency", (t) => (t === "주기" ? "빈도" : t)],
    [(id) => label(id) && enText(id) === "Sampling frequency", () => "표본추출 빈도"],
  ],
  de: [
    [(id) => isPower(id) && label(id), (t, id) => enText(id) === "Target power" ? "Ziel-Teststärke"
      : enText(id) === "Power" ? "Teststärke" : t],
  ],
};

// Japanese: one wording per English label; [the wording, the ids it is not for (by their Japanese now)]
const JA_LABELS = JSON.parse((await import("node:fs")).readFileSync(new URL("./ja-labels.json", import.meta.url), "utf8"));
const KEEP = { "Time series": /入力系列/, "New data": /追加データ/, Values: /評価点/, "Response values": /^応答変数の?$/, Observations: /観測数/,
  "Evaluation points": /点数/, "Row names": /行ラベル/, "Number of draws": /乱数の個数/, "Sample size": /抽出数/, "Test method": /検査法/,
  "Target power": /べき/, "Event proportion": /死亡/, "Predictor values": /^$/ };

const jaPunctuation = (t) => t
  .replace(/\s*（/g, " (").replace(/）\s*/g, ") ").replace(/\) (?=[。、」)])/g, ")").replace(/(^|[「(]) \(/g, "$1(").trim()
  .replace(/p値/g, "p 値").replace(/QR分解/g, "QR 分解").replace(/ROC曲線/g, "ROC 曲線")
  .replace(/欠測の行/g, "欠測値のある行").replace(/欠測がある行/g, "欠測値がある行").replace(/式の変数が欠測の行/g, "式の変数に欠測値がある行").replace(/第([0-9])/g, "第 $1").replace(/第 ([0-9])(?=[^ 0-9種])/g, "第 $1 ").replace(/第 ([0-9])種/g, "第 $1 種")
  .replace(/([群])([0-9])/g, "$1 $2").replace(/(群 [0-9])(?=の)/g, "$1 ").replace(/省略形です|略記です|の略記$/g, "省略形");

const JA_BY_ID = {
  "format:options.locale.terms:label": "用語",
  "glmer:options.control.check.nlev.gtr.1:label": "水準数が 1 より多いかの検査",
  "lmer:options.control.check.nlev.gtr.1:label": "水準数が 1 より多いかの検査",
  "free1way:options.mu:label": "帰無仮説 H0 の下でのずれ",
  "powerPaired2x2:pb:label": "不一致確率 (0→1)", "powerPaired2x2:pc:label": "不一致確率 (1→0)", "wpCorrelation:options.r:label": "H1 の下の相関",
  "wpCorrelation:options.rho0:label": "H0 の下の相関",
  'boxTest:options.type="Ljung-Box":help': "小標本の重み (n + 2 を n - k で割る) を付けた Ljung-Box 統計量",
  "grubbsTest:options.twoSided:help": "両側 p 値 (片側 p 値の 2 倍、最大 1) を使います。既定は false です。",
  "epiSssimpleestb:options:help": "`N`、`error`、`se`、`sp`、`nfractional` と `confLevel`",
  "epiSssimpleestc:options:help": "`N`、`error`、`nfractional` と `confLevel`",
  "timeROCAucCurve:options:help": "`level`、`nSim` と `fp`",
  "diff:options.differences:label": "差分の回数",
};
const JA = [
  [(id) => label(id) && JA_LABELS[enText(id)] !== undefined, (t, id) => (KEEP[enText(id)]?.test(t) ? t : JA_LABELS[enText(id)])],
  [(id) => /kernel/i.test(enText(id)), (t) => t.replace(/(?<!中)核/g, "カーネル")],
  [(id) => label(id) && enText(id) === "Pooled variance", (t) => (/使/.test(t) ? "併合分散を使う" : "併合分散")],
  [() => true, jaPunctuation],
  [(id) => JA_BY_ID[id] !== undefined, (t, id) => JA_BY_ID[id]],
  [(id) => /^nlminb:options\.scale:help$/.test(id), (t) => t.replace("scale はおよそパラメータの大きさの逆数", "scale はおよそ 1 / パラメータの大きさ")],
];
RULES.ja = JA;

// the help texts that say the same in English say the same in Japanese: the commonest wording
function jaUnifyHelp(map) {
  const groups = new Map();
  for (const [id, entry] of map) {
    if (!id.endsWith(":help") || JA_BY_ID[id]) continue;
    const key = enText(id);
    if (!groups.has(key)) groups.set(key, new Map());
    const g = groups.get(key);
    (g.get(entry.text) ?? g.set(entry.text, []).get(entry.text)).push(id);
  }
  const report = [];
  for (const [english, wordings] of groups) {
    if (wordings.size < 2) continue;
    const [first, ...rest] = [...wordings].sort((a, b) => b[1].length - a[1].length);
    report.push({ english, chosen: first[0], others: rest.map((r) => r[0]) });
    for (const [, ids] of rest) for (const id of ids) map.get(id).text = first[0];
  }
  return report;
}

for (const tag of TRANSLATIONS) {
  const areas = load(tag);
  const map = flat(areas);
  for (const [id, entry] of map) {
    if (dashed.has(id)) { entry.text = entry.text.replace(/^-\s+/, ""); entry.en = hashOf(enText(id)); }
    for (const [applies, edit] of RULES[tag] ?? []) if (applies(id)) entry.text = edit(entry.text, id);
  }
  if (tag === "ja") {
    const report = jaUnifyHelp(map);
    (await import("node:fs")).writeFileSync(new URL("./ja-help-unified.json", import.meta.url), JSON.stringify(report, null, 1) + "\n");
  }
  writeLocale(tag, areas);
}
