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
/** Wichmann-Hill: three small congruential generators added modulo 1 */
export declare class WichmannHill implements KindGenerator {
    private readonly s;
    setSeed(seed: number): void;
    private fix;
    nextDouble(): number;
    getSeeds(): Int32Array;
    setSeeds(seeds: ArrayLike<number>): void;
}
/** Marsaglia's multiply-with-carry */
export declare class MarsagliaMulticarry implements KindGenerator {
    private readonly s;
    setSeed(seed: number): void;
    nextDouble(): number;
    getSeeds(): Int32Array;
    setSeeds(seeds: ArrayLike<number>): void;
}
/** Marsaglia's Super-Duper: a shift-register generator (the first seed) combined with a congruential generator (the second, odd) */
export declare class SuperDuper implements KindGenerator {
    private readonly s;
    setSeed(seed: number): void;
    nextDouble(): number;
    getSeeds(): Int32Array;
    setSeeds(seeds: ArrayLike<number>): void;
}
/** Knuth's lagged Fibonacci generator ran_array (shared by the two versions, which differ in their seeding only) */
declare abstract class KnuthTaocpBase implements KindGenerator {
    protected readonly x: Int32Array<ArrayBuffer>;
    private pos;
    private readonly buf;
    /** Knuth's ran_array: n values into aa, and the next state in this.x */
    protected ranArray(aa: Int32Array, n: number): void;
    /** Knuth's ran_start(seed) of the version */
    protected abstract ranStart(seed: number): void;
    setSeed(seed: number): void;
    nextDouble(): number;
    getSeeds(): Int32Array;
    setSeeds(seeds: ArrayLike<number>): void;
}
/** Knuth-TAOCP-2002: the seeding of Knuth's 2002 code, with its ten warm-up cycles */
export declare class KnuthTaocp2002 extends KnuthTaocpBase {
    protected ranStart(seed: number): void;
}
/** Knuth-TAOCP: the seeding of the first printing (1997) of Knuth's code */
export declare class KnuthTaocp1997 extends KnuthTaocpBase {
    protected ranStart(seed: number): void;
}
export {};
