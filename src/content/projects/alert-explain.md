---
recordId: project:alert-explain
---

## Problem Statement

"Malware, 99.9%" is not something a person can check. Someone has to decide whether to take a machine off the network, and an alert that states what it is based on can be compared with a second source or recognized as a false alarm.

## Technical Approach

The library takes a fitted XGBoost classifier, its feature names, and a set of known-clean reference samples. For each alert it computes exact TreeSHAP contributions, which add up to the model output, then compares each influential measurement with its typical range on clean machines.

A glossary converts technical feature names into plain language. For example, `malfind.ninjections` becomes the number of memory regions that look like injected code.

## Key Capabilities

- Ranked evidence supporting the malware prediction.
- Counter-evidence that pointed toward a clean machine.
- Comparison with the 5th to 95th percentile of benign reference samples.
- Suggested follow-up checks for each area of evidence.
- HTML, Markdown, and structured JSON output.
- Alert files that csf-malware-triage can read directly.

## Methodology

Example reports come from CIC-MalMem-2022. For Conti, Gator, and Emotet, a detector was trained without that family and then asked to explain samples of it.

## Reading the Results

All 5,944 samples from the three families were detected. The explanations show why that figure needs caution: in the Conti example, the strongest evidence was a system-wide count of Windows services, not injected code. That difference may come from the malware or from how the snapshots were collected.

## Limitations and Research Status

- SHAP explains the model's behavior, not what the malware caused.
- Benign reference samples must represent the environment where the reports are used.
- Only XGBoost classifiers are currently supported.
- The investigation recommendations have not been validated with IT professionals.
- The benchmark results are not evidence of production readiness.
