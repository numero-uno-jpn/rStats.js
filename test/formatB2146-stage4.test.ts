import { describe, expect, it } from "vitest";
import { format, localeJa, toBlocks, type FormatLocale } from "../src/entries/format.js";
import { rma } from "../src/models/metaAnalysis.js";
import { localeZh } from "../src/format/zh.js";
import { localeKo } from "../src/format/ko.js";
import { localeEs } from "../src/format/es.js";
import { localeDe } from "../src/format/de.js";
import { localeFr } from "../src/format/fr.js";
import { localePt } from "../src/format/pt.js";
import { metagen } from "../src/meta/metagen.js";
import { metaSubgroup, metacum, metainf, trimfill } from "../src/meta/metaextra.js";

const TE=[-0.3,-0.1,-0.5,0.1,-0.4];
const seTE=[0.2,0.15,0.25,0.3,0.18];
const studlab=["Smith 2001","Jones 2003","Smith 2001","Lee 2005","Garcia 2007"];
const TE2=[-0.8,-0.3,-0.4,-0.6,-0.5,-0.2,-0.7];
const seTE2=[0.2,0.25,0.18,0.22,0.2,0.3,0.19];
const filledLabels=["S1","S2","S3","S4","S5","S6","S7"];

describe("format 1.46.0 b2, stage 4", () => {
  it("translates meta, subgroup, influence, and trim-fill output in every non-English locale", () => {
    const m={...metagen(TE,seTE,{studlab}),sm:"OR"};
    const sg=metaSubgroup(m,["x","x","y","y","y"],rows=>metagen(rows.map(i=>TE[i]!),rows.map(i=>seTE[i]!)));
    const tf=trimfill({...metagen(TE2,seTE2,{studlab:filledLabels}),sm:"OR"});
    expect(tf.k0).toBe(2);
    const cases:Array<[FormatLocale,string,string,string,string,string,string,string,string,string]> = [
      [localeJa(),"研究ごとの推定値:","統合推定値:","異質性","群間 (共通効果)","共通効果モデル","変量効果モデル","除外: Smith 2001","追加: Smith 2001 (k=1)","右"],
      [localeZh(),"各研究的估计值：","合并估计值：","异质性","组间（共同效应）","共同效应模型","随机效应模型","排除：Smith 2001","加入：Smith 2001（k=1）","右"],
      [localeKo(),"연구별 추정값:","통합 추정값:","이질성","그룹 간 (공통 효과)","공통 효과 모형","무작위 효과 모형","제외: Smith 2001","추가: Smith 2001 (k=1)","오른쪽"],
      [localeEs(),"Estimaciones por estudio:","Estimaciones combinadas:","Heterogeneidad","Entre grupos (efecto común)","Modelo de efecto común","Modelo de efectos aleatorios","Se omite Smith 2001","Se añade Smith 2001 (k=1)","derecha"],
      [localeDe(),"Schätzungen je Studie:","Gepoolte Schätzungen:","Heterogenität","Zwischen Gruppen (gemeinsamer Effekt)","Common-Effect-Modell","Random-Effects-Modell","Ohne Studie Smith 2001","Studie Smith 2001 hinzugefügt (k=1)","rechts"],
      [localeFr(),"Estimations par étude :","Estimations combinées :","Hétérogénéité","Entre les groupes (effet commun)","Modèle à effet commun","Modèle à effets aléatoires","Sans l’étude Smith 2001","Ajout de Smith 2001 (k=1)","droite"],
      [localePt(),"Estimativas por estudo:","Estimativas combinadas:","Heterogeneidade","Entre grupos (efeito comum)","Modelo de efeito comum","Modelo de efeitos aleatórios","Excluindo Smith 2001","Adicionando Smith 2001 (k=1)","direita"],
    ];
    for(const [locale,studyTitle,pooledTitle,hetTitle,between,common,random,omit,add,side] of cases){
      const mText=format(m,{locale}),sgText=format(sg,{locale}),infText=format(metainf(m),{locale}),cumText=format(metacum(m),{locale}),tfText=format(tf,{locale});
      expect(mText).toContain(studyTitle);
      expect(mText).toContain(pooledTitle);
      expect(mText).toContain(hetTitle);
      expect(mText).toContain(locale.messages.metaMethods);
      expect(mText).toContain(locale.labels["w.common"]);
      expect(mText).toContain(locale.labels["w.random"]);
      expect(locale.messages.metaHeterogeneityTest).toBeTruthy();
      expect(mText).not.toContain("metaHeterogeneityTest");
      expect(mText).toContain(common);
      expect(mText).toContain(random);
      expect(sgText).toContain(between);
      expect(infText).toContain(omit);
      expect(cumText).toContain(add);
      expect(tfText).toContain(studyTitle);
      expect(tfText).toContain(pooledTitle);
      expect(tfText).toContain(side);
      expect(tfText).not.toContain("trimfillNote");
      expect(tfText).not.toContain("studyEstimates");
      expect(tfText).not.toContain("pooledEstimates");
    }
  });

  it("keeps meta and metafor heterogeneity messages separate", () => {
    const m = metagen(TE, seTE);
    const metafor = rma(TE, seTE.map(v => v * v));
    expect(JSON.stringify(toBlocks(m))).toContain('"msg":"metaHeterogeneityTest"');
    expect(JSON.stringify(toBlocks(metafor))).toContain('"msg":"heterogeneityTest"');
    const locales = [localeJa(), localeZh(), localeKo(), localeEs(), localeDe(), localeFr(), localePt()];
    for (const locale of locales) {
      expect(format(m, { locale })).not.toContain("metaHeterogeneityTest");
      expect(format(metafor, { locale })).not.toContain("heterogeneityTest");
    }
    expect(format(m)).toContain("Test of heterogeneity");
    expect(format(metafor)).toContain("Test for heterogeneity");
  });

  it("keeps the original trim-fill study labels and appends two filled labels", () => {
    const m={...metagen(TE2,seTE2,{studlab:filledLabels}),sm:"OR"};
    const tf=trimfill(m);
    expect(tf.k0).toBe(2);
    expect(tf.studlab.slice(0,7)).toEqual(filledLabels);
    expect(tf.studlab.slice(7)).toEqual(["Filled study 1","Filled study 2"]);
    expect(tf.studlab.length).toBe(tf.TE.length);
    const tables=toBlocks(tf).filter(b=>b.type==="table");
    expect(tables.some(b=>b.type==="table" && b.rowNames?.includes("S1"))).toBe(true);
  });
});
