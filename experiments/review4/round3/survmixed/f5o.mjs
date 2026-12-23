import fs from 'fs';import * as D from '../lib/old.mjs';import * as M from '../lib/mid.mjs';
const src=fs.readFileSync(new URL('./f5.mjs',import.meta.url),'utf8');const d=new Function('return '+src.match(/const d=(\{.*\});/)[1])();
const X=process.argv[2]==='mid'?M:D;const T=performance.now();const c=X.confintLmer(X.lmer('y~x+(x|g)',d,{REML:false}),{parm:'(Intercept)'});console.log(process.argv[2],c.lower,c.upper,c.warnings,Math.round(performance.now()-T)+'ms');
