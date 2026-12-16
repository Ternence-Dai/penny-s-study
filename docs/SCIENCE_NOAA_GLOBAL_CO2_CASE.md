# NOAA global annual CO₂ data learning case

## Dataset identity and provenance

- Provider: NOAA Global Monitoring Laboratory (GML), Trends in CO₂.
- Series: globally averaged marine-surface annual mean atmospheric CO₂.
- Official data page: https://www.gml.noaa.gov/ccgg/trends/gl_data.html
- Fixed CSV endpoint: https://www.gml.noaa.gov/webdata/ccgg/trends/co2/co2_annmean_gl.csv
- Fields: `year,mean,unc`.
- `mean`: annual mean CO₂ mole fraction in dry air, expressed in µmol/mol or ppm.
- `unc`: NOAA-published uncertainty estimate for the annual mean, in ppm.
- Citation: Lan, X., Tans, P. and K.W. Thoning, *Trends in globally-averaged CO₂ determined from NOAA Global Monitoring Laboratory measurements*, Version 2026-11, DOI https://doi.org/10.15138/9N0H-ZH07.

## Data handling

The Pages Function `/api/noaa-global-co2` uses one fixed NOAA CSV endpoint. It accepts GET only, rejects redirects, aborts after 12 seconds, limits the response to 128 KB, and rejects the response unless the expected `year,mean,unc` schema and a plausible chronological record series are present. Edge caching is set to 30 minutes with stale-while-revalidate.

The browser parser skips NOAA metadata/comment lines, requires the three named columns, validates strictly increasing years and plausible ppm/uncertainty bounds, and refuses to draw a chart from fewer than ten valid annual records. The `mean` and `unc` fields retain their original ppm units.

After successful validation, the original CSV and retrieval timestamp are saved in local storage. On a later network failure the verified cache may be used and is explicitly labelled as a local cache. With no valid network response or cache, the case displays an error; it never fills the chart with fabricated values.

## Interpretation boundaries

- ppm is a dry-air mole fraction (µmol/mol), not a mass of CO₂ emitted during a year.
- Annual mean concentration is a state/stock indicator, not an emissions flow and not the annual growth rate.
- The uncertainty column is retained and shown in ppm; it is not silently converted into a 95% interval.
- This global marine-surface product is not the same thing as a single-site Mauna Loa record.
- NOAA CO₂ concentration and NASA GISTEMP temperature anomaly are different physical quantities with different units and data definitions. They use separate axes/charts. Their co-movement alone is not a causal proof; interpretation should incorporate radiative physics, carbon-cycle processes, and independent evidence.
- NOAA notes that recent annual values can be revised following calibration and quality-control procedures.

## Tests

- `test/noaa-global-co2-proxy.test.js`: fixed endpoint, GET-only method, response limits, schema, chronology, redirects, upstream errors and timeouts.
- `test/science-noaa-global-co2-case.test.js`: parser, units, validation bounds, local verified cache and instructional boundaries.
- `test/browser-smoke.test.js`: climate lesson rendering, mocked official-shaped records, accessible graph and live year selection.
