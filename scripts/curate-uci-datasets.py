#!/usr/bin/env python3
"""Fetch, validate, and document the UCI real-world teaching datasets.

Run from the repository root, before scripts/generate-synthetic-datasets.py (this script rewrites
datasets/catalog.json with the real datasets only; the generator appends the synthetic ones).
"""
from __future__ import annotations

import csv
import hashlib  # source and distribution integrity digests
import io
import json
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "datasets" / "real"
LICENSE = "CC BY 4.0"
LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/"
RETRIEVED_AT = datetime.now(timezone.utc).replace(microsecond=0).isoformat()

SOURCES = [
    {
        "id": "iris", "uci_id": 53, "slug": "iris", "name": "Iris",
        "doi": "10.24432/C56C76", "rows": 150, "columns": 5,
        "citation": "Fisher, R. A. (1936). Iris [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C56C76",
        "analyses": ["descriptive statistics", "correlation", "one-way ANOVA", "MANOVA", "PCA", "discriminant analysis", "clustering"],
        "description": "Classic measurements of 150 iris flowers from three species.",
        "transformations": ["Re-serialized the official UCI CSV as UTF-8 comma-separated CSV; column names, observations, and row order are retained."],
    },
    {
        "id": "wine-quality", "uci_id": 186, "slug": "wine+quality", "name": "Wine Quality",
        "doi": "10.24432/C56S3T", "rows": 6497, "columns": 13,
        "citation": "Cortez, P., Cerdeira, A., Almeida, F., Matos, T., & Reis, J. (2009). Wine Quality [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C56S3T",
        "analyses": ["descriptive statistics", "correlation", "multiple regression", "ordinal regression", "group comparisons", "outlier analysis", "model diagnostics"],
        "description": "Physicochemical measurements and sensory quality scores for red and white Portuguese vinho verde wines.",
        "transformations": ["Re-serialized the official UCI CSV as UTF-8 comma-separated CSV; the original color column identifies red and white wines. Column names, observations, and row order are retained."],
    },
    {
        "id": "student-performance", "uci_id": 320, "slug": "student+performance", "name": "Student Performance",
        "doi": "10.24432/C5TG7T", "rows": 649, "columns": 33,
        "citation": "Cortez, P. (2008). Student Performance [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C5TG7T",
        "analyses": ["descriptive statistics", "multiple regression", "ANOVA", "interaction analysis", "categorical analysis"],
        "description": "Secondary-school student attributes and Portuguese-language course grades.",
        "transformations": ["Re-serialized the official UCI data.csv as UTF-8 comma-separated CSV; column names, observations, and row order are retained. This UCI download is the 649-row Portuguese-course table."],
    },
    {
        "id": "metro-interstate-traffic-volume", "uci_id": 492, "slug": "metro+interstate+traffic+volume", "name": "Metro Interstate Traffic Volume",
        "doi": "10.24432/C5X60B", "rows": 48204, "columns": 9,
        "citation": "Hogue, J. (2019). Metro Interstate Traffic Volume [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C5X60B",
        "analyses": ["time series exploration", "trend and seasonality", "autocorrelation", "regression", "forecasting", "holiday and weather effects"],
        "description": "Hourly westbound I-94 traffic volume with weather and holiday variables from the Minneapolis–St Paul area.",
        "transformations": ["Re-serialized the official UCI CSV as UTF-8 comma-separated CSV; all nine columns and chronological source records are retained."],
    },
    {
        "id": "breast-cancer-wisconsin-diagnostic", "uci_id": 17, "slug": "breast-cancer-wisconsin-diagnostic", "name": "Breast Cancer Wisconsin (Diagnostic)",
        "doi": "10.24432/C5DW2B", "rows": 569, "columns": 32,
        "citation": "Wolberg, W., Mangasarian, O., Street, N., & Street, W. (1993). Breast Cancer Wisconsin (Diagnostic) [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C5DW2B",
        "analyses": ["logistic regression", "classification", "ROC/AUC", "sensitivity and specificity", "PCA", "discriminant analysis"],
        "description": "Fine-needle aspirate nuclear measurements with benign/malignant diagnostic labels; for statistical education, not clinical use.",
        "transformations": ["Re-serialized the official UCI CSV as UTF-8 comma-separated CSV; the sample identifier and diagnosis label are retained."],
    },
    {
        "id": "bank-marketing", "uci_id": 222, "slug": "bank+marketing", "name": "Bank Marketing",
        "doi": "10.24432/C5K306", "rows": 45211, "columns": 17,
        "citation": "Moro, S., Rita, P., & Cortez, P. (2014). Bank Marketing [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C5K306",
        "analyses": ["frequency tables", "chi-square tests", "logistic regression", "ROC/AUC", "class-imbalance analysis"],
        "description": "Portuguese bank direct-marketing campaign records and term-deposit subscription outcomes.",
        "transformations": ["Re-serialized the official UCI data.csv as UTF-8 comma-separated CSV; column names, observations, and row order are retained. UCI missing-value tokens such as NaN are preserved."],
    },
]

def sha256(raw: bytes) -> str:
    return hashlib.sha256(raw).hexdigest()

def fetch(source: dict) -> bytes:
    url = f"https://archive.ics.uci.edu/static/public/{source['uci_id']}/data.csv"
    request = urllib.request.Request(url, headers={"User-Agent": "rStats.js-dataset-curation/1.0"})
    with urllib.request.urlopen(request, timeout=120) as response:
        return response.read()

def parse(raw: bytes):
    text = raw.decode("utf-8-sig")
    table = list(csv.reader(io.StringIO(text)))
    table = [row for row in table if row and any(value.strip() for value in row)]
    if not table:
        raise RuntimeError("UCI returned an empty CSV")
    header, rows = table[0], table[1:]
    if any(len(row) != len(header) for row in rows):
        raise RuntimeError("Inconsistent CSV row width")
    return header, rows

def write_csv(path: Path, header: list[str], rows: list[list[str]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="") as stream:
        writer = csv.writer(stream, lineterminator="\n")
        writer.writerow(header)
        writer.writerows(rows)

catalog = []
for source in SOURCES:
    source_url = f"https://archive.ics.uci.edu/dataset/{source['uci_id']}/{source['slug']}"
    download_url = f"https://archive.ics.uci.edu/static/public/{source['uci_id']}/data.csv"
    raw = fetch(source)
    source_hash = sha256(raw)
    header, rows = parse(raw)
    if len(rows) != source["rows"] or len(header) != source["columns"]:
        raise RuntimeError(
            f"{source['id']}: expected {source['rows']} x {source['columns']}, "
            f"got {len(rows)} x {len(header)}"
        )

    output_rel = f"real/{source['id']}/data.csv"
    output = ROOT / "datasets" / output_rel
    write_csv(output, header, rows)
    local_hash = sha256(output.read_bytes())
    missing = sum(
        1 for row in rows for value in row
        if value.strip().lower() in ({"", "na", "n/a", "nan", "?"} | set(source.get("missingTokens", [])))
    )
    metadata = {
        "id": source["id"], "name": source["name"], "description": source["description"],
        "format": "csv", "file": output_rel, "rows": len(rows), "columns": len(header),
        "columnNames": header, "missingValues": missing,
        "license": LICENSE, "licenseUrl": LICENSE_URL, "origin": "real",
        "sourceRepository": "https://archive.ics.uci.edu/",
        "sourceDatasetUrl": source_url, "sourceDoi": source["doi"],
        "sourceFile": "data.csv", "sourceDownloadUrl": download_url,
        "sourceFileSha256": source_hash, "localFileSha256": local_hash,
        "missingValueCodes": source.get("missingTokens", []),
        "transformations": source["transformations"],
        "suggestedAnalyses": source["analyses"], "retrievedAt": RETRIEVED_AT,
    }
    directory = DATA / source["id"]
    (directory / "metadata.json").write_text(
        json.dumps(metadata, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    notice = f"""# {source['name']} — data notice

- Source: UCI Machine Learning Repository
- Dataset page: {source_url}
- DOI: https://doi.org/{source['doi']}
- Download: {download_url}
- Source file: `data.csv`
- Source CSV SHA-256: `{source_hash}`
- Retrieved: {RETRIEVED_AT}
- Local CSV SHA-256: `{local_hash}`

## Attribution

{source['citation']}

## License

The UCI dataset page identifies this dataset as **Creative Commons Attribution 4.0 International (CC BY 4.0)**. It is included under that dataset-specific license, not under the rStats.js repository's MIT license. Reusers must provide appropriate credit, link to the license, and indicate changes. No endorsement by the original creators is implied.

License: {LICENSE_URL}

## Transformations

""" + "".join(f"- {item}\n" for item in source["transformations"]) + """
The metadata file records the schema, dimensions, missing-value count, suggested analyses, source digest, and local file digest. The local CSV is a distribution copy; consult UCI for the authoritative source.
"""
    (directory / "NOTICE.md").write_text(notice, encoding="utf-8")

    catalog.append({
        "id": source["id"], "name": source["name"], "file": output_rel,
        "format": "csv", "rows": len(rows), "columns": len(header),
        "license": LICENSE, "licenseUrl": LICENSE_URL, "origin": "real",
        "sourceRepository": "https://archive.ics.uci.edu/",
        "sourceDoi": source["doi"],
        "metadata": f"real/{source['id']}/metadata.json",
        "notice": f"real/{source['id']}/NOTICE.md",
    })

# Preserve the existing Palmer Penguins record and its independent CC0 terms.
catalog.insert(0, {
    "id": "palmer-penguins",
    "name": "Palmer Archipelago penguins (simplified)",
    "file": "real/palmer-penguins/data.csv",
    "format": "csv", "rows": 344, "columns": 8,
    "license": "CC0-1.0",
    "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/",
    "origin": "real",
    "sourceRepository": "https://github.com/allisonhorst/palmerpenguins",
    "sourceCommit": "8957207b78d6ccd1b4654a9dd9c9041b657478ab",
    "sourceFile": "inst/extdata/penguins.csv",
    "metadata": "real/palmer-penguins/metadata.json",
    "notice": "real/palmer-penguins/NOTICE.md",
})
(ROOT / "datasets" / "catalog.json").write_text(
    json.dumps({"schemaVersion": 1, "datasets": catalog}, ensure_ascii=False, indent=2) + "\n",
    encoding="utf-8",
)
print(f"Generated {len(catalog)} catalog entries.")
