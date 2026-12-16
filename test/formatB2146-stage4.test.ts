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
import { trimfill } from "../src/meta/metaextra.js";

describe("format 1.46.0 b2, stage 4", () => {
  it("has translated meta headings and side labels in every shipped locale", () => {
    const m=metagen([-0.3,-0.2,-0.1,0.1,0.2],[0.1,0.12,0.11,0.1,0.13],{studlab:["A","B","C","D","E"]});
    const tf=trimfill(m,{side:"left"});
    const locales: Array<[FormatLocale,string,string,string]> = [
      [localeJa(),"研究ごとの推定値:","統合推定値:","左"],
      [localeZh(),"各研究的估计值：","合并估计值：","左"],
      [localeKo(),"연구별 추정값:","통합 추정값:","왼쪽"],
      [localeEs(),"Estimaciones por estudio:","Estimaciones combinadas:","izquierda"],
      [localeDe(),"Schätzungen je Studie:","Gepoolte Schätzungen:","links"],
      [localeFr(),"Estimations par étude :","Estimations combinées :","gauche"],
      [localePt(),"Estimativas por estudo:","Estimativas combinadas:","esquerda"],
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

  it("keeps the original study labels and adds unique labels for filled studies", () => {
    const m=metagen([-0.3,-0.2,-0.1,0.1,0.2],[0.1,0.12,0.11,0.1,0.13],{studlab:["A","B","C","D","E"]});
    const tf=trimfill(m,{side:"left"});
    expect(tf.studlab.slice(0,5)).toEqual(["A","B","C","D","E"]);
    expect(tf.studlab.slice(5)).toEqual(Array.from({length:tf.k0},(_,i)=>`Filled study ${i+1}`));
  });
});
