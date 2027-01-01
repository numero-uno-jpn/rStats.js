// Covariates that say nothing about a hazard ratio
/**
 * Whether each column has one value within every risk set that has an event (the rows by stratum, then time). A row is at
 * risk at the times in (start, time]; without `start`, up to its time.
 */
export function constantInRiskSets(x, time, start, event, stratum) {
    const n = time.length, p = x[0]?.length ?? 0;
    const constant = new Array(p).fill(true);
    let left = p;
    // from the last time of a stratum backwards: a row enters at its time and leaves at its start
    for (let hi = n; hi > 0 && left > 0;) {
        let lo = hi - 1;
        while (lo > 0 && stratum[lo - 1] === stratum[hi - 1])
            lo--;
        const leaving = start === undefined ? [] : Array.from({ length: hi - lo }, (_, k) => lo + k).sort((a, b) => start[b] - start[a]);
        const counts = constant.map(() => new Map());
        for (let k = hi - 1, out = 0; k >= lo && left > 0;) {
            const t = time[k];
            let events = false;
            const from = k;
            for (; k >= lo && time[k] === t; k--)
                events ||= event[k];
            const gone = out;
            while (out < leaving.length && start[leaving[out]] >= t)
                out++;
            for (let j = 0; j < p; j++) {
                if (!constant[j])
                    continue;
                const count = counts[j];
                for (let q = from; q > k; q--)
                    count.set(x[q][j], (count.get(x[q][j]) ?? 0) + 1);
                for (let q = gone; q < out; q++) {
                    const v = x[leaving[q]][j], c = count.get(v) - 1;
                    if (c === 0)
                        count.delete(v);
                    else
                        count.set(v, c);
                }
                if (events && count.size > 1) {
                    constant[j] = false;
                    left--;
                }
            }
        }
        hi = lo;
    }
    return constant;
}
