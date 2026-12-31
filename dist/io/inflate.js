// Decompression of DEFLATE data (RFC 1951) and of its zlib wrapping (RFC 1950), synchronous and bounded: the readers of
// .xlsx (ZIP entries of method 8) and .zsav (zlib blocks) use it in place of the browser's DecompressionStream, so that
// every reader of /io is synchronous and works wherever JavaScript runs.
//
// Written for rStats.js (no ported code) from RFC 1951 and RFC 1950. Huffman codes are decoded with one table per
// code, indexed by the next MAX_BITS bits of the stream (bit-reversed, as DEFLATE packs codes from their first bit).
import { BinaryFormatRangeError, BinaryFormatSyntaxError } from "./errors.js";
const MAX_BITS = 15;
/** RFC 1951 3.2.5: the base lengths and extra bits of the length symbols 257..285 */
const LENGTH_BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LENGTH_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
/** RFC 1951 3.2.5: the base distances and extra bits of the distance symbols 0..29 */
const DIST_BASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073,
    4097, 6145, 8193, 12289, 16385, 24577];
const DIST_EXTRA = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
/** RFC 1951 3.2.7: the order in which the code lengths of the code-length code are given */
const CL_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];
function syntax(ctx, message, code) {
    return new BinaryFormatSyntaxError(`${ctx.format}: ${message}`, {
        format: ctx.format, code, section: ctx.section, ...(ctx.offset === undefined ? {} : { offset: ctx.offset }),
    });
}
/**
 * The canonical Huffman code of RFC 1951 3.2.2 for the given code lengths (0: symbol unused), as a table. An
 * over-subscribed code is an error; an incomplete code is accepted (RFC 1951 allows one distance code of one bit) and
 * its unused patterns fail when met.
 */
function buildTable(lengths, count, ctx) {
    const blCount = new Int32Array(MAX_BITS + 1);
    for (let i = 0; i < count; i++)
        blCount[lengths[i]]++;
    blCount[0] = 0;
    let left = 1;
    for (let len = 1; len <= MAX_BITS; len++) {
        left = left * 2 - blCount[len];
        if (left < 0)
            throw syntax(ctx, "invalid deflate data (over-subscribed Huffman code).", "DEFLATE_BAD_CODE");
    }
    const nextCode = new Int32Array(MAX_BITS + 2);
    let code = 0;
    for (let len = 1; len <= MAX_BITS; len++) {
        code = (code + blCount[len - 1]) << 1;
        nextCode[len] = code;
    }
    const table = new Int32Array(1 << MAX_BITS);
    for (let sym = 0; sym < count; sym++) {
        const len = lengths[sym];
        if (len === 0)
            continue;
        const c = nextCode[len]++;
        // the code's bits are read first-bit-first from the low end of the bit buffer: reverse them
        let rev = 0;
        for (let b = 0; b < len; b++)
            rev |= ((c >> b) & 1) << (len - 1 - b);
        const entry = (sym << 4) | len;
        for (let i = rev; i < 1 << MAX_BITS; i += 1 << len)
            table[i] = entry;
    }
    return table;
}
let fixedLit;
let fixedDist;
/** The fixed codes of RFC 1951 3.2.6 */
function fixedTables(ctx) {
    if (!fixedLit || !fixedDist) {
        const lit = new Uint8Array(288);
        lit.fill(8, 0, 144);
        lit.fill(9, 144, 256);
        lit.fill(7, 256, 280);
        lit.fill(8, 280, 288);
        fixedLit = buildTable(lit, 288, ctx);
        fixedDist = buildTable(new Uint8Array(30).fill(5), 30, ctx);
    }
    return [fixedLit, fixedDist];
}
/** The decoder's state: the input, its position, the bit buffer, and the output that grows as needed */
class Inflater {
    input;
    maxSize;
    ctx;
    pos;
    bitBuf = 0;
    bitCount = 0;
    out;
    outLen = 0;
    constructor(input, start, maxSize, initial, ctx) {
        this.input = input;
        this.maxSize = maxSize;
        this.ctx = ctx;
        this.pos = start;
        this.out = new Uint8Array(Math.max(0, Math.min(initial, maxSize)));
    }
    /** The input bytes read so far (the bit buffer's whole bytes not yet used are given back) */
    get consumed() {
        return this.pos - (this.bitCount >> 3);
    }
    need(n) {
        while (this.bitCount < n) {
            if (this.pos >= this.input.length)
                throw syntax(this.ctx, "deflate data ends early.", "DEFLATE_TRUNCATED");
            this.bitBuf |= this.input[this.pos++] << this.bitCount;
            this.bitCount += 8;
        }
    }
    bits(n) {
        if (n === 0)
            return 0;
        this.need(n);
        const v = this.bitBuf & ((1 << n) - 1);
        this.bitBuf >>>= n;
        this.bitCount -= n;
        return v;
    }
    /** One symbol of a Huffman code. Near the end of the input the buffer is padded with zero bits, never consumed */
    decode(table) {
        while (this.bitCount < MAX_BITS && this.pos < this.input.length) {
            this.bitBuf |= this.input[this.pos++] << this.bitCount;
            this.bitCount += 8;
        }
        const entry = table[this.bitBuf & ((1 << MAX_BITS) - 1)];
        const len = entry & 15;
        if (len === 0)
            throw syntax(this.ctx, "invalid deflate data (unused Huffman code).", "DEFLATE_BAD_CODE");
        if (len > this.bitCount)
            throw syntax(this.ctx, "deflate data ends early.", "DEFLATE_TRUNCATED");
        this.bitBuf >>>= len;
        this.bitCount -= len;
        return entry >> 4;
    }
    ensure(extra) {
        const need = this.outLen + extra;
        if (need > this.maxSize) {
            throw new BinaryFormatRangeError(`${this.ctx.format}: decompressed data exceed the limit of ${this.maxSize} bytes.`, {
                format: this.ctx.format, code: "DEFLATE_OUTPUT_OVERFLOW", section: this.ctx.section,
                ...(this.ctx.offset === undefined ? {} : { offset: this.ctx.offset }),
            });
        }
        if (need <= this.out.length)
            return;
        const grown = new Uint8Array(Math.min(this.maxSize, Math.max(need, this.out.length * 2, 1024)));
        grown.set(this.out.subarray(0, this.outLen));
        this.out = grown;
    }
    /** RFC 1951 3.2.4: a stored block, from the next byte boundary */
    stored() {
        this.bitBuf = 0;
        this.pos -= this.bitCount >> 3;
        this.bitCount = 0;
        if (this.pos + 4 > this.input.length)
            throw syntax(this.ctx, "deflate data ends early.", "DEFLATE_TRUNCATED");
        const len = this.input[this.pos] | (this.input[this.pos + 1] << 8);
        const nlen = this.input[this.pos + 2] | (this.input[this.pos + 3] << 8);
        this.pos += 4;
        if ((len ^ 0xffff) !== nlen)
            throw syntax(this.ctx, "invalid deflate data (stored block length).", "DEFLATE_BAD_STORED");
        if (this.pos + len > this.input.length)
            throw syntax(this.ctx, "deflate data ends early.", "DEFLATE_TRUNCATED");
        this.ensure(len);
        this.out.set(this.input.subarray(this.pos, this.pos + len), this.outLen);
        this.outLen += len;
        this.pos += len;
    }
    /** RFC 1951 3.2.5: the literals and length/distance pairs of a compressed block, up to its end-of-block code */
    codes(lit, dist) {
        for (;;) {
            const sym = this.decode(lit);
            if (sym < 256) {
                this.ensure(1);
                this.out[this.outLen++] = sym;
            }
            else if (sym === 256) {
                return;
            }
            else {
                const li = sym - 257;
                if (li >= 29)
                    throw syntax(this.ctx, "invalid deflate data (length code).", "DEFLATE_BAD_CODE");
                const len = LENGTH_BASE[li] + this.bits(LENGTH_EXTRA[li]);
                const di = this.decode(dist);
                if (di >= 30)
                    throw syntax(this.ctx, "invalid deflate data (distance code).", "DEFLATE_BAD_CODE");
                const d = DIST_BASE[di] + this.bits(DIST_EXTRA[di]);
                if (d > this.outLen)
                    throw syntax(this.ctx, "invalid deflate data (distance too far back).", "DEFLATE_BAD_DISTANCE");
                this.ensure(len);
                const out = this.out;
                let o = this.outLen;
                // the copy may overlap its own output (d < len), so it goes byte by byte
                for (let k = 0; k < len; k++, o++)
                    out[o] = out[o - d];
                this.outLen = o;
            }
        }
    }
    /** RFC 1951 3.2.7: the code lengths of a block with dynamic codes, then the block */
    dynamic() {
        const hlit = this.bits(5) + 257;
        const hdist = this.bits(5) + 1;
        const hclen = this.bits(4) + 4;
        if (hlit > 286 || hdist > 30)
            throw syntax(this.ctx, "invalid deflate data (code counts).", "DEFLATE_BAD_CODE");
        const clLens = new Uint8Array(19);
        for (let i = 0; i < hclen; i++)
            clLens[CL_ORDER[i]] = this.bits(3);
        const clTable = buildTable(clLens, 19, this.ctx);
        const lens = new Uint8Array(hlit + hdist);
        for (let i = 0; i < hlit + hdist;) {
            const sym = this.decode(clTable);
            if (sym < 16) {
                lens[i++] = sym;
                continue;
            }
            let rep;
            let value = 0;
            if (sym === 16) {
                if (i === 0)
                    throw syntax(this.ctx, "invalid deflate data (repeat with no previous length).", "DEFLATE_BAD_CODE");
                value = lens[i - 1];
                rep = 3 + this.bits(2);
            }
            else if (sym === 17) {
                rep = 3 + this.bits(3);
            }
            else {
                rep = 11 + this.bits(7);
            }
            if (i + rep > hlit + hdist)
                throw syntax(this.ctx, "invalid deflate data (code lengths overrun).", "DEFLATE_BAD_CODE");
            lens.fill(value, i, i + rep);
            i += rep;
        }
        if (lens[256] === 0)
            throw syntax(this.ctx, "invalid deflate data (no end-of-block code).", "DEFLATE_BAD_CODE");
        this.codes(buildTable(lens.subarray(0, hlit), hlit, this.ctx), buildTable(lens.subarray(hlit), hdist, this.ctx));
    }
    run() {
        let final = 0;
        while (!final) {
            final = this.bits(1);
            const type = this.bits(2);
            if (type === 0)
                this.stored();
            else if (type === 1)
                this.codes(...fixedTables(this.ctx));
            else if (type === 2)
                this.dynamic();
            else
                throw syntax(this.ctx, "invalid deflate data (block type 3).", "DEFLATE_BAD_BLOCK");
        }
    }
}
function checkSize(ctx, got, expected) {
    if (expected !== undefined && got !== expected) {
        throw new BinaryFormatRangeError(`${ctx.format}: decompressed data are ${got} bytes, but ${expected} were declared.`, {
            format: ctx.format, code: "DEFLATE_SIZE_MISMATCH", section: ctx.section,
            ...(ctx.offset === undefined ? {} : { offset: ctx.offset }),
        });
    }
}
/**
 * Deflate expands at most 1032 times (258 bytes from a length and a distance code of 2 bits): a declared size beyond
 * that (and a small constant for the headers) is refused before anything is allocated (experiments/debug144-log.md I13).
 */
export function checkDeclaredSize(ctx, compressed, expected) {
    if (expected !== undefined && expected > 1032 * compressed + 1024) {
        throw new BinaryFormatRangeError(`${ctx.format}: ${expected} bytes were declared, more than ${compressed} compressed bytes can hold.`, {
            format: ctx.format, code: "DEFLATE_DECLARED_SIZE_IMPOSSIBLE", section: ctx.section,
            ...(ctx.offset === undefined ? {} : { offset: ctx.offset }),
        });
    }
}
/** Raw DEFLATE data (RFC 1951), as in a ZIP entry of method 8 */
export function inflateRaw(input, options, ctx) {
    checkDeclaredSize(ctx, input.length, options.expectedSize);
    const z = new Inflater(input, 0, options.maxSize, options.expectedSize ?? input.length * 4, ctx);
    z.run();
    checkSize(ctx, z.outLen, options.expectedSize);
    return z.out.length === z.outLen ? z.out : z.out.slice(0, z.outLen);
}
/** zlib data (RFC 1950): a two-byte header, DEFLATE data and the Adler-32 checksum of the output, which is checked */
export function inflateZlib(input, options, ctx) {
    if (input.length < 6)
        throw syntax(ctx, "zlib data ends early.", "ZLIB_TRUNCATED");
    const cmf = input[0];
    const flg = input[1];
    if ((cmf & 15) !== 8 || cmf >> 4 > 7)
        throw syntax(ctx, "zlib data are not deflate-compressed.", "ZLIB_BAD_HEADER");
    if (((cmf << 8) | flg) % 31 !== 0)
        throw syntax(ctx, "zlib header check failed.", "ZLIB_BAD_HEADER");
    if (flg & 0x20)
        throw syntax(ctx, "zlib data with a preset dictionary are not supported.", "ZLIB_DICTIONARY");
    checkDeclaredSize(ctx, input.length, options.expectedSize);
    const z = new Inflater(input, 2, options.maxSize, options.expectedSize ?? input.length * 4, ctx);
    z.run();
    const end = z.consumed;
    if (end + 4 > input.length)
        throw syntax(ctx, "zlib data end before the checksum.", "ZLIB_TRUNCATED");
    const stored = ((input[end] << 24) | (input[end + 1] << 16) | (input[end + 2] << 8) | input[end + 3]) >>> 0;
    let a = 1;
    let b = 0;
    const out = z.out;
    for (let i = 0; i < z.outLen;) {
        // reduced every 4096 bytes, which keeps the sums far inside the integers that doubles hold exactly
        const stop = Math.min(z.outLen, i + 4096);
        for (; i < stop; i++) {
            a += out[i];
            b += a;
        }
        a %= 65521;
        b %= 65521;
    }
    if ((((b << 16) | a) >>> 0) !== stored)
        throw syntax(ctx, "zlib checksum does not match.", "ZLIB_BAD_CHECKSUM");
    checkSize(ctx, z.outLen, options.expectedSize);
    return z.out.length === z.outLen ? z.out : z.out.slice(0, z.outLen);
}
