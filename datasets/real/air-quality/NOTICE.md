# Air Quality — data notice

- Source: UCI Machine Learning Repository
- Dataset page: https://archive.ics.uci.edu/dataset/360/air%20quality
- DOI: https://doi.org/10.24432/C59K5F
- Download: https://archive.ics.uci.edu/static/public/360/data.csv
- Source file: `data.csv`
- Source CSV SHA-256: `4c42e4729e876dfdecf3bfb0ed658f2bdfb2b3007da496440d303260a97733e5`
- Retrieved: 2026-12-13T14:48:15+00:00
- Local CSV SHA-256: `4c42e4729e876dfdecf3bfb0ed658f2bdfb2b3007da496440d303260a97733e5`

## Attribution

Vito, S. (2008). Air Quality [Dataset]. UCI Machine Learning Repository. https://doi.org/10.24432/C59K5F

## License

The UCI dataset page identifies this dataset as **Creative Commons Attribution 4.0 International (CC BY 4.0)**. It is included under that dataset-specific license, not under the rStats.js repository's MIT license. Reusers must provide appropriate credit, link to the license, and indicate changes. No endorsement by the original creators is implied.

License: https://creativecommons.org/licenses/by/4.0/

## Transformations

- Re-serialized the official UCI CSV as UTF-8 comma-separated CSV. The original time fields and -200 missing-value sentinel are retained; convert -200 to missing before analyses where appropriate.

The metadata file records the schema, dimensions, missing-value count, suggested analyses, source digest, and local file digest. The local CSV is a distribution copy; consult UCI for the authoritative source.
