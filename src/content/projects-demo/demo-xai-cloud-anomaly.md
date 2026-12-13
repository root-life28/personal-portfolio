---
recordId: project:demo-xai-cloud-anomaly
---

> **Local Demo Notice:** This case study is a development-only sample loaded from `src/content/projects-demo/`. It is excluded from production builds and does not represent verified production benchmarks.

## Problem Framing

Modern cloud-hosted applications emit high-volume application logs, request traces, and runtime system metrics across distributed services. Black-box anomaly detectors frequently trigger false positives without exposing actionable root-cause evidence for security engineers.

## Architecture Overview

- **Telemetry Ingestion Pipeline:** Normalizes HTTP access events, container metrics, and runtime security signals into time-windowed feature vectors.
- **ML Detection Layer:** Evaluates incoming windows using lightweight ensemble anomaly scorers tuned for bounded tail latency.
- **Explainable Attribution Layer:** Computes local feature attributions (e.g., SHAP-style contributions) so every alert carries human-readable top contributing telemetry signals.
- **Monitoring, Alerts & Dashboard:** Routes structured explanations into alerting queues and operational dashboards for triage.

## Illustrative Evaluation Notes

All numeric metrics shown in the local demo preview (`0.94` sample F1, `14 ms` sample latency, `1.2%` sample FPR) are strictly illustrative placeholders intended to validate layout typography, visual hierarchy, and responsive alignment before owner-verified project records are supplied.
