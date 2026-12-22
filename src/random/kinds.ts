// The uniform generators of R's RNGkind() other than Mersenne-Twister and L'Ecuyer-CMRG, and the normal kinds that need
// state: Wichmann-Hill, Marsaglia-Multicarry, Super-Duper, Knuth-TAOCP (1997) and Knuth-TAOCP-2002.
//
// Written from the published algorithms: B. A. Wichmann and I. D. Hill (1982, Applied Statistics 31), G. Marsaglia's
// multiply-with-carry and Super-Duper generators (as listed in R's ?RNG), and D. E. Knuth's ran_array / ran_start
// (The Art of Computer Programming vol. 2, 3rd ed., 1997 and the 2002 revision of his code). How set.seed() fills the
// seeds (50 scrambling steps of x -> 69069 x + 1, then one seed per step), the corrections of the seeds and the
// returned values were checked against observed .Random.seed and runif() output of R (experiments/w148/b1/01-kinds.txt,
// test/fixtures/rngKinds.json); no R source was read.

/** One generator with a state of 32-bit integers (R's .Random.seed without its first element) */
export interface KindGenerator {
  /** The same state as R's set.seed(seed, kind) */
  setSeed(seed: number): void;
  /** Uniform on (0, 1) (R's unif_rand, never 0 or 1) */
  nextDouble(): number;
  /** The seeds as R's .Random.seed holds them (after its first element), as signed 32-bit integers */
  getSeeds(): Int32Array;
  /** Restore the seeds from the integers of R's .Random.seed (after its first element); throws for an invalid state */
  setSeeds(seeds: ArrayLike<number>): void;
}

/** x -> 69069 x + 1 (mod 2^32), the congruential generator that set.seed() uses to scramble the seed */
const lcg = (x: number): number => (Math.imul(69069, x) + 1) >>> 0;
/** 1 / (2^32 - 1) */
const I2_32M1 = 2.328306437080797e-10;

/** A value moved into the open interval (0, 1), as R's fixup */
function fixup(x: number): number {
  if (x <= 0) return 0.5 * I2_32M1;
  if (1 - x <= 0) return 1 - 0.5 * I2_32M1;
  return x;
}

/** The scrambled seed of R's RNG_Init: 50 steps of the congruential generator */
function scramble(seed: number): number {
  let x = seed >>> 0;
  for (let j = 0; j < 50; j++) x = lcg(x);
  return x;
}

function check32(seeds: ArrayLike<number>, n: number, what: string): Uint32Array {
  if (seeds.length !== n) throw new RangeError(`the random seed state of ${what} must have ${String(n + 1)} integers`);
  const out = new Uint32Array(n);
  for (let i = 0; i < n; i++) {
    const v = seeds[i]!;
    if (!Number.isInteger(v) || v < -2147483648 || v > 4294967295) throw new RangeError("the random seed state must hold 32-bit integers");
    out[i] = v;
  }
  return out;
}

/** Wichmann-Hill: three small congruential generators added modulo 1 */
export class WichmannHill implements KindGenerator {
  private readonly s = new Uint32Array(3);
  setSeed(seed: number): void {
    let x = scramble(seed);
    for (let j = 0; j < 3; j++) {
      x = lcg(x);
      this.s[j] = x;
    }
    this.fix();
  }
  private fix(): void {
    const s = this.s;
    s[0] = s[0]! % 30269;
    s[1] = s[1]! % 30307;
    s[2] = s[2]! % 30323;
    for (let j = 0; j < 3; j++) if (s[j] === 0) s[j] = 1;
  }
  nextDouble(): number {
    const s = this.s;
    s[0] = (s[0]! * 171) % 30269;
    s[1] = (s[1]! * 172) % 30307;
    s[2] = (s[2]! * 170) % 30323;
    const v = s[0]! / 30269 + s[1]! / 30307 + s[2]! / 30323;
    return fixup(v - Math.trunc(v));
  }
  getSeeds(): Int32Array {
    return Int32Array.from(this.s);
  }
  setSeeds(seeds: ArrayLike<number>): void {
    const s = check32(seeds, 3, "Wichmann-Hill");
    if (s[0]! >= 30269 || s[1]! >= 30307 || s[2]! >= 30323 || s.some((v) => v === 0)) throw new RangeError("invalid Wichmann-Hill state");
    this.s.set(s);
  }
}

/** Marsaglia's multiply-with-carry */
export class MarsagliaMulticarry implements KindGenerator {
  private readonly s = new Uint32Array(2);
  setSeed(seed: number): void {
    let x = scramble(seed);
    for (let j = 0; j < 2; j++) {
      x = lcg(x);
      this.s[j] = x;
    }
    if (this.s[0] === 0) this.s[0] = 1;
    if (this.s[1] === 0) this.s[1] = 1;
  }
  nextDouble(): number {
    const s = this.s;
    s[0] = 36969 * (s[0]! & 0xffff) + (s[0]! >>> 16);
    s[1] = 18000 * (s[1]! & 0xffff) + (s[1]! >>> 16);
    return fixup((((s[0]! << 16) ^ (s[1]! & 0xffff)) >>> 0) * I2_32M1);
  }
  getSeeds(): Int32Array {
    return Int32Array.from(this.s);
  }
  setSeeds(seeds: ArrayLike<number>): void {
    const s = check32(seeds, 2, "Marsaglia-Multicarry");
    if (s[0] === 0 || s[1] === 0) throw new RangeError("invalid Marsaglia-Multicarry state");
    this.s.set(s);
  }
}

/** Marsaglia's Super-Duper: a shift-register generator (the first seed) combined with a congruential generator (the second, odd) */
export class SuperDuper implements KindGenerator {
  private readonly s = new Uint32Array(2);
  setSeed(seed: number): void {
    let x = scramble(seed);
    for (let j = 0; j < 2; j++) {
      x = lcg(x);
      this.s[j] = x;
    }
    if (this.s[0] === 0) this.s[0] = 1; // the shift-register seed must not be 0
    this.s[1] = this.s[1]! | 1; // the congruential seed must be odd
  }
  nextDouble(): number {
    const s = this.s;
    s[0] = s[0]! ^ (s[0]! >>> 15);
    s[0] = s[0]! ^ (s[0]! << 17);
    s[1] = Math.imul(s[1]!, 69069);
    return fixup(((s[0]! ^ s[1]!) >>> 0) * I2_32M1);
  }
  getSeeds(): Int32Array {
    return Int32Array.from(this.s);
  }
  setSeeds(seeds: ArrayLike<number>): void {
    const s = check32(seeds, 2, "Super-Duper");
    if (s[0] === 0 || (s[1]! & 1) === 0) throw new RangeError("invalid Super-Duper state");
    this.s.set(s);
  }
}

const KK = 100;
const LL = 37;
const MM = 1 << 30;
const TT = 70;
/** 2^-30 */
const KT = 9.31322574615479e-10;
const modDiff = (x: number, y: number): number => (x - y) & (MM - 1);

/** Knuth's lagged Fibonacci generator ran_array (shared by the two versions, which differ in their seeding only) */
abstract class KnuthTaocpBase implements KindGenerator {
  protected readonly x = new Int32Array(KK);
  private pos = KK;
  private readonly buf = new Int32Array(1009);

  /** Knuth's ran_array: n values into aa, and the next state in this.x */
  protected ranArray(aa: Int32Array, n: number): void {
    const rx = this.x;
    let j: number;
    for (j = 0; j < KK; j++) aa[j] = rx[j]!;
    for (; j < n; j++) aa[j] = modDiff(aa[j - KK]!, aa[j - LL]!);
    let i: number;
    for (i = 0; i < LL; i++, j++) rx[i] = modDiff(aa[j - KK]!, aa[j - LL]!);
    for (; i < KK; i++, j++) rx[i] = modDiff(aa[j - KK]!, rx[i - LL]!);
  }

  /** Knuth's ran_start(seed) of the version */
  protected abstract ranStart(seed: number): void;

  setSeed(seed: number): void {
    this.ranStart(scramble(seed) % 1073741821);
    this.pos = KK;
  }

  nextDouble(): number {
    if (this.pos >= KK) {
      this.ranArray(this.buf, 1009);
      this.pos = 0;
    }
    return fixup(this.x[this.pos++]! * KT);
  }
  getSeeds(): Int32Array {
    const out = new Int32Array(KK + 1);
    out.set(this.x);
    out[KK] = this.pos;
    return out;
  }
  setSeeds(seeds: ArrayLike<number>): void {
    if (seeds.length !== KK + 1) throw new RangeError("the random seed state of Knuth-TAOCP must have 102 integers");
    const pos = seeds[KK]!;
    if (!Number.isInteger(pos) || pos < 0 || pos > KK) throw new RangeError("invalid Knuth-TAOCP state: the position must be from 0 to 100");
    for (let i = 0; i < KK; i++) {
      const v = seeds[i]!;
      if (!Number.isInteger(v) || v < 0 || v >= MM) throw new RangeError("invalid Knuth-TAOCP state: the seeds must be integers from 0 to 2^30 - 1");
      this.x[i] = v;
    }
    this.pos = pos;
  }
}

/** Knuth-TAOCP-2002: the seeding of Knuth's 2002 code, with its ten warm-up cycles */
export class KnuthTaocp2002 extends KnuthTaocpBase {
  protected ranStart(seed: number): void {
    const x = new Int32Array(KK + KK - 1);
    let ss = (seed + 2) & (MM - 2);
    for (let j = 0; j < KK; j++) {
      x[j] = ss;
      ss <<= 1;
      if (ss >= MM) ss -= MM - 2;
    }
    x[1] = x[1]! + 1;
    ss = seed & (MM - 1);
    let t = TT - 1;
    while (t) {
      for (let j = KK - 1; j > 0; j--) {
        x[j + j] = x[j]!;
        x[j + j - 1] = 0;
      }
      for (let j = KK + KK - 2; j >= KK; j--) {
        x[j - (KK - LL)] = modDiff(x[j - (KK - LL)]!, x[j]!);
        x[j - KK] = modDiff(x[j - KK]!, x[j]!);
      }
      if (ss & 1) {
        for (let j = KK; j > 0; j--) x[j] = x[j - 1]!;
        x[0] = x[KK]!;
        x[LL] = modDiff(x[LL]!, x[KK]!);
      }
      if (ss) ss >>= 1;
      else t--;
    }
    for (let j = 0; j < LL; j++) this.x[j + KK - LL] = x[j]!;
    for (let j = LL; j < KK; j++) this.x[j - LL] = x[j]!;
    for (let j = 0; j < 10; j++) this.ranArray(x, KK + KK - 1);
  }
}

/** Knuth-TAOCP: the seeding of the first printing (1997) of Knuth's code */
export class KnuthTaocp1997 extends KnuthTaocpBase {
  protected ranStart(seed: number): void {
    const x = new Int32Array(KK + KK - 1);
    const evenize = (v: number): number => v & (MM - 2);
    let ss = evenize(seed + 2);
    for (let j = 0; j < KK; j++) {
      x[j] = ss;
      ss <<= 1;
      if (ss >= MM) ss -= MM - 2;
    }
    x[1] = x[1]! + 1;
    ss = seed & (MM - 1);
    let t = TT - 1;
    while (t) {
      for (let j = KK - 1; j > 0; j--) x[j + j] = x[j]!;
      for (let j = KK + KK - 2; j > KK - LL; j -= 2) x[KK + KK - 1 - j] = evenize(x[j]!);
      for (let j = KK + KK - 2; j >= KK; j--) {
        if (x[j]! & 1) {
          x[j - (KK - LL)] = modDiff(x[j - (KK - LL)]!, x[j]!);
          x[j - KK] = modDiff(x[j - KK]!, x[j]!);
        }
      }
      if (ss & 1) {
        for (let j = KK; j > 0; j--) x[j] = x[j - 1]!;
        x[0] = x[KK]!;
        if (x[KK]! & 1) x[LL] = modDiff(x[LL]!, x[KK]!);
      }
      if (ss) ss >>= 1;
      else t--;
    }
    for (let j = 0; j < LL; j++) this.x[j + KK - LL] = x[j]!;
    for (let j = LL; j < KK; j++) this.x[j - LL] = x[j]!;
  }
}
