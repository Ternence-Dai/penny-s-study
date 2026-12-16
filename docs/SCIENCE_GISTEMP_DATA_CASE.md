# NASA GISTEMP v4 climate lesson data case

## Dataset identity

- Provider: NASA Goddard Institute for Space Studies (GISS), GISTEMP v4.
- Series: global combined land-surface air and sea-surface water temperature anomaly, Land-Ocean Temperature Index (L-OTI).
- CSV endpoint: `https://data.giss.nasa.gov/gistemp/tabledata_v4/GLB.Ts+dSST.csv`
- Official landing page: https://data.giss.nasa.gov/gistemp/
- Field guide and download page: https://data.giss.nasa.gov/gistemp/data_v4.html
- Unit: degrees Celsius anomaly (°C), not absolute surface temperature.
- Baseline: 1951–1980 mean.
- Annual aggregation: `J-D` (January–December). The CSV also carries monthly columns, `D-N` and seasonal means.
- Update model: NASA describes GISTEMP as updated about monthly, with late observations and quality-control revisions incorporated into the historical series.

## Data handling

The Pages Function `/api/gistemp` is a read-only proxy to one fixed NASA CSV URL. It accepts GET only, does not forward user-supplied URL parameters, does not follow redirects, aborts after 12 seconds, and rejects responses above 256 KB or without the expected data title and columns. Its response is cached at the edge for 30 minutes with stale-while-revalidate.

The browser parser:
1. Removes the UTF-8 BOM if present and locates the `Year` field header after the dataset title line.
2. Requires the year, twelve month columns, and `J-D` annual field.
3. Treats `***` and empty cells as missing rather than zero.
4. Checks chronological order, unique years, row width, expected year range, and plausible temperature-anomaly bounds.
5. Shows only complete annual `J-D` values in the trend series; incomplete current-year records are excluded.
6. Computes a five-year moving average only for five consecutive complete years.

No historical values are hardcoded as demonstration data. After a successful source validation, the exact CSV and its retrieval timestamp are retained in this browser's local storage so the case can still be studied offline. A later network failure may use this verified local copy, but the UI explicitly labels it as a local cache and shows when it was retrieved. If no verified local copy exists, the lesson shows an explicit error and a link to the official NASA source.

## Interpretation boundary

An anomaly is a deviation from the selected reference period. A value such as +1 °C means one degree Celsius above the 1951–1980 reference mean for the defined global land-ocean series; it does not mean the planet's absolute temperature is 1 °C. It is not the same baseline as 1850–1900 pre-industrial estimates. The lesson explicitly warns against treating the GISTEMP baseline as interchangeable with pre-industrial baselines or local weather observations.

The difference between the first and latest valid annual anomalies is a descriptive difference between two points in this product. It is not, by itself, a causal estimate, attribution result, or uncertainty interval.

## License and attribution

Use the official NASA GISS download page as the controlling source for the data product and cite NASA GISS/GISTEMP. The app fetches the live official source rather than republishing a copied CSV snapshot. Users should follow NASA's current citation guidance and avoid implying NASA endorsement.

## Tests

- `test/nasa-gistemp-proxy.test.js`: fixed upstream, method validation, redirect handling, payload size, schema, upstream failure, and timeout behavior.
- `test/science-climate-case.test.js`: CSV parsing, missing current-year values, strict chronology, bounds, moving average, and provenance language.
- `test/browser-smoke.test.js`: climate lesson rendering, mocked source response, timeline chart, and live year selection.
