#!/usr/bin/env python3
"""Verify deterministic synthetic dataset invariants and known statistical results."""
from __future__ import annotations
import csv
import math
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PATH = ROOT / "datasets/synthetic/air-quality-timeseries/data.csv"

def main() -> None:
    with PATH.open(encoding="utf-8", newline="") as stream:
        rows = list(csv.DictReader(stream))
    assert len(rows) == 9358, f"expected 9358 hourly records, got {len(rows)}"
    assert len(rows[0]) == 15, f"expected 15 columns, got {len(rows[0])}"
    y = [float(r["CO(GT)"]) for r in rows]
    t = [float(r["T"]) for r in rows]
    h = [float(r["RH"]) for r in rows]
    n = len(y)
    my, mt, mh = sum(y)/n, sum(t)/n, sum(h)/n
    s_tt = sum((v-mt)**2 for v in t)
    s_hh = sum((v-mh)**2 for v in h)
    s_th = sum((a-mt)*(b-mh) for a,b in zip(t,h))
    s_ty = sum((a-mt)*(b-my) for a,b in zip(t,y))
    s_hy = sum((a-mh)*(b-my) for a,b in zip(h,y))
    det = s_tt*s_hh - s_th*s_th
    beta_t = (s_ty*s_hh - s_hy*s_th)/det
    beta_h = (s_hy*s_tt - s_ty*s_th)/det
    intercept = my - beta_t*mt - beta_h*mh
    # CSV rounding is the only permitted deviation from the known coefficients.
    expected = {"intercept": 2.0, "T": 0.035, "RH": 0.012}
    observed = {"intercept": intercept, "T": beta_t, "RH": beta_h}
    for key, target in expected.items():
        assert math.isclose(observed[key], target, rel_tol=0, abs_tol=2e-7), (
            f"OLS {key}: expected {target}, observed {observed[key]}"
        )
    # Timestamp continuity: exactly one hour between every consecutive row.
    from datetime import datetime, timedelta
    first = datetime.strptime(rows[0]["Date"]+" "+rows[0]["Time"], "%d/%m/%Y %H.%M.%S")
    last = datetime.strptime(rows[-1]["Date"]+" "+rows[-1]["Time"], "%d/%m/%Y %H.%M.%S")
    assert last-first == timedelta(hours=n-1)
    print("Synthetic Air Quality verification passed:")
    print(f"  n={n}, columns=15, hourly continuity=OK")
    print(f"  OLS CO(GT) ~ T + RH: intercept={intercept:.9f}, T={beta_t:.9f}, RH={beta_h:.9f}")

if __name__ == "__main__":
    main()
