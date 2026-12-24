const x=[0,1,2,3,4,5,6,7],y=[9,9,2,3,7,5,6,8],w=[0,0,1,1,1,1,1,1];
for(const v of["now","released"]){const L=await import("/Users/umetaninaoyuki/repos/EMUYN/rstats-fuzz/lib/"+v+".mjs");
 // direct quadratic through few points: 3 positive neighbours at 1.07..1.37 of a window
 for(const [xx,yy,ww] of [[x,y,w],[[-.05,0,1.07,1.14,1.37,1.72,2.04,2.18],[2003,1997,2010,2009,2007,2012,2013,2011],[0,0,1,1,1,1,1,1]],[[0,1,1.1,1.3,2,3],[5,1,2,4,3,3],[0,1,1,1,1,1]]]){const f=L.loess(xx,yy,{surface:"direct",weights:ww,span:.75});console.log(v,f.fitted.map(u=>+u.toFixed(4)).join(" "),f.warnings)}}
