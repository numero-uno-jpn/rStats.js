// Words of format() that were wrong because the English word has several meanings (experiments/format-terms/): each
// result is formatted in the seven languages besides English, and the English text names the same sense.
import { describe, expect, it } from "vitest";
import * as lib from "../src/index.js";
import * as mv from "../src/entries/multivariate.js";
import * as reg from "../src/entries/regression.js";
import * as ts from "../src/entries/timeseries.js";
import * as causal from "../src/entries/causal.js";
import * as mixed from "../src/entries/mixed.js";
import * as plot from "../src/entries/plot.js";
import { format, localeJa, resolveText, type FormatLocale } from "../src/entries/format.js";
import { localeDe, localeEs, localeFr, localeKo, localePt, localeZh } from "../src/entries/locales.js";

const S: Record<string, any> = { ...lib, ...mv, ...reg, ...ts, ...causal, ...plot, ...mixed };
const locales: FormatLocale[] = [localeJa(), localeZh(), localeKo(), localeDe(), localeFr(), localeEs(), localePt()];

const x = Array.from({ length: 16 }, (_, i) => Math.sin(i) + (i % 3));
const results = {
  spec: () => S.specPgram([x, x.map((v, i) => v * v + (i % 2))], { spans: 3 }),
  specAr: () => S.specAr(x, { nFreq: 4 }),
  binomRight: () => S.binomCI(3, 20, { sides: "right" }),
  binomLeft: () => S.binomCI(3, 20, { sides: "left" }),
  alias: () => S.alias(S.lm("y ~ a + b", { y: [1, 3, 2, 5, 4, 7], a: [1, 2, 3, 4, 5, 6], b: [2, 4, 6, 8, 10, 12] })),
  hclust: () => S.hclust(S.dist([[1], [2], [4], [8]])),
  blandAltman: () => S.blandAltman([1, 2, 3, 4.5, 5], [1.2, 2.1, 2.7, 4, 5.5]),
  holtWinters: () => S.holtWinters(Array.from({ length: 36 }, (_, i) => 10 + (i % 4) + i * 0.1 + Math.sin(i)), { frequency: 4 }),
  survreg: () => S.survreg([1, 2, 3, 4, 5, 6, 7, 8], [1, 1, 0, 1, 1, 0, 1, 0], [[0], [0], [0], [1], [1], [1], [0], [1]], { dist: "weibull" }),
  auc: () => S.auc(S.roc([0, 0, 0, 1, 1, 1], [1, 2, 4, 3, 5, 6]), { partialAuc: [1, 0.8], correct: true }),
  clm: () => S.clm("r ~ t", { r: "112233123123123321".split(""), t: Array.from({ length: 18 }, (_, i) => (i % 2 ? "a" : "b")) }, { scale: "~ t", levels: { r: ["1", "2", "3"] } }),
  lm: () => S.lm("y ~ a", { y: [1, 3, 2, 5, 4, 7], a: [1, 2, 3, 4, 5, 6] }),
  weightSummary: () => S.weightSummary(S.weightit([1, 0, 1, 0, 0, 1, 0, 0], { age: [52, 40, 61, 58, 33, 47, 50, 45] })),
  cusum: () => S.cusumPlotData(S.cusum([5.1, 4.8, 5.3, 5, 4.7, 5.2, 5.6, 5.9])),
  classIntervals: () => S.classIntervals([1, 2, 3, 5, 8, 13, 21], 3, { style: "quantile" }),
  coxme: () => S.coxme("Surv(time, status) ~ x + (1 | g)", {
    time: [4, 3, 6, 5, 2, 8, 7, 9, 12, 11, 10, 13, 1, 14, 15, 16],
    status: [1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1],
    x: [0, 1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1],
    g: Array.from({ length: 16 }, (_, i) => "abcd"[i % 4]!),
  }),
};

/** The words expected in the text of each result, by language: ja zh ko de fr es pt */
const cases: [keyof typeof results, string, string[]][] = [
  ["spec", "frequency of a spectrum", ["周波数", "频率", "주파수", "Frequenz", "fréquence", "frecuencia", "frequência"]],
  ["spec", "phase", ["位相", "相位", "위상", "Phase", "phase", "fase", "fase"]],
  ["spec", "spectral density (matrix)", ["スペクトル密度", "谱密度", "스펙트럼 밀도", "Spektraldichte", "densité spectrale", "densidad espectral", "densidade espectral"]],
  ["specAr", "spectral density (column)", ["スペクトル密度", "谱密度", "스펙트럼 밀도", "Spektraldichte", "densité spectrale", "densidad espectral", "densidade espectral"]],
  ["binomRight", "upper limit only", ["上側", "上侧", "상측", "obere Grenze", "borne supérieure", "límite superior", "limite superior"]],
  ["binomLeft", "lower limit only", ["下側", "下侧", "하측", "untere Grenze", "borne inférieure", "límite inferior", "limite inferior"]],
  ["binomRight", "sides", ["区間の側", "单双侧", "단측·양측", "Seitigkeit", "latéralité", "lados del intervalo", "lados do intervalo"]],
  ["alias", "complete aliasing", ["完全な別名関係", "完全别名关系", "완전 별칭 관계", "vollständige Aliasbeziehungen", "alias complets", "alias completos", "aliases completos"]],
  ["hclust", "complete linkage", ["完全連結法", "完全连接法", "완전연결법", "Complete-Linkage", "lien complet", "enlace completo", "ligação completa"]],
  ["hclust", "order of the leaves", ["順序", "顺序", "순서", "Reihenfolge", "ordre", "orden", "ordem"]],
  ["blandAltman", "direction of the differences", ["差の向き", "差值方向", "차이의 방향", "Richtung der Differenz", "sens de la différence", "dirección de la diferencia", "direção da diferença"]],
  ["blandAltman", "BlandAltmanLeh's interval", Array(7).fill("BlandAltmanLeh")],
  ["holtWinters", "seasonal period", ["季節周期", "季节周期", "계절 주기", "Saisonperiode", "période saisonnière", "período estacional", "período sazonal"]],
  ["survreg", "distribution", ["分布  ", "分布  ", "분포  ", "Verteilung  ", "loi  ", "distribución  ", "distribuição  "]],
  ["auc", "standardised partial AUC", ["部分 AUC の標準化", "部分 AUC 标准化", "부분 AUC 표준화", "Standardisierung der partiellen AUC", "standardisation de l'AUC partielle", "estandarización del AUC parcial", "padronização da AUC parcial"]],
  ["clm", "scale coefficients (zeta)", ["尺度の係数", "尺度系数", "척도 계수", "Skalenkoeffizienten", "coefficients d'échelle", "coeficientes de escala", "coeficientes de escala"]],
  ["lm", "rank of a matrix", ["ランク", "秩", "랭크", "Rang", "rang", "rango", "posto"]],
  ["weightSummary", "control group", ["対照群", "对照组", "대조군", "Kontrolle", "témoin", "control", "controle"]],
  ["cusum", "phase of a control chart", ["段階", "阶段", "단계", "Phase", "phase", "fase", "fase"]],
  ["coxme", "variances of the random effects (varCorr)", ["変量効果の分散・相関", "随机效应的方差与相关", "변량효과의 분산·상관", "Varianzen und Korrelationen der Zufallseffekte", "variances et corrélations des effets aléatoires", "varianzas y correlaciones de los efectos aleatorios", "variâncias e correlações dos efeitos aleatórios"]],
  ["coxme", "random effects by group (ranef)", ["群ごとの変量効果", "各组的随机效应", "집단별 변량효과", "Zufallseffekte je Gruppe", "effets aléatoires par groupe", "efectos aleatorios por grupo", "efeitos aleatórios por grupo"]],
  ["classIntervals", "closed on the left", ["左", "左", "왼쪽", "links", "gauche", "izquierda", "esquerda"]],
];

describe("format: words with several meanings", () => {
  for (const [name, what, words] of cases) {
    it(`${name}: ${what}`, () => {
      const r = results[name]();
      locales.forEach((locale, i) => expect(format(r, { locale, full: true }), locale.tag).toContain(words[i]!));
    });
  }

  it("the words of the other senses are gone", () => {
    const ja = (name: keyof typeof results): string => format(results[name](), { locale: localeJa(), full: true });
    expect(ja("spec")).not.toMatch(/度数|段階|仕様/);
    expect(ja("binomRight")).not.toMatch(/  右$/m);
    expect(ja("holtWinters")).not.toContain("度数");
    expect(ja("survreg")).not.toContain("距離");
    expect(ja("auc")).not.toContain("連続性補正");
    expect(ja("blandAltman")).not.toContain("最頻値");
    expect(ja("weightSummary")).not.toContain("制御");
    expect(ja("lm")).not.toContain("順位");
  });

  it("the English text names the same sense", () => {
    const en = (name: keyof typeof results): string => format(results[name](), { full: true });
    expect(en("binomRight")).toMatch(/^sides +right$/m);
    expect(en("holtWinters")).toMatch(/^frequency +4$/m);
    expect(en("survreg")).toMatch(/^distribution +weibull$/m);
    expect(en("auc")).toMatch(/^partial AUC standardised +yes$/m);
    expect(en("blandAltman")).toMatch(/^direction of differences +1$/m);
    expect(en("blandAltman")).toContain("BlandAltmanLeh approximation");
    expect(en("hclust")).toMatch(/^order +4, 3, 1, 2$/m);
    expect(en("spec")).toMatch(/^spectral density$/m);
    expect(en("clm")).toMatch(/^scale coefficients$/m);
    expect(en("cusum")).toContain("phase");
    expect(en("coxme")).toMatch(/^variances and correlations of random effects$/m);
    expect(en("coxme")).toMatch(/^random effects by group$/m);
  });

  it("the word 'package' as a value of the data is a package, not the approximation", () => {
    expect(format({ name: "package" }, { locale: localeJa() })).toContain("パッケージ");
  });

  // (the independent review of 1.49.0)
  it("how often the modes occur is a count, not a seasonal period", () => {
    const words = ["度数", "频数", "도수", "Häufigkeit", "effectif", "frecuencia", "frequência"];
    locales.forEach((locale, i) => expect(format(S.modes([1, 2, 2, 3, 3, 4]), { locale })).toMatch(new RegExp(`^${words[i]} +2$`, "m")));
    expect(format({ frequency: 5 }, { locale: localeJa() })).toMatch(/^度数 +5$/m);
  });

  it("a locale of the user's own with only the property's word keeps it", () => {
    const own: FormatLocale = { tag: "ja", labels: { frequency: "周期", dist: "分布の名前", mode: "向き" }, messages: {}, terms: {} };
    expect(format(results.holtWinters(), { locale: own, full: true })).toMatch(/^周期 +4$/m);
    expect(format(results.survreg(), { locale: own, full: true })).toMatch(/^分布の名前 +weibull$/m);
    expect(format(results.blandAltman(), { locale: own, full: true })).toMatch(/^向き +1$/m);
  });

  it("resolveText takes a label with its sense", () => {
    expect(resolveText({ label: "frequency", sense: "seasonalFrequency" }, localeJa())).toBe("季節周期");
    expect(resolveText({ label: "frequency" }, localeJa())).toBe("度数");
  });
});
