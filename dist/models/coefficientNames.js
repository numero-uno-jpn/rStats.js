/**
 * The names of a model's coefficients made distinct. A factor `g` with a level "2" and a column `g2` both give a column
 * `g2` (R keeps the two names); results that hold the coefficients in an object by name would lose one of them. The
 * second and later columns of a name become `g2.1`, `g2.2`, ... (R's `make.unique`), with a warning. Names without a
 * repeat are returned as they are. The columns of a design are matched by their position, never by these names.
 */
export function distinctNames(names, warnings) {
    const all = new Set(names);
    if (all.size === names.length)
        return names.slice();
    const seen = new Set(), repeated = new Map();
    const out = names.map((name) => {
        if (!seen.has(name)) {
            seen.add(name);
            return name;
        }
        let k = 1;
        while (all.has(`${name}.${k}`) || seen.has(`${name}.${k}`))
            k++;
        const own = `${name}.${k}`;
        seen.add(own);
        repeated.set(name, [...(repeated.get(name) ?? []), own]);
        return own;
    });
    for (const [name, later] of repeated) {
        warnings.push(`${later.length + 1} columns of the model matrix have the name '${name}' (a level of a factor and a variable?): the later ${later.length > 1 ? "ones are" : "one is"} called ${later.map((v) => `'${v}'`).join(", ")}`);
    }
    return out;
}
