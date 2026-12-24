import {L,gen,tr} from './ord-lib.mjs';import {rng} from './rng.mjs';import fs from 'fs';
// rebuild the data of a seed of clm2.mjs by evaluating its header
const src=fs.readFileSync('clm2.mjs','utf8');const line=src.split('\n');const i0=line.findIndex(l=>l.startsWith('for(let seed'));const body=[line[i0].replace(/^for\(.*?seed\+\+\)\{/,''),line[i0+1],line[i0+2],line[i0+3],line[i0+4],line[i0+5]].join('\n').replace(/\)continue;/g,')return null;');
export const get=new Function('seed','rng','gen',body.replace(/const X=.*$/s,'')+`;const opt={link,threshold:thr,...(sc?{scale:sc}:{}),...(nom?{nominal:nom}:{}),...(w?{weights:'w'}:{})};return {f,opt,d,w,of,o,s,oC,loc,D:(o,s)=>({x:d.u.map(v=>o+s*v),y:d.y,g:d.g,of,...(w?{w}:{})})}`);
export const G=seed=>get(seed,rng,gen);export{L,tr};
