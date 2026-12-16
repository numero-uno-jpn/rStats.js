import { describe, expect, it } from "vitest";
import { format, localeJa } from "../src/entries/format.js";
import type { FormatLocale } from "../src/format/locale.js";
import { localeZh } from "../src/format/zh.js";
import { localeKo } from "../src/format/ko.js";
import { localeEs } from "../src/format/es.js";
import { localeDe } from "../src/format/de.js";
import { localeFr } from "../src/format/fr.js";
import { localePt } from "../src/format/pt.js";
import { metagen } from "../src/meta/metagen.js";
import { metaSubgroup, metacum, metainf, trimfill } from "../src/meta/metaextra.js";

describe("format 1.46.0 b2, stage 4", () => {
  it("has translated meta headings and side labels in every shipped locale", () => {
    const m=metagen([-2,0.1,0.2,0.3,0.4],[0.1,0.1,0.1,0.1,0.1],{studlab:["A","B","C","D","E"]});
    const tf=trimfill(m,{side:"right"});
    expect(format(metainf(m),{locale:localeJa()})).toContain("除外: A");
    const locales: Array<[FormatLocale,string,string,string]> = [
      [localeJa(),"研究ごとの推定値:","統合推定値:","右"],
      [localeZh(),"各研究的估计值：","合并估计值：","右"],
      [localeKo(),"연구별 추정값:","통합 추정값:","오른쪽"],
      [localeEs(),"Estimaciones por estudio:","Estimaciones combinadas:","derecha"],
      [localeDe(),"Schätzungen je Studie:","Gepoolte Schätzungen:","rechts"],
      [localeFr(),"Estimations par étude :","Estimations combinées :","droite"],
      [localePt(),"Estimativas por estudo:","Estimativas combinadas:","direita"],
    ];
    for(const [locale,studyTitle,pooledTitle,sideTitle] of locales){
      const s=format(tf,{locale});
      expect(s).toContain(studyTitle);
      expect(s).toContain(pooledTitle);
      expect(s).toContain(sideTitle);
      expect(s).not.toContain("trimfillNote");
      expect(s).not.toContain("studyEstimates");
      expect(s).not.toContain("pooledEstimates");
    }
  });

  it("localizes pooled model, subgroup test, and leave-one-out row names", () => {
    const te=[-0.3,-0.2,-0.1,0.1,0.2], se=[0.1,0.12,0.11,0.1,0.13];
    const m=metagen(te,se,{studlab:["A","B","C","D","E"]});
    const sg=metaSubgroup(m,["x","x","y","y","y"],rows=>metagen(rows.map(i=>te[i]!),rows.map(i=>se[i]!)));
    const cases:Array<[FormatLocale,string,string,string,string,string]> = [
      [localeJa(),"共通効果モデル","変量効果モデル","群間 (共通効果)","除外: A","追加: A (k=1)"],
      [localeZh(),"共同效应模型","随机效应模型","组间（共同效应）","排除：A","加入：A（k=1）"],
      [localeKo(),"공통 효과 모형","무작위 효과 모형","그룹 간 (공통 효과)","제외: A","추가: A (k=1)"],
      [localeEs(),"Modelo de efecto común","Modelo de efectos aleatorios","Entre grupos (efecto común)","Se omite A","Se añade A (k=1)"],
      [localeDe(),"Common-Effect-Modell","Random-Effects-Modell","Zwischen Gruppen (gemeinsamer Effekt)","Ohne Studie A","Studie A hinzugefügt (k=1)"],
      [localeFr(),"Modèle à effet commun","Modèle à effets aléatoires","Entre les groupes (effet commun)","Sans l’étude A","Ajout de A (k=1)"],
      [localePt(),"Modelo de efeito comum","Modelo de efeitos aleatórios","Entre grupos (efeito comum)","Excluindo A","Adicionando A (k=1)"],
    ];
    for(const [locale,pooled,random,between,omit,add] of cases){
      expect(format(m,{locale})).toContain(pooled);
      expect(format(m,{locale})).toContain(random);
      expect(format(sg,{locale})).toContain(between);
      expect(format(metainf(m),{locale})).toContain(omit);
      expect(format(metacum(m),{locale})).toContain(add);
    }
  });

  it("keeps the original study labels and adds unique labels for filled studies", () => {
    const m=metagen([-2,0.1,0.2,0.3,0.4],[0.1,0.1,0.1,0.1,0.1],{studlab:["A","B","C","D","E"]});
    const tf=trimfill(m,{side:"right"});
    expect(tf.k0).toBeGreaterThan(0);
    expect(tf.studlab.slice(0,5)).toEqual(["A","B","C","D","E"]);
    expect(tf.studlab.slice(5)).toEqual(Array.from({length:tf.k0},(_,i)=>`Filled study ${i+1}`));
  });
});
