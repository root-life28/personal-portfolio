---
recordId: project:demo-intelligent-document-processing
---

> **Local Demo Notice:** This case study is a development-only sample loaded from `src/content/projects-demo/`. It is excluded from production builds.

## System Objective

Enterprise and academic workflows often rely on multi-page PDF documents whose layouts vary across issuers. This sample architecture demonstrates a deterministic multi-stage pipeline that transforms raw documents into schema-validated structured records.

## Core Pipeline Stages

- **Layout-Aware OCR:** Segments headers, key-value blocks, and tabular regions while preserving spatial bounding-box coordinates.
- **Entity Extraction:** Classifies extracted text spans into typed domain fields with per-field confidence scores.
- **Schema Validation & Human Review Routing:** Validates outputs against strict JSON contracts and flags low-confidence fields for manual verification.

## Operational Focus

- Reproducible extraction runs with versioned schema definitions.
- Clear audit trails linking every extracted field back to its source page region.
