let u = 5; export const r = () => { u = (Math.imul(u, 1664525) + 1013904223) >>> 0; return u / 2 ** 32; };
export const g = () => Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(6.283185307 * r());
export const kinds = { integers: () => Math.floor(r() * 100), normal: () => 50 + 3 * g() + r() * 1e-9, "1 decimal": () => Math.round(500 + 30 * g()) / 10, "half integers": () => r() < 0.5 ? Math.floor(r() * 100) : r() * 100 };
