# Industrial telemetry quality and digital-twin learning lab

## Purpose

The `systems` topic now includes a deterministic, offline learning lab that connects data-quality screening to a read-only first-order thermal model. It supplements the existing PID parameter exploration; it does not replace it.

## Synthetic teaching dataset

The lab labels every row as synthetic. The fixed sample contains event time, receive time, asset identity, sensor identity, value, engineering unit and quality code. It deliberately includes a duplicate event, a late/out-of-order event, a stale row, a bad-quality row, a non-finite value, an unsupported unit and a future-dated event.

Only records that pass the UTC timestamp, identity, finite-value, unit, quality, future-skew and freshness gates are candidates for modelling. Exact repeated event keys retain the first row; conflicting values for the same asset, sensor and event time quarantine the entire event group. Out-of-order arrivals are retained and flagged, then the accepted series is sorted by source event time before modelling.

## Model and metrics

The accepted rows also expose receive latency (`receivedAt - sourceTimestamp`). P50 and P95 use the nearest-rank percentile method over non-negative latency samples only. A tolerated negative latency is excluded from those percentiles and reported as clock skew; timestamps materially earlier than source event time are rejected by the quality gate. This prevents clock disagreement from appearing as a negative network delay.

The teaching model is a first-order thermal response:

```text
T(t) = T∞ + (T₀ − T∞) exp(−t/τ)
```

Learners can change the time constant and steady-state temperature. The lab reports residuals as measured minus predicted and computes Bias, MAE, RMSE and maximum absolute error over accepted samples only.

## Boundaries

- All records are synthetic and deterministic; no real equipment, hydrogen system, database, external service or controller is connected.
- No learner data is stored or uploaded by this module.
- The metrics describe only this teaching sample. They are not calibration evidence, asset health findings, model qualification or predictive maintenance performance.
- This lab demonstrates event-time ordering and basic quality gates; it is not a full OPC UA/MQTT client, historian, stream processor or production data-ingestion service.
- The fixed example does not infer sensor uncertainty, clock synchronization quality, network delivery guarantees or model validity outside the stated teaching curve.
