const L=await import("/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/lib/now.mjs");
const x=[1,1,1,1,1,...Array(19).fill(2),3,3,3,3],y=[2,2,2,2,2,...Array.from({length:19},(_,i)=>4+i%3),9,10,9,10];
for(const surface of["interpolate","direct"]){const f=L.loess(x,y,{surface});console.log(surface,f.fitted[0],f.fitted[6],f.fitted[25],L.predictLoess(f,[1.5,2.25,2.5,2.75]))}
