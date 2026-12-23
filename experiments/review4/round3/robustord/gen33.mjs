import fs from "fs";import {N,M,O,rng,run} from "./h.mjs";
let src=fs.readFileSync("far2.mjs","utf8");const a=src.indexOf("const r=rng(s+300)"),b=src.indexOf("const lab=");export const gen=new Function("rng","s",src.slice(a,b)+";return {X,z,g,h,w,y,f,o}");


