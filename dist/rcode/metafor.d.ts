import type { Draft, RCodeFunction } from "./types.js";
/** The fit, which only an R expression can stand for */
export declare const fitCode: (fit: unknown, draft: Draft) => string | undefined;
/** escalc(measure, options) */
export declare const escalcCode: RCodeFunction;
/** rma(yi, vi, options) or rma(the result of escalc, options) */
export declare const rmaCode: RCodeFunction;
/** confintRma(fit, options) */
export declare const confintRmaCode: RCodeFunction;
/** predictRma(fit, options) */
export declare const predictRmaCode: RCodeFunction;
/** regtest(fit, options) or regtest(yi, vi, options) */
export declare const regtestCode: RCodeFunction;
/** ranktest(fit) or ranktest(yi, options) */
export declare const ranktestCode: RCodeFunction;
/** rmaMh(options) */
export declare const rmaMhCode: RCodeFunction;
/** rmaPeto(options) */
export declare const rmaPetoCode: RCodeFunction;
