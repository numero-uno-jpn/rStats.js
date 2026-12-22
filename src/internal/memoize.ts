// The results of a function of a vector of numbers, kept by the content of the vector (1.49.1): root searches and
// optimisers come back to points they have been at (the ends of a bracket, the start of a restart), and a likelihood was
// computed again there with the same result. For functions without side effects whose results are not changed by the caller;
// one memo per call of a public function, so that nothing is kept afterwards.

/** f with its results kept: a vector with the same numbers (0 and -0 apart) gives the same result object */
export function memoizeVector<R>(f: (x: number[]) => R): (x: readonly number[]) => R {
  const known = new Map<string, R>();
  return (x) => {
    let key = "";
    for (const v of x) key += Object.is(v, -0) ? "-0," : `${v},`;
    let r = known.get(key);
    if (r === undefined) known.set(key, (r = f(x as number[])));
    return r;
  };
}
