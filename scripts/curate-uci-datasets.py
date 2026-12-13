#!/usr/bin/env python3
"""Download and curate the four approved UCI teaching datasets.

The upstream archives are fetched from UCI's public static download endpoint.
Each generated file is accompanied by provenance, CC BY 4.0 attribution,
archive/source SHA-256 digests, and a record of local transformations.
"""
from __future__ import annotations

import csv
import hashlib
import io
import json
import urllib.request
import zipfile
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "datasets" / "real"
LICENSE = "CC BY 4.0"
LICENSE_URL = "https://creativecommons.org/licenses/by/4.0/"
UCI = "https://archive.ics.uci.edu/static/public"

SOURCES = {
    "iris": {
        "url": f"{UCI}/53/iris.zip",
        "doi": "10.24432/C56C76",
        "citation": "Fisher, R. A. (1936). Iris [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C56C76",
    },
    "wine": {
        "url": f"{UCI}/186/wine+quality.zip",
        "doi": "10.24432/C56S3T",
        "citation": "Cortez, P., Cerdeira, A., Almeida, F., Matos, T., & Reis, J. (2009). Wine Quality [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C56S3T",
    },
    "student": {
        "url": f"{UCI}/320/student.zip",
        "doi": "10.24432/C5TG7T",
        "citation": "Cortez, P. (2008). Student Performance [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C5TG7T",
    },
    "bank": {
        "url": f"{UCI}/222/bank+marketing.zip",
        "doi": "10.24432/C5K306",
        "citation": "Moro, S., Rita, P., & Cortez, P. (2014). Bank Marketing [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C5K306",
    },
}

def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()

def fetch_archive(key: str) -> tuple[zipfile.ZipFile, str]:
    request = urllib.request.Request(SOURCES[key]["url"], headers={"User-Agent": "rStats.js-dataset-curation/1.0"})
    with urllib.request.urlopen(request, timeout=90) as response:
        raw = response.read()
    return zipfile.ZipFile(io.BytesIO(raw)), digest(raw)

def member(zf: zipfile.ZipFile, suffix: str) -> bytes:
    matches = [n for n in zf.namelist() if n.lower().endswith(suffix.lower()) and not n.endswith("/")]
    if len(matches) != 1:
        raise RuntimeError(f"Expected exactly one {suffix!r} in archive; found {matches}")
    return zf.read(matches[0])

def parse_csv(raw: bytes, delimiter: str = ",", header: bool = True):
    text = raw.decode("utf-8-sig")
    rows = list(csv.reader(io.StringIO(text), delimiter=delimiter))
    rows = [r for r in rows if r and any(v.strip() for v in r)]
    if header:
        return rows[0], rows[1:]
    return None, rows

def write_csv(path: Path, header: list[str], rows: list[list[str]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8", newline="") as f:
        writer = csv.writer(f, lineterminator="\n")
        writer.writerow(header)
        writer.writerows(rows)

def write_record(dataset_id: str, name: str, file_path: str, rows: list[list[str]],
                 header: list[str], source_key: str, source_file: str,
                 transformations: list[str], suggested: list[str], description: str):
    directory = DATA / dataset_id
    output = ROOT / "datasets" / file_path
    write_csv(output, header, rows)
    csv_bytes = output.read_bytes()
    source = SOURCES[source_key]
    metadata = {
        "id": dataset_id, "name": name, "description": description,
        "format": "csv", "file": file_path, "rows": len(rows),
        "columns": len(header), "columnNames": header,
        "missingValues": sum(1 for row in rows for value in row if value.strip() in {"", "NA", "N/A", "?"}),
        "license": LICENSE, "licenseUrl": LICENSE_URL, "origin": "real",
        "sourceRepository": "https://archive.ics.uci.edu/",
        "sourceDatasetUrl": f"https://archive.ics.uci.edu/dataset/{ {'iris':53,'wine':186,'student':320,'bank':222}[source_key] }",
        "sourceDoi": source["doi"], "sourceArchiveUrl": source["url"],
        "sourceArchiveSha256": ARCHIVE_HASHES[source_key],
        "sourceFile": source_file, "sourceFileSha256": SOURCE_HASHES[(source_key, source_file)],
        "localFileSha256": digest(csv_bytes), "transformations": transformations,
        "suggestedAnalyses": suggested,
        "retrievedAt": RETRIEVED_AT,
    }
    (directory / "metadata.json").write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    notice = f"""# {name} — data notice

- Source: UCI Machine Learning Repository
- Dataset page: {metadata['sourceDatasetUrl']}
- DOI: https://doi.org/{source['doi']}
- Upstream archive: {source['url']}
- Archive SHA-256: `{ARCHIVE_HASHES[source_key]}`
- Source member: `{source_file}`
- Source member SHA-256: `{SOURCE_HASHES[(source_key, source_file)]}`
- Retrieved: {RETRIEVED_AT}
- Local CSV SHA-256: `{digest(csv_bytes)}`

## Attribution

{source['citation']}

## License

The UCI dataset page identifies this dataset as **Creative Commons Attribution 4.0 International (CC BY 4.0)**. It is included under that dataset-specific license, not under the rStats.js repository's MIT license. Reusers must provide appropriate credit, link to the license, and indicate changes. No endorsement by the original creators is implied.

License: {LICENSE_URL}

## Transformations

""" + "".join(f"- {item}\n" for item in transformations) + """
The metadata file records the schema, row and column counts, suggested analyses, source digests, and local file digest. The local CSV is a derived distribution copy; consult the UCI source for the authoritative original.
"""
    (directory / "NOTICE.md").write_text(notice, encoding="utf-8")

ARCHIVE_HASHES: dict[str, str] = {}
SOURCE_HASHES: dict[tuple[str, str], str] = {}
RETRIEVED_AT = datetime.now(timezone.utc).replace(microsecond=0).isoformat()

# Fetch and validate all four archives before writing any dataset.
archives = {}
for key in SOURCES:
    zf, archive_hash = fetch_archive(key)
    archives[key] = zf
    ARCHIVE_HASHES[key] = archive_hash

# Iris: original UCI file has no header.
raw = member(archives["iris"], "iris.data")
SOURCE_HASHES[("iris", "iris.data")] = digest(raw)
_, iris_rows = parse_csv(raw, header=False)
iris_header = ["sepal_length", "sepal_width", "petal_length", "petal_width", "species"]
if len(iris_rows) != 150 or any(len(r) != 5 for r in iris_rows):
    raise RuntimeError("Unexpected Iris data shape")
write_record("iris", "Iris", "real/iris/data.csv", iris_rows, iris_header, "iris", "iris.data",
             ["Added descriptive column names; observation values and order are unchanged."],
             ["descriptive statistics", "correlation", "one-way ANOVA", "MANOVA", "PCA", "discriminant analysis", "clustering"],
             "Classic measurements of 150 iris flowers from three species.")

# Wine Quality: combine the red and white source tables and add an explicit type column.
wine_header = None
wine_rows = []
wine_source_payload = []
for color, filename in [("red", "winequality-red.csv"), ("white", "winequality-white.csv")]:
    raw = member(archives["wine"], filename)
    SOURCE_HASHES[("wine", filename)] = digest(raw)
    wine_source_payload.append(raw)
    header, rows = parse_csv(raw, delimiter=";")
    if wine_header is None:
        wine_header = header
    elif header != wine_header:
        raise RuntimeError("Wine Quality source schemas differ")
    wine_rows.extend([[color] + row for row in rows])
SOURCE_HASHES[("wine", "winequality-red.csv + winequality-white.csv")] = digest(b"\0".join(wine_source_payload))
wine_header = ["wine_type"] + wine_header
if len(wine_rows) != 6497:
    raise RuntimeError("Unexpected Wine Quality row count")
write_record("wine-quality", "Wine Quality (red and white combined)", "real/wine-quality/data.csv",
             wine_rows, wine_header, "wine", "winequality-red.csv + winequality-white.csv",
             ["Converted the original semicolon-separated tables to comma-separated CSV.",
              "Combined the red (1,599 rows) and white (4,898 rows) tables and added a wine_type column (red/white).",
              "All original measurement and quality values are retained."],
             ["descriptive statistics", "correlation", "multiple regression", "ordinal regression", "group comparisons", "outlier analysis", "model diagnostics"],
             "Physicochemical measurements and sensory quality scores for Portuguese vinho verde wines.")

# Student Performance: preserve math and Portuguese cohorts as separate files/records.
for suffix, filename, label in [("math", "student-mat.csv", "Mathematics"), ("portuguese", "student-por.csv", "Portuguese language")]:
    raw = member(archives["student"], filename)
    SOURCE_HASHES[("student", filename)] = digest(raw)
    header, rows = parse_csv(raw, delimiter=";")
    if len(rows) != 395 or len(header) != 33:
        raise RuntimeError(f"Unexpected Student Performance shape for {filename}: {len(rows)} x {len(header)}")
    write_record(f"student-performance-{suffix}", f"Student Performance — {label}",
                 f"real/student-performance-{suffix}/data.csv", rows, header, "student", filename,
                 ["Converted the original semicolon-separated file to comma-separated CSV.",
                  "Kept the subject-specific cohort separate; no attempt was made to deduplicate students across subjects."],
                 ["descriptive statistics", "multiple regression", "ANOVA", "interaction analysis", "categorical analysis"],
                 f"Secondary-school student attributes and grades for the {label.lower()} course.")

# Bank Marketing: use the full 45,211-observation dataset, not the smaller sample.
raw = member(archives["bank"], "bank-full.csv")
SOURCE_HASHES[("bank", "bank-full.csv")] = digest(raw)
bank_header, bank_rows = parse_csv(raw, delimiter=";")
if len(bank_rows) != 45211 or len(bank_header) != 17:
    raise RuntimeError(f"Unexpected Bank Marketing shape: {len(bank_rows)} x {len(bank_header)}")
write_record("bank-marketing", "Bank Marketing (full)", "real/bank-marketing/data.csv",
             bank_rows, bank_header, "bank", "bank-full.csv",
             ["Converted the original semicolon-separated file to comma-separated CSV.",
              "Selected bank-full.csv (45,211 observations), not the smaller bank.csv sample; values and row order are unchanged."],
             ["frequency tables", "chi-square tests", "logistic regression", "ROC/AUC", "class-imbalance analysis"],
             "Portuguese bank direct-marketing campaign records and term-deposit subscription outcomes.")

# Rebuild the machine-readable catalog from the generated metadata.
catalog = []
for metadata_path in sorted(DATA.glob("*/metadata.json")):
    m = json.loads(metadata_path.read_text(encoding="utf-8"))
    catalog.append({
        "id": m["id"], "name": m["name"], "file": m["file"], "format": m["format"],
        "rows": m["rows"], "columns": m["columns"], "license": m["license"],
        "licenseUrl": m["licenseUrl"], "origin": m["origin"],
        "sourceRepository": m["sourceRepository"], "sourceDoi": m.get("sourceDoi"),
        "metadata": str(metadata_path.relative_to(ROOT / "datasets")),
        "notice": str((metadata_path.parent / "NOTICE.md").relative_to(ROOT / "datasets")),
    })
# Keep the existing CC0 Palmer Penguins entry intact.
penguins = {
    "id": "palmer-penguins", "name": "Palmer Archipelago penguins (simplified)",
    "file": "real/palmer-penguins/data.csv", "format": "csv", "rows": 344, "columns": 8,
    "license": "CC0-1.0", "licenseUrl": "https://creativecommons.org/publicdomain/zero/1.0/",
    "origin": "real", "sourceRepository": "https://github.com/allisonhorst/palmerpenguins",
    "sourceCommit": "8957207b78d6ccd1b4654a9dd9c9041b657478ab",
    "sourceFile": "inst/extdata/penguins.csv", "metadata": "real/palmer-penguins/metadata.json",
    "notice": "real/palmer-penguins/NOTICE.md",
}
catalog.insert(0, penguins)
(ROOT / "datasets" / "catalog.json").write_text(
    json.dumps({"schemaVersion": 1, "datasets": catalog}, ensure_ascii=False, indent=2) + "\n",
    encoding="utf-8")

print(f"Generated {len(catalog)} catalog entries (including existing Palmer Penguins).")
