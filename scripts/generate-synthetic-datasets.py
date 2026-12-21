#!/usr/bin/env python3
"""Generate deterministic, CC0 synthetic datasets for statistical validation."""
from __future__ import annotations
import csv, hashlib, json, math, random
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "datasets" / "synthetic"
LICENSE = "CC0-1.0"
LICENSE_URL = "https://creativecommons.org/publicdomain/zero/1.0/"
SEED = 20261213

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def write_csv(path, header, rows):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="") as stream:
        writer = csv.writer(stream, lineterminator="\n")
        writer.writerow(header)
        writer.writerows(rows)

def write_dataset(dataset_id, name, description, header, rows, analyses, parameters, cautions):
    rel = f"synthetic/{dataset_id}/data.csv"
    path = ROOT / "datasets" / rel
    write_csv(path, header, rows)
    file_hash = digest(path)
    metadata = {
        "id": dataset_id, "name": name, "description": description,
        "format": "csv", "file": rel, "rows": len(rows), "columns": len(header),
        "columnNames": header,
        "missingValues": sum(1 for row in rows for value in row
                             if str(value).strip().lower() in {"", "na", "n/a", "nan", "?"}),
        "license": LICENSE, "licenseUrl": LICENSE_URL, "origin": "synthetic",
        "generator": "scripts/generate-synthetic-datasets.py",
        "randomSeed": SEED, "generationParameters": parameters,
        "suggestedAnalyses": analyses, "limitations": cautions,
        "localFileSha256": file_hash,
    }
    directory = DATA / dataset_id
    directory.mkdir(parents=True, exist_ok=True)
    (directory / "metadata.json").write_text(
        json.dumps(metadata, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    notice = f"""# {name} — synthetic data notice

- Origin: generated specifically for the rStats.js dataset collection
- Generator: scripts/generate-synthetic-datasets.py
- Random seed: {SEED}
- Rows × columns: {len(rows)} × {len(header)}
- CSV SHA-256: {file_hash}

## License

This synthetic dataset was created for this repository and is dedicated to the public domain under **CC0 1.0**. This data-specific dedication is separate from the repository's MIT software license.

License: {LICENSE_URL}

## Generation parameters

{json.dumps(parameters, ensure_ascii=False, indent=2)}

## Intended use

""" + "".join(f"- {item}\n" for item in analyses) + """
## Limitations

""" + "".join(f"- {item}\n" for item in cautions) + """
All records are artificial. They do not represent real people, patients, studies, institutions, or measurements.
"""
    (directory / "NOTICE.md").write_text(notice, encoding="utf-8")
    return {
        "id": dataset_id, "name": name, "file": rel, "format": "csv",
        "rows": len(rows), "columns": len(header), "license": LICENSE,
        "licenseUrl": LICENSE_URL, "origin": "synthetic",
        "metadata": f"synthetic/{dataset_id}/metadata.json",
        "notice": f"synthetic/{dataset_id}/NOTICE.md",
    }

def make_survival(rng):
    rows, n = [], 800
    b_treat, b_age, b_marker = -0.35, 0.025, 0.30
    baseline_hazard, censor_rate = 0.075, 0.025
    for i in range(1, n + 1):
        treatment = i % 2
        age = rng.randint(35, 82)
        marker = rng.gauss(0, 1)
        rate = baseline_hazard * math.exp(b_treat*treatment + b_age*(age-60) + b_marker*marker)
        event_time, censor_time = rng.expovariate(rate), rng.expovariate(censor_rate)
        rows.append([f"S{i:04d}", treatment, age, f"{marker:.8f}",
                     f"{min(event_time,censor_time):.8f}", int(event_time <= censor_time)])
    return write_dataset(
        "survival-cohort", "Synthetic survival cohort",
        "Artificial right-censored time-to-event cohort with a known proportional-hazards data-generating mechanism.",
        ["subject_id","treatment","age_years","biomarker_z","follow_up_time","event"], rows,
        ["Kaplan-Meier estimation","log-rank test","Cox proportional-hazards model",
         "hazard ratios and confidence intervals","right-censoring diagnostics"],
        {"n":n,"seed":SEED,"baseline_exponential_hazard":baseline_hazard,
         "true_log_hazard_ratio_treatment":b_treat,"true_log_hazard_ratio_age_per_year":b_age,
         "true_log_hazard_ratio_biomarker_sd":b_marker,"independent_exponential_censoring_rate":censor_rate},
        ["Event and censoring times are conditionally independent given covariates.",
         "The exponential baseline hazard is deliberately simple; this is a method-validation fixture, not a clinical prognosis model.",
         "All records are artificial and must not be used for patient care."])

def make_longitudinal(rng):
    rows, n = [], 120
    b0, bt, btime, bint, bage, bbase = 10.0, 1.2, 0.8, 0.45, 0.025, 0.6
    sd_intercept, sd_slope, sd_error = 1.8, 0.28, 1.1
    for i in range(1, n+1):
        treatment, age = (i-1)%2, rng.randint(30,75)
        baseline = rng.gauss(0,1)
        ri, rs = rng.gauss(0,sd_intercept), rng.gauss(0,sd_slope)
        for visit, time in enumerate(range(5), start=1):
            if visit > 1 and rng.random() < 0.12:
                continue
            y = (b0+bt*treatment+btime*time+bint*treatment*time
                 + bage*(age-50)+bbase*baseline+ri+rs*time+rng.gauss(0,sd_error))
            rows.append([f"P{i:03d}",treatment,age,visit,time,f"{baseline:.8f}",f"{y:.8f}"])
    return write_dataset(
        "longitudinal-mixed","Synthetic longitudinal mixed-model data",
        "Artificial repeated measurements with subject-specific random intercepts and slopes, a treatment-by-time interaction, and intermittent missed visits.",
        ["subject_id","treatment","age_years","visit","time","baseline_z","outcome"],rows,
        ["longitudinal exploration","repeated-measures analysis","linear mixed-effects model",
         "random intercept and slope models","treatment-by-time interaction","unbalanced repeated-measures diagnostics"],
        {"n_subjects":n,"scheduled_visits":[0,1,2,3,4],"visit_missing_probability_after_baseline":0.12,
         "fixed_effects":{"intercept":b0,"treatment":bt,"time":btime,"treatment_by_time":bint,
                          "age_centered_at_50":bage,"baseline_z":bbase},
         "random_intercept_sd":sd_intercept,"random_slope_sd":sd_slope,
         "random_effect_correlation":0.0,"residual_sd":sd_error},
        ["Visits after baseline are independently omitted with probability 0.12 (an MCAR-like teaching scenario).",
         "Random intercepts and slopes are independent by construction.",
         "The data do not represent a clinical trial."])

def make_meta(rng):
    rows, n, mu, tau = [], 40, 0.20, 0.18
    for i in range(1,n+1):
        nt,nc = rng.randint(100,500),rng.randint(100,500)
        p0 = rng.uniform(0.08,0.45)
        effect = rng.gauss(mu,tau)
        odds = p0/(1-p0)*math.exp(effect)
        p1 = odds/(1+odds)
        et = sum(rng.random()<p1 for _ in range(nt))
        ec = sum(rng.random()<p0 for _ in range(nc))
        logor = math.log(((et+0.5)*(nc-ec+0.5))/((nt-et+0.5)*(ec+0.5)))
        se = math.sqrt(1/(et+0.5)+1/(nt-et+0.5)+1/(ec+0.5)+1/(nc-ec+0.5))
        rows.append([f"Study-{i:02d}",nt,et,nc,ec,f"{logor:.8f}",f"{se:.8f}"])
    return write_dataset(
        "meta-analysis","Synthetic binary-outcome meta-analysis",
        "Artificial independent study summaries for fixed-effect and random-effects meta-analysis, generated with known mean and between-study heterogeneity.",
        ["study_id","n_treatment","events_treatment","n_control","events_control","log_odds_ratio_cc","standard_error_cc"],rows,
        ["fixed-effect meta-analysis","random-effects meta-analysis","between-study heterogeneity",
         "Cochran Q and I-squared","prediction intervals","forest plots"],
        {"n_studies":n,"true_mean_log_odds_ratio":mu,"true_between_study_sd_tau":tau,
         "study_effect_distribution":"Normal(mean, tau^2)","baseline_control_risk":"Uniform(0.08, 0.45)",
         "arm_sample_size":"Discrete uniform integer from 100 to 500",
         "effect_estimator":"Log odds ratio with 0.5 continuity correction in all four cells",
         "standard_error":"Wald standard error using the same 0.5 correction"},
        ["Observed estimates include binomial sampling error as well as between-study heterogeneity.",
         "The true generating mean and tau are reference parameters, not targets a single finite-sample estimate must equal.",
         "Continuity-corrected estimates are supplied for convenience; recomputation from counts is encouraged.",
         "All studies and participants are artificial."])

def make_numerical(rng):
    rows, n = [], 256
    for i in range(n):
        x=(i-(n-1)/2)/32
        y=3+2*x+rng.gauss(0,0.15)
        if i in {17,203}: y += 35
        response="NA" if i in {9,44,111,190} else f"{y:.12g}"
        # near_constant: 1e12 plus 0, 0.5, ..., 3. The steps are exact in binary64 (whose spacing near 1e12 is
        # 2^-13, about 1.2e-4) and repr writes them exactly, so the column varies by a relative 3e-12 (sd about 1):
        # a one-pass sum of squares loses it, a two-pass variance keeps it. (A step of 1e-4 is below that spacing
        # and was also rounded away by 12 significant digits: the first version of this column was constant.)
        rows.append([i+1,["A","B","C"][i%3],f"{x:.12g}",
                     f"{x+((i%5)-2)*1e-10:.12g}",
                     repr(1e12+(i%7)*0.5),f"{(i+1)*1e-150:.12g}",
                     f"{(i+1)*1e150:.12g}",response])
    return write_dataset(
        "numerical-stress","Synthetic numerical stress-test data",
        "Deterministic finite-valued fixture with near-collinearity, near-constant values, extreme scales, outliers, and explicit missing-value tokens.",
        ["row_id","group","x","x_almost_duplicate","near_constant","tiny_scale","huge_scale","response"],rows,
        ["numerical stability checks","missing-data handling","outlier diagnostics",
         "collinearity and rank detection","scale sensitivity","group summaries"],
        {"n":n,"seed":SEED,"near_constant_base":1e12,
         "near_constant_perturbation":"deterministic (row_id - 1) mod 7 times 0.5 (0 to 3), exact in binary64",
         "near_duplicate_perturbation":"deterministic +/- 2e-10",
         "tiny_scale":"row_id times 1e-150 (1e-150 to 2.56e-148)","huge_scale":"row_id times 1e150 (1e150 to 2.56e152)",
         "response_outlier_rows_1_based":[18,204],"response_missing_rows_1_based":[10,45,112,191]},
        ["Extreme-scale columns are separate stress-test variables and should not be blindly combined in one model.",
         "Near-duplicate columns are intentionally ill-conditioned; rank and tolerance policies affect results.",
         "The response column contains four literal NA tokens.",
         "This is a numerical test fixture, not a population sample."])


def make_air_quality(rng):
    """Synthetic hourly air-quality series with an exactly known regression signal."""
    from datetime import datetime, timedelta
    n = 9358
    start = datetime(2004, 3, 10)
    temps, rhs, raw = [], [], []
    for i in range(n):
        day = i / 24.0
        hour = i % 24
        temp = 18.0 + 8.0*math.sin(2*math.pi*day/365.25) + 4.0*math.sin(2*math.pi*hour/24 - 1.0)
        rh = 55.0 + 14.0*math.sin(2*math.pi*hour/24 + 0.7) + 5.0*math.cos(2*math.pi*day/31.0)
        temps.append(temp)
        rhs.append(rh)
        raw.append(math.sin(i*0.17320508075688773) + 0.37*math.cos(i*0.07106781186547524))
    # Remove the intercept, temperature, and humidity components from the
    # deterministic residual so the population/sample OLS coefficients are
    # exactly the declared coefficients (up to CSV rounding).
    mean_t, mean_r = sum(temps)/n, sum(rhs)/n
    tc, rc = [v-mean_t for v in temps], [v-mean_r for v in rhs]
    dot = lambda a,b: sum(x*y for x,y in zip(a,b))
    norm_t = dot(tc,tc)
    slope_r_t = dot(rc,tc)/norm_t
    r_orth = [r-slope_r_t*t for r,t in zip(rc,tc)]
    residual = raw[:]
    residual_mean = sum(residual)/n
    residual = [v-residual_mean for v in residual]
    proj_t = dot(residual,tc)/norm_t
    residual = [v-proj_t*t for v,t in zip(residual,tc)]
    proj_r = dot(residual,r_orth)/dot(r_orth,r_orth)
    residual = [v-proj_r*r for v,r in zip(residual,r_orth)]
    scale = math.sqrt(dot(residual,residual)/n)
    residual = [v/scale for v in residual]

    rows = []
    for i in range(n):
        dt = start + timedelta(hours=i)
        t, rh = temps[i], rhs[i]
        co = 2.0 + 0.035*t + 0.012*rh + 0.25*residual[i]
        c6h6 = max(0.1, 1.8 + 0.72*co + 0.08*math.sin(i/19))
        rows.append([
            dt.strftime("%d/%m/%Y"), dt.strftime("%H.%M.%S"),
            f"{co:.10f}", f"{900+18*co+2.2*t:.6f}",
            f"{110+22*math.sin(i/37):.6f}", f"{c6h6:.6f}",
            f"{650+24*c6h6+15*math.cos(i/29):.6f}",
            f"{80+31*co+8*math.sin(i/53):.6f}",
            f"{1050-5*co+12*math.cos(i/41):.6f}",
            f"{42+7*co+0.11*rh:.6f}",
            f"{950+3.5*rh+9*math.sin(i/61):.6f}",
            f"{700+14*co+0.9*rh+13*math.cos(i/47):.6f}",
            f"{t:.6f}", f"{rh:.6f}",
            f"{0.8+0.012*rh+0.002*t:.6f}"
        ])
    header = ["Date","Time","CO(GT)","PT08.S1(CO)","NMHC(GT)","C6H6(GT)",
              "PT08.S2(NMHC)","NOx(GT)","PT08.S3(NOx)","NO2(GT)",
              "PT08.S4(NO2)","PT08.S5(O3)","T","RH","AH"]
    return write_dataset(
        "air-quality-timeseries", "Synthetic Air Quality hourly time series",
        "Artificial hourly multi-sensor air-quality series shaped for time-series, correlation, and regression demonstrations; it is not a reconstruction of the excluded UCI measurements.",
        header, rows,
        ["hourly time-series exploration","daily and annual seasonality","correlation analysis",
         "multiple linear regression","sensor-variable relationships","trend visualization"],
        {"n_hours":n,"start":"2004-03-10 00:00:00","frequency":"hourly",
         "known_ols_model":"CO(GT) = 2.0 + 0.035*T + 0.012*RH + error",
         "true_coefficients":{"intercept":2.0,"T":0.035,"RH":0.012},
         "error":"deterministic, unit-standard-deviation residual orthogonal to intercept, T, and RH",
         "residual_sd":0.25,"seasonality":"deterministic annual, monthly, and daily sinusoidal components",
         "schema_note":"15 columns modeled on the general shape of the formerly considered Air Quality teaching dataset; all observations and values are newly generated"},
        ["This is wholly synthetic and is not sourced from, derived from, or a substitute measurement for the excluded UCI Air Quality dataset.",
         "The deliberately orthogonal residual makes the stated finite-sample OLS coefficients exactly recoverable, apart from decimal serialization.",
         "The simplified sensor relationships are pedagogical and should not be interpreted as atmospheric chemistry or real sensor calibration."])

def main():
    rng = random.Random(SEED)
    synthetic = [make_survival(rng),make_longitudinal(rng),make_meta(rng),make_numerical(rng),make_air_quality(rng)]
    catalog_path = ROOT / "datasets" / "catalog.json"
    catalog = json.loads(catalog_path.read_text(encoding="utf-8"))
    real = [item for item in catalog["datasets"] if item.get("origin") == "real"]
    catalog["datasets"] = real + synthetic
    catalog_path.write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(f"Generated {len(synthetic)} synthetic datasets; catalog now has {len(catalog['datasets'])} entries.")

if __name__ == "__main__":
    main()
