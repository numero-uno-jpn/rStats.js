// 1.34.1: regression tests of the meta-analysis errors found by the random inputs of 1.35.0's check
// (briefs/check-1.35/meta-done.ja.md, BUG-meta-1 to 25; experiments/check135-fixmeta-log.md). R's values are those of
// experiments/check135-fixmeta-oracle.R (experiments/check135-fixmeta-oracle.json); the inputs are the cases of
// experiments/fuzz135-meta.R that it names, copied here.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import {
  confintRma,
  escalc,
  genqInterval,
  metabias,
  metabin,
  metacor,
  metagen,
  metainf,
  metamean,
  metaprop,
  metarate,
  predictRma,
  regtest,
  rma,
  rmaMh,
  rmaPeto,
  type EscalcMeasure,
  type MetaResult,
  type RmaResult,
} from "../src/entries/tests.js";
import { qchisq } from "../src/distributions/chisq.js";
import { compareCall, type CompareOptions, type Fields, type RCall } from "./helpers/degenerate.js";
import { noteTime } from "./helpers/timing.js";

const R = JSON.parse(readFileSync(new URL("../experiments/check135-fixmeta-oracle.json", import.meta.url), "utf8")) as Record<string, RCall>;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = Record<string, any>;
/** The inputs of the cases of experiments/fuzz135-meta.json (R's option names) */
const CASES: Record<number, { fn: string; input: Any; opts: Any }> = {
  444: { fn: "rma", input: {"yi":[-0.01154,-0.005755],"vi":[0.0001852,0.00041],"mods":"none"}, opts: {"method":"HE","test":"knha"} },
  492: { fn: "rma", input: {"yi":[-0.02494,0.07108,0.2808,0.3694],"vi":[0.02495,0.03676,0.03398,0.0406],"mods":"matrix","x":[0.6,0.02,0.71,0.65],"x2":[0.15,0.33,0.7,0.59]}, opts: {"method":"ML","test":"t","level":80} },
  321: { fn: "rma", input: {"yi":[0.0007758,-0.00001456,0.0005596,0.0001256,0.00004182,0.0003808,0.0003104,0.0002946,0.0003972,0.0005268,0.0001366,0.0007337,0.0001026,0.0004523,0.0003592],"vi":[2.096e-7,4.338e-8,1.065e-7,3.572e-8,5.077e-8,7.774e-9,3.594e-8,1.929e-7,1.038e-8,9.886e-8,1.678e-8,2.096e-7,3.476e-8,6.219e-9,1.793e-7],"mods":"formula","x":[-0.11,-1.1,-0.69,-0.35,-0.05,0.88,-0.18,0.63,0.02,-0.32,-0.27,1.1,0.61,-0.53,-1.26],"g":["b","b","b","b","a","a","b","c","b","b","a","b","a","c","a"]}, opts: {"method":"EE","level":80} },
  676: { fn: "rma", input: {"yi":[0.1787,0.3892,0.2629,0.4243],"vi":[0.04953,0.3631,0.156,0.1396],"mods":"formula","x":[2.62,0.01,0.8,-0.1],"g":["a","a","c","b"]}, opts: {"method":"EE","test":"z","level":90,"control":{"threshold":1e-12,"tol":1e-12,"maxiter":1000}} },
  411: { fn: "rma", input: {"yi":[0.4124,0.001633,0.7324],"vi":[0.06409,0.01074,0.01613],"mods":"vector","x":[0.28,1.43,2.04]}, opts: {"method":"SJ","test":"z","level":95} },
  453: { fn: "rma", input: {"yi":[-337.2,-1847,-1080,489.9],"vi":[56090,2100000,7016000,151.1],"mods":"formula","x":[-0.4,1.59,1.26,-0.75],"g":["c","a","c","c"]}, opts: {"method":"HSk","test":"t","level":95} },
  322: { fn: "rma", input: {"yi":[0.4741,-0.02299],"vi":[0.01185,0.1534],"mods":"vector","x":[0.39,0.35]}, opts: {"level":95} },
  512: { fn: "rma", input: {"yi":[0.0002567,0.00009758],"vi":[1.199e-8,3.26e-7],"mods":"formula","x":[0.08,-1.35],"g":["a","c"]}, opts: {"method":"EE","level":80} },
  743: { fn: "confint.rma", input: {"yi":[0.03184,-1.017,-0.8092,2.606,-1.689,-1.601,-0.9069,-1.769,-0.8197,-1.034],"vi":[4.183,0.007554,0.02186,4.417,0.2743,0.3981,0.0001478,0.8289,0.002937,0.005311],"mods":"vector","x":[-0.82,-0.24,0.96,-2.63,1.41,2.06,-0.76,-3.34,0.55,0.28],"fit":{"method":"PM","test":"knha","level":99,"control":{"threshold":1e-12,"tol":1e-12,"maxiter":1000}}}, opts: {"type":"PL","level":90} },
  807: { fn: "confint.rma", input: {"yi":[0.002946,0.1428,0.4507,0.03967],"vi":[0.1451,0.002045,0.04437,0.001147],"mods":"matrix","x":[-1.28,-0.58,0.16,-0.5],"x2":[0.88,0.55,0.2,0.25],"fit":{"method":"HE","test":"knha","control":{"threshold":1e-12,"tol":1e-12,"maxiter":1000}}}, opts: {"type":"PL"} },
  895: { fn: "confint.rma", input: {"yi":[0.4258,0.3145,1.323,0.4024,0.3171],"vi":[0.0927,0.0001302,5.118,0.0841,0.001881],"mods":"none","fit":{"method":"ML","level":95}}, opts: {"type":"QP","level":80} },
  907: { fn: "predict.rma", input: {"yi":[0.3244,-0.6321,1.668],"vi":[0.01014,0.3783,0.2431],"mods":"vector","x":[1.04,0.45,0.69],"fit":{"test":"z"}}, opts: {"predtype":"Riley"} },
  1110: { fn: "regtest", input: {"yi":[-0.0009816,-0.001003,-0.0009933,-0.001096,-0.001127,-0.0009956],"vi":[5.115e-9,2.505e-9,1.531e-9,3.088e-9,1.463e-10,4.44e-9],"ni":[10,10,200,29,53,44],"fitMethod":null}, opts: {"model":"lm","predictor":"vi"} },
  40: { fn: "escalc", input: {"ai":[10,3,10,4,0,1,3,1,1,7,2,0],"bi":[149,125,174,146,60,122,153,143,51,133,13,138],"ci":[3,1,3,4,1,3,1,3,0,5,0,2],"di":[156,127,181,146,59,120,155,141,52,135,15,136]}, opts: {"measure":"RR","add":0.5,"to":"none"} },
  118: { fn: "escalc", input: {"m1i":[0.02057,0.02163,0.01863,0.02125,0.019260000000000003,0.020739999999999998,0.022,0.02082,0.020190000000000003,0.02088,0.01989,0.020800000000000003,0.01927,0.0225,0.021050000000000003,0.02078,0.021230000000000002,0.02238,0.02164,0.02034,0.020980000000000002,0.02101,0.02038,0.01871,0.02125,0.01973,0.02109,0.019760000000000003,0.0209,0.019170000000000003],"sd1i":[0.00192,0.00067,0.0029,0.0010500000000000002,0.00234,0.00075,0.00227,0.00079,0.0016899999999999999,0.00132,0.00073,0.0022400000000000002,0.0013100000000000002,0.00235,0.00232,0.00163,0.00074,0.0014,0.00222,0.0011,0.00109,0.00298,0.00271,0.00206,0.00276,0.00149,0.0015500000000000002,0.00175,0.00091,0.00296],"n1i":[6,200,2,4,2,6,5,5,3,10,3,10,50,10,200,20,200,5,200,6,50,5,10,3,50,200,2,20,50,200],"m2i":[0.019559999999999998,0.02086,0.01797,0.01983,0.018510000000000002,0.020239999999999998,0.02076,0.02045,0.01907,0.02004,0.01905,0.01939,0.018850000000000002,0.02112,0.02022,0.019670000000000003,0.0195,0.02088,0.020390000000000002,0.01955,0.019899999999999998,0.02002,0.01897,0.01784,0.02027,0.019260000000000003,0.02025,0.018920000000000003,0.02027,0.01871],"sd2i":[0.00235,0.002,0.00057,0.0024900000000000005,0.00122,0.0011200000000000001,0.00192,0.00195,0.00132,0.00102,0.00259,0.0012,0.00176,0.0019,0.0011,0.00261,0.00087,0.00071,0.00143,0.00254,0.0028799999999999997,0.00284,0.00176,0.00133,0.00093,0.00067,0.00057,0.0018000000000000002,0.00096,0.00063],"n2i":[6,5,200,20,3,2,4,20,3,200,5,2,5,20,50,3,3,10,20,2,20,50,20,50,200,20,10,4,5,200]}, opts: {"measure":"SMD"} },
  1243: { fn: "rma.mh", input: {"x1i":[21,22,1,17,5,24,16,10,1,10,12,13,21,23,3,6,6,6,18,2,5,18,3,10,5,18,19,16,16,9,0,12,13,18,5,5,3,20,17,27],"t1i":[4360.6,4795.9,428.6,3861.7,1982.3,4590.8,2891.9,3757.3,1385.7,1489.1,3751,3064.3,4817.2,3624.9,455.5,1477.9,2367.6,2250.7,3828.6,1035.4,1118.3,4020.7,1569.3,1929.2,1573.7,4107.8,4732.9,3512,4055.2,2416,474.5,4326.3,4474.7,4404,798.2,2612.9,1700.7,3575.4,3141.9,4742.6],"x2i":[0,1,2,0,1,1,0,1,0,0,0,0,2,2,0,0,2,0,2,1,0,2,2,1,2,3,0,0,1,1,0,1,2,0,1,1,0,1,0,0],"t2i":[218,479.1,207.9,324.1,136.7,385.8,34,421.3,248.6,55.6,21.1,195.7,354.3,397.6,212.2,469.1,189.5,137.5,478,251.5,208,241.7,456,224.6,467.4,409.4,18.3,164.6,470.6,472.2,90.9,301.5,116.4,71.9,64.3,95,262.3,445.7,393.8,471.5]}, opts: {"measure":"IRD","add":0,"to":"all","drop00":false,"level":80} },
  1304: { fn: "rma.mh", input: {"x1i":[1,4,1,0,0,1,2,1,0,1,0,0,1,0,1,1,3,0,1,0],"t1i":[36.6,40.8,41.2,5.9,8.4,21.2,38.2,15.7,7.4,36.8,19.9,5.8,16.4,40.5,14.3,20.9,33.8,18.4,37.1,46.2],"x2i":[1,0,0,1,0,0,2,2,0,0,0,0,0,0,0,0,0,1,0,0],"t2i":[12,19.5,47.4,17.5,41.6,8.7,23.7,43,9.8,15.5,11.8,10.9,25.8,12.3,26.6,8.9,6.2,16.5,24.1,35.8]}, opts: {"measure":"IRR","add":0,"drop00":[true,true],"level":99} },
  1404: { fn: "rma.peto", input: {"ai":[135,65,20,52,151,59],"bi":[2,2,0,0,6,0],"ci":[135,64,20,50,146,59],"di":[2,3,0,2,11,0]}, opts: {"add":0,"drop00":false} },
  1407: { fn: "rma.peto", input: {"ai":[0,0],"bi":[6,7],"ci":[0,2],"di":[6,5]}, opts: {"drop00":[false,true]} },
  2322: { fn: "metacor", input: {"cor":[0.365,0.99,0.699,0.395,0.652,0.67,0.562,0.59,0.496,0.348,0.581,0.294,0.194,0.317,0.671,0.147,0.596,0.553,0.654,0.499,0.591,0.242,0.33,0.451,0.502,0.792,0.438,0.658,0.156,0.28,0.436,0.748,0.347,0.364,0.667,0.435,0.665,0.359,0.483,0.561],"n":[4,1000,20,8,20,20,8,20,8,100,5,5,100,8,5,4,100,4,100,1000,5,20,1000,4,8,8,20,4,8,5,5,8,100,100,4,20,8,100,100,1000]}, opts: {"sm":"COR","method.random.ci":"classic","method.tau.ci":"QP","level":0.8,"level.ma":0.95,"level.predict":0.95,"level.hetstat":0.95} },
  1702: { fn: "metabin", input: {"e1":[2,2,1,3,4,0,0,2,4,1,5,2],"n1":[58,135,116,96,97,61,90,175,187,92,82,19],"e2":[2,2,3,3,2,1,0,3,5,3,0,0],"n2":[58,135,116,96,97,61,90,175,187,92,82,19]}, opts: {"sm":"OR","method":"Inverse","incr":0.1,"allstudies":true,"MH.exact":true,"Q.Cochrane":true,"method.tau":"REML","method.random.ci":"classic","method.tau.ci":"QP","level":0.8,"level.ma":0.8,"level.hetstat":0.95,"prediction":false} },
  1727: { fn: "metabin", input: {"e1":[26,6,11,6,43,21,17,18,63,3],"n1":[101,50,39,133,180,118,104,104,187,80],"e2":[56,18,17,15,36,5,24,25,62,16],"n2":[143,74,43,136,126,28,118,87,132,124]}, opts: {"sm":"RR","incr":0.1,"method.incr":"all","MH.exact":true,"method.tau":"DL","method.random.ci":"HK","level.ma":0.8,"level.predict":0.9,"level.hetstat":0.99,"prediction":true} },
  2485: { fn: "metabias", input: {"TE":[0.2045,-0.907,1.344,1.118,-0.3834,2.239,-1.065,0.9917,0.4963,0.6002,0.7668,0.9215,0.1709,0.1826,0.19],"seTE":[0.19590814173994914,0.18539147768977945,0.1594992162990151,0.1942421169571625,0.20849460424672867,0.15604486534327236,0.2071231517720798,0.21908902300206645,0.221201265819163,0.19768662069042506,0.21426618958669144,0.2075090359478353,0.20600970850908945,0.17725687574816384,0.19788885769542458],"methodTau":"DL"}, opts: {"method.bias":"Thompson"} },
  2491: { fn: "metabias", input: {"TE":[-0.03785,0.019,-0.06002,0.05344,-0.0254,0.002716,-0.01675,0.03598,0.005415,0.03046,-0.05207,-0.04195,-0.01463,-0.01896,-0.08025,-0.0006123,0.01941,0.00854,0.001114,0.02864,-0.0182,0.002417,0.007161,0.02189,-0.02021,-0.01038,-0.04699,0.03023,0.06705,-0.00788,0.07355,-0.0207,0.01623,-0.04043,0.02976,0.02192,0.05191,-0.02208,0.02363,-0.02774],"seTE":[0.15956190021430555,0.22358443595205815,0.22117866081518806,0.1985698869416005,0.21536016344718908,0.1676305461424021,0.17406895185529211,0.18742998692845284,0.2104043725781382,0.19511535049810919,0.21438283513378584,0.20839865642561134,0.21234406043023665,0.16232683080747926,0.20625227271475097,0.1506983742447144,0.19503845774615836,0.14265342617687105,0.20297783130184438,0.17874562931719476,0.1925876423865249,0.19862024066041203,0.1515255753990065,0.18512158166999332,0.20114671262538694,0.16440802900101928,0.15940514420808383,0.16941074346097415,0.19748417658131498,0.176351920885484,0.1728293956478469,0.21354156504062624,0.1953714411064217,0.20203960007879643,0.16941074346097415,0.17835358140502813,0.20007498594277098,0.18949934036824506,0.21563858652847825,0.19639246421387965],"methodTau":"REML"}, opts: {"method.bias":"Begg"} },
  1564: { fn: "metagen", input: {"TE":[-0.9498,-0.9883,-0.6884,0.117,-0.8696,-2.549,-1.413,-1.671,-1.441,-0.9655,-0.8942,-1.117,-0.9376,-0.6226,-1.534,-0.6798,1.212,0.585,-1.767,-2.538],"seTE":[0.6938299503480662,0.05541660400998964,0.03414674215792775,1.7700282483621554,0.24754797514825283,0.9021086409075129,0.8663140308225418,0.21477895613863104,0.3675595189897821,0.2057668583615933,0.5459853477887479,0.012593649193144933,0.021895204954510018,0.5359104402789705,0.4990991885387112,0.14832396974191325,1.7612495564229391,1.1597413504743201,0.471380949975707,1.790809872655386]}, opts: {"method.random.ci":"classic","method.tau.ci":"BJ","level":0.8,"level.ma":0.9,"level.predict":0.8,"level.hetstat":0.9,"prediction":false} },
  2755: { fn: "metainf", input: {"TE":[-1.411,-0.5376,0.6327,0.8976,0.8644,0.07555,0.2128,0.5232,0.609,-0.3736,0.2758,0.01345,-0.1318,0.1596,-1.243,0.06292,0.52,0.3849,0.8712,0.165,0.008356,-0.2812,0.3169,-0.9074,0.2837,0.6231,0.5433,0.6774,-0.2383,0.4909,-0.5892,0.1221,0.7912,0.2712,-0.1645,0.08258,-0.0156,-0.3861,-0.2743,0.413],"seTE":[1.1708970919769166,1.2037441588643327,0.19962464777677127,0.2609406062689362,1.5604486534327235,0.6837397165588672,0.03638681079732051,0.07733692520394123,0.17919263377717287,0.7615773105863908,2.8146047679914137,0.014896308267486948,2.2739832892965595,0.3888444419044716,1.3011533345459327,0.07426977851050856,0.3402939905434711,0.024791127445116325,0.07562407024221851,0.09054832963671941,0.023432882878553375,0.6121274377121156,0.08941476388158726,1.4808781178746615,0.020743673734418405,0.03514256678161116,0.010019980039900279,0.13126309458488322,0.021526727572949864,0.7682447526667526,0.9910095862301231,0.01805547008526779,0.11949895397031725,0.06872408602520662,0.030394078370630028,0.052459508194416006,0.10029955134495866,0.3641428291206625,0.01761249556422939,0.5257375771237967],"methodTau":"DL"}, opts: {"pooled":"random"} },
  1594: { fn: "metagen", input: {"TE":[-0.1349,-0.5258],"seTE":[0.016437761404765553,0.8910667763978186]}, opts: {"method.tau":"ML","method.random.ci":"classic","method.tau.ci":"BJ","level.ma":0.99,"level.predict":0.9,"level.hetstat":0.99} },
};
const camel = (o: Any = {}): Any => {
  const out: Any = {};
  for (const [k, v] of Object.entries(o)) out[k.replace(/\.(\w)/g, (_, c: string) => c.toUpperCase())] = v && typeof v === "object" && !Array.isArray(v) ? camel(v) : v;
  return out;
};
const flat = (v: unknown): unknown => (Array.isArray(v) && v.length === 1 ? v[0] : v);
/** The rma fit of a case, as test/fuzz135-meta.test.ts (R's tol of control is uniroot's absolute one: left out) */
function fitRma(i: Any, o: Any): RmaResult {
  const opts: Any = camel(o);
  if (opts.control !== undefined) opts.control = { threshold: flat(opts.control.threshold), maxiter: flat(opts.control.maxiter) };
  for (const k of ["level"]) if (opts[k] !== undefined) opts[k] = flat(opts[k]);
  if (i.mods === "vector") opts.mods = i.x;
  else if (i.mods === "matrix") opts.mods = (i.x as number[]).map((v, j) => [v, i.x2[j]]);
  else if (i.mods === "formula") { opts.mods = "~ x + g"; opts.data = { x: i.x, g: i.g }; }
  return rma(i.yi, i.vi, opts);
}
const rmaFields = (f: RmaResult): Fields => ({
  tau2: f.tau2, "se.tau2": f["se.tau2"], QE: f.QE, QEp: f.QEp, QM: f.QM, QMp: f.QMp, I2: f.I2, H2: f.H2, R2: f.R2, k: f.k, p: f.p,
  beta: f.beta.rows.map((r) => r[0]!), se: f.se, zval: f.zval, pval: f.pval, "ci.lb": f["ci.lb"], "ci.ub": f["ci.ub"], warnings: f.warnings,
});
const META = ["TE", "seTE", "k", "TE.common", "seTE.common", "statistic.common", "pval.common", "TE.random", "seTE.random", "statistic.random", "pval.random", "tau2", "lower.tau2", "upper.tau2", "tau", "lower.tau", "upper.tau", "I2", "H2"] as const;
// (meta's I2 is a proportion, H its square root; R's H2 was not recorded by mv but H is not compared: only the fields R gave)
const metaFields = (m: MetaResult): Fields => {
  const out: Fields = { warnings: m.warnings };
  for (const f of META) if (f !== "H2") out[f] = (m as unknown as Record<string, unknown>)[f];
  return out;
};
const expectR = (name: string, call: () => Fields, options: CompareOptions = {}): void => {
  expect(compareCall(R[name]!, call, { tol: 1e-8, ...options }), name).toEqual([]);
};
const metaOpts = (o: Any): Any => { const { prediction: _p, MHExact, ...rest } = camel(o); void _p; return { ...rest, ...(MHExact !== undefined ? { MHexact: MHExact } : {}) }; };

describe("rma (BUG-meta-1 to 6)", () => {
  it("knha does not truncate s2 at 1 (BUG-meta-1)", () => {
    const c = CASES[444]!;
    expectR("rma444", () => rmaFields(fitRma(c.input, c.opts)));
  });
  it("QM is the F statistic with the t test and more than one coefficient (BUG-meta-2)", () => {
    const c = CASES[492]!;
    expectR("rma492", () => rmaFields(fitRma(c.input, c.opts)));
  });
  it("H2 of an equal-effects model is QE / (k - p), and I2 0, H2 1 with k = p (BUG-meta-3)", () => {
    // (R2 of equal-effects models with moderators: NEW-meta-3, unresolved)
    const c = CASES[321]!;
    expectR("rma321", () => rmaFields(fitRma(c.input, c.opts)), { skip: ["R2"] });
    const d = CASES[676]!;
    expectR("rma676", () => rmaFields(fitRma(d.input, d.opts)), { skip: ["R2"] });
  });
  it("SJ with moderators starts from the variance about the unweighted mean (BUG-meta-4)", () => {
    const c = CASES[411]!;
    expectR("rma411", () => rmaFields(fitRma(c.input, c.opts)));
  });
  it("HSk with moderators has the correction k / (k - p) (BUG-meta-5)", () => {
    const c = CASES[453]!;
    // (QE to 2e-8 here, a design with a factor and four studies; tau2 = (k / (k - p) QE - k) / sum w magnifies it)
    expectR("rma453", () => rmaFields(fitRma(c.input, c.opts)), { tol: 1e-6 });
  });
  it("k = p: an error for random effects, and redundant columns dropped before the check (BUG-meta-6)", () => {
    const c = CASES[322]!;
    expect(() => fitRma(c.input, c.opts)).toThrow("Number of parameters to be estimated is larger than the number of observations.");
    expectR("rma322", () => rmaFields(fitRma(c.input, c.opts)));
    const d = CASES[512]!;
    expectR("rma512", () => rmaFields(fitRma(d.input, d.opts)), { skip: ["R2"] });
    // one study without moderators fits (tau2 0), as metafor
    expect(rma([0.3], [0.04]).tau2).toBe(0);
  });
});

describe("confint, predict and regtest (BUG-meta-11 to 13, D1030)", () => {
  const ci = (id: number): Fields => {
    const c = CASES[id]!;
    const r = confintRma(fitRma(c.input, c.input.fit), camel(c.opts));
    return { random: r.random.rows.flatMap((x) => [x.estimate, x["ci.lb"], x["ci.ub"]]), "ci.null": r["ci.null"], "lb.sign": r["lb.sign"], "ub.sign": r["ub.sign"], warnings: r.warnings };
  };
  it("the profile likelihood interval of a fit by another estimator uses the ML likelihood (BUG-meta-11)", () => {
    // (R's uniroot stops at the control's tol 1e-12, absolute: the bounds near 1e-6 relative)
    expectR("confint743", () => ci(743), { tol: 1e-6 });
    expectR("confint807", () => ci(807), { tol: 1e-6 });
  });
  it("an empty Q-profile set is [0, 0] with ci.null and the signs \"<\" (D1030)", () => {
    expectR("confint895", () => ci(895));
  });
  it("Riley's prediction interval with k - p - 1 = 0 takes the t quantile on 1 df (BUG-meta-12)", () => {
    const c = CASES[907]!;
    expectR("predict907", () => {
      const p = predictRma(fitRma(c.input, c.input.fit), { predtype: "riley" });
      return { pred: p.pred, se: p.se, "pi.lb": p["pi.lb"], "pi.ub": p["pi.ub"], warnings: p.warnings };
    });
  });
  it("regtest(model = \"lm\", predictor = \"vi\") at variances near 1e-9 (BUG-meta-13)", () => {
    const c = CASES[1110]!;
    expectR("regtest1110", () => {
      const r = regtest(c.input.yi, c.input.vi, { ...camel(c.opts), ni: c.input.ni });
      return { zval: r.zval, pval: r.pval, est: r.est, "ci.lb": r["ci.lb"], "ci.ub": r["ci.ub"], warnings: r.warnings };
    });
  });
});

describe("escalc, rma.mh and rma.peto (BUG-meta-7, 8, 14, 15)", () => {
  const esc = (id: number): Fields => {
    const c = CASES[id]!;
    const { measure, ...rest } = camel(c.opts);
    const data: Any = {};
    for (const [k, v] of Object.entries(c.input)) if (k !== "scale") data[k] = v;
    const e = escalc(measure as EscalcMeasure, { ...data, ...rest, ...(rest.add !== undefined ? { add: flat(rest.add) as number } : {}) });
    return { yi: e.yi, vi: e.vi, warnings: e.warnings };
  };
  it("+-Inf of 2 x 2 tables recoded to NA with R's warning (BUG-meta-7)", () => expectR("escalc40", () => esc(40)));
  it("the warning on SMD values above 2 (BUG-meta-8)", () => expectR("escalc118", () => esc(118)));
  const mh = (id: number): Fields => {
    const c = CASES[id]!;
    const o = camel(c.opts);
    for (const k of ["add", "level"]) if (o[k] !== undefined) o[k] = flat(o[k]);
    const f = (c.fn === "rma.mh" ? rmaMh : rmaPeto)({ ...c.input, ...o });
    return { beta: f.beta, se: f.se, QE: f.QE, QEp: f.QEp, I2: f.I2, H2: f.H2, k: f.k, warnings: f.warnings };
  };
  it("the note on the tables left out by the method (BUG-meta-14)", () => {
    expectR("rmamh1304", () => mh(1304));
    expectR("rmapeto1404", () => mh(1404));
  });
  it("degenerate heterogeneity: QE Inf with a variance 0, H2 1 with one table (BUG-meta-15)", () => {
    expectR("rmamh1243", () => mh(1243));
    expectR("rmapeto1407", () => mh(1407));
  });
});

describe("meta's functions (BUG-meta-9, 16 to 18, 20 to 22, 25)", () => {
  it("REML halves a step below 0 where the likelihood increases from 0 (BUG-meta-9)", () => {
    const c = CASES[2322]!;
    // (the tau2 interval: R's uniroot, D0668)
    expectR("metacor2322", () => metaFields(metacor(c.input.cor, c.input.n, metaOpts(c.opts))), { skip: ["lower.tau2", "upper.tau2", "lower.tau", "upper.tau"], tol: 1e-6 });
  });
  it("metaprop, metamean and metarate: no test by default, nullEffect on the data's scale (BUG-meta-16)", () => {
    const ev = [3, 10, 25, 7, 0, 40], n = [20, 30, 60, 25, 15, 50];
    const skip = ["lower.tau2", "upper.tau2", "lower.tau", "upper.tau"]; // (D0668)
    for (const sm of ["PLOGIT", "PFT", "PAS", "PRAW", "PLN"] as const) expectR(`metaprop_${sm}`, () => metaFields(metaprop(ev, n, { sm, nullEffect: 0.3 })), { skip, tol: 1e-6 });
    expectR("metaprop_default", () => metaFields(metaprop(ev, n, { sm: "PLOGIT" })), { skip, tol: 1e-6 });
    expectR("metaprop_HK", () => metaFields(metaprop(ev, n, { sm: "PLOGIT", nullEffect: 0.3, methodRandomCi: "HK" })), { skip, tol: 1e-6 });
    const mn = [2.1, 3.4, 2.8, 4.0], sd = [1.1, 0.9, 1.5, 1.2], nn = [20, 35, 15, 40];
    for (const sm of ["MRAW", "MLN"] as const) expectR(`metamean_${sm}`, () => metaFields(metamean(nn, mn, sd, { sm, nullEffect: 2.5 })), { skip, tol: 1e-6 });
    expectR("metamean_default", () => metaFields(metamean(nn, mn, sd)), { skip, tol: 1e-6 });
    const evr = [4, 12, 0, 30, 9], tm = [100, 150, 80, 400, 60];
    for (const sm of ["IRLN", "IR", "IRS", "IRFT"] as const) expectR(`metarate_${sm}`, () => metaFields(metarate(evr, tm, { sm, nullEffect: 0.06 })), { skip, tol: 1e-6 });
    expectR("metarate_default", () => metaFields(metarate(evr, tm)), { skip, tol: 1e-6 });
  });
  it("metabin: the Q.Cochrane warning (BUG-meta-17), RR studies with all events kept (BUG-meta-18), no tau2 interval with MH and DL (BUG-meta-20)", () => {
    const skip = ["lower.tau2", "upper.tau2", "lower.tau", "upper.tau"]; // (D0668)
    const c = CASES[1702]!;
    expectR("metabin1702", () => metaFields(metabin(c.input.e1, c.input.n1, c.input.e2, c.input.n2, metaOpts(c.opts))), { skip, tol: 1e-6 });
    const d = CASES[1727]!;
    expectR("metabin1727", () => metaFields(metabin(d.input.e1, d.input.n1, d.input.e2, d.input.n2, metaOpts(d.opts))), { tol: 1e-6 });
    expectR("metabinAllEvents", () => metaFields(metabin([10, 5, 20], [10, 20, 20], [10, 8, 20], [10, 20, 20], { sm: "RR", method: "Inverse" })), { skip, tol: 1e-6 });
    expectR("metabinAllEvents1", () => metaFields(metabin([10, 5, 20], [10, 20, 20], [10, 8, 20], [10, 20, 20], { sm: "RR", method: "Inverse", incr: 1 })), { skip, tol: 1e-6 });
  });
  it("metabias: Thompson's test by the fit's estimator (BUG-meta-21), Begg's test with ties (BUG-meta-22)", () => {
    for (const id of [2485, 2491]) {
      const c = CASES[id]!;
      expectR(`metabias${id}`, () => {
        const r = metabias(metagen(c.input.TE, c.input.seTE, { methodTau: c.input.methodTau }), { method: c.opts["method.bias"] });
        return { statistic: r.statistic, pval: r.pValue, estimate: r.estimate, warnings: r.warnings };
      });
    }
  });
  it("the Biggerstaff-Jackson interval and metainf within a second (BUG-meta-25)", () => {
    const c = CASES[1564]!;
    let t = performance.now();
    const m = metagen(c.input.TE, c.input.seTE, metaOpts(c.opts));
    noteTime(performance.now() - t, 1000);
    // (R's root search stops at uniroot's eps^0.25, absolute: D0668)
    expectR("metagen1564", () => metaFields(m), { tol: 1e-6, fieldTol: { "lower.tau2": 1.3e-4, "upper.tau2": 1.3e-4, "lower.tau": 1e-3, "upper.tau": 1e-3 } });
    const d = CASES[2755]!;
    t = performance.now();
    const inf = metainf(metagen(d.input.TE, d.input.seTE, { methodTau: d.input.methodTau }), camel(d.opts));
    noteTime(performance.now() - t, 1000);
    expectR("metainf2755", () => ({ TE: inf.TE, seTE: inf.seTE, tau2: inf.tau2, I2: inf.I2, warnings: inf.warnings }), { tol: 1e-6 });
  });
  it("the generalised Q interval of two studies is the closed form (the smallest eigenvalue, 0, left out; BUG-meta-25)", () => {
    // Q_a = a1 a2 / (a1 + a2) (y1 - y2)^2 is (a1 a2 / (a1 + a2)) (v1 + v2 + 2 tau2) times a chi-squared on 1 df
    const c = CASES[1594]!;
    const y = c.input.TE as number[], s = c.input.seTE as number[];
    const v = s.map((x) => x * x), a = v.map((x) => 1 / x);
    const h = (a[0]! * a[1]!) / (a[0]! + a[1]!), q = h * (y[0]! - y[1]!) ** 2;
    const [, upper] = genqInterval(y, v, a, 0.99);
    const exact = (q / (qchisq(0.005, 1) as number) / h - v[0]! - v[1]!) / 2;
    expect(Math.abs(upper - exact) / exact).toBeLessThan(1e-9);
  });
});
