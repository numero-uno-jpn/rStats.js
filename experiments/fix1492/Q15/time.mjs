// Times of lmer, old and new bundle, and whether the numbers are the same bits
import {rng,norm} from './crit.mjs';
const [o,w,mode='1']=process.argv.slice(2);const O=await import(o),W=await import(w);
for(const [n,q,rep] of [[30,6,400],[100,10,200],[100,30,200],[1000,50,30],[1000,200,30],[10000,100,5],[10000,2000,5]]){const r=rng(n+q),d={y:[],x:[],z:[],id:[]},b=Array.from({length:q},()=>[norm(r),.4*norm(r)]);
 const mk=()=>{d.y=[];d.x=[];d.z=[];d.id=[];for(let i=0;i<n;i++){const g=Math.floor(i*q/n),x=norm(r);d.id.push(g);d.x.push(x);d.z.push(norm(r));d.y.push(1+x*(.3+b[g][1])+b[g][0]+norm(r))}};
 const f=`y ~ x + z + (${mode} | id)`;const t=[0,0];let same=0;for(let k=0;k<rep;k++){mk();const d1={...d};const res=[];for(const j of k%2?[0,1]:[1,0]){const L=[O,W][j];const t0=performance.now();res[j]=L.lmer(f,d1);t[j]+=performance.now()-t0}
  same+=JSON.stringify(res[0].theta)===JSON.stringify(res[1].theta)&&res[0].logLik===res[1].logLik}
 console.log(mode,{n,q,same:same+'/'+rep,old_ms:+(t[0]/rep).toFixed(2),new_ms:+(t[1]/rep).toFixed(2)})}
