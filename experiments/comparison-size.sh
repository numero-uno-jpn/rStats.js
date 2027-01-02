# Bundle sizes (docs/comparison.md), and the bundles that comparison-browser.mjs and comparison-webr.mjs load.
# In a folder with comparison-mixed.mjs (as mix.mjs) and: npm i jstat simple-statistics webr @stdlib/stats @numero-uno-jpn/rstats esbuild
b(){ [ -n "$2" ] && printf '%s' "$2" > "e_$1.mjs"; npx esbuild "${3:-e_$1.mjs}" --bundle --minify --format=esm --platform=browser --outfile="o_$1.js" --log-level=error; echo "$1 $(gzip -9c "o_$1.js" | wc -c)"; }
D='const x=[5.1,4.9,6.2,5.8,6.0,5.5],y=[4.1,4.5,5.0,4.8,4.3];'
b f_js "import {welchttest} from 'jstat';$D export const run=()=>welchttest(x,y)"
b f_std "import t from '@stdlib/stats/ttest2';$D export const run=()=>t(x,y).pValue"
b f_rs "import {tTest} from '@numero-uno-jpn/rstats';$D export const run=()=>tTest(x,y).pValue"
b tt 'export {tTest} from "@numero-uno-jpn/rstats"'
b mix '' mix.mjs; cp o_mix.js o_mixn.mjs
b jstat_all 'import {jStat} from "jstat"; console.log(jStat.normal.cdf(1.96,0,1))'
b jstat_ncdf 'import {normal} from "jstat"; console.log(normal.cdf(1.96,0,1))'
b ss_ncdf 'import {cumulativeStdNormalProbability as c} from "simple-statistics"; console.log(c(1.96))'
b rs_ncdf 'import {pnorm} from "@numero-uno-jpn/rstats"; console.log(pnorm(1.96))'
b rs_glm 'import {glm,glmSummary} from "@numero-uno-jpn/rstats"; console.log(glm,glmSummary)'
b rs_lmer 'import {lmer,lmerSummary} from "@numero-uno-jpn/rstats/mixed"; console.log(lmer,lmerSummary)'
b rs_cox 'import {coxph,survfit} from "@numero-uno-jpn/rstats"; console.log(coxph,survfit)'
