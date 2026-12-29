---
recordId: project:web-request-anomaly
---

## Problem Statement

Signature-based web filtering needs a rule for each known attack, and a supervised classifier needs labeled attacks that a small site rarely has. What a site does have is its own normal traffic. This project asks how much can be detected from that alone, in a form a web developer can check.

## Technical Approach

The detector records, for each page, which parameters it normally receives, and for each parameter the longest value and the kinds of characters seen. A new request earns points for each departure from that profile. A score of zero means the request matches it.

There is no separate explanation step. Each point corresponds to a specific finding, such as a parameter containing characters never seen in that field, so the detection logic is the explanation.

## Key Capabilities

- Learns from normal traffic only, without labeled attacks.
- Detects unknown endpoints and unexpected or missing parameters.
- Detects unusual characters and overlong parameter values.
- Produces a readable reason for every finding.
- Compares against an Isolation Forest baseline on the same information.

## Methodology

The profile was fitted on 28,800 normal requests from the CSIC 2010 HTTP dataset, with 7,200 more held back to set thresholds. The test files, containing 36,000 normal and 25,065 anomalous requests, were scored once.

## Reading the Results

The profile detected 24,218 anomalous requests with 4 false alarms, about 0.11 per 1,000 normal requests. On the same information, the Isolation Forest baseline detected 26.0% at a calibration budget of 10 false alarms per 1,000.

The remaining 847 anomalous requests scored zero. Their names, characters, and lengths all matched normal traffic, so a profile of form cannot see them.

## Limitations and Research Status

- Evaluated on one historical dataset and one application, whose traffic is more regular than live traffic.
- JSON bodies, multipart uploads, headers, and cookies are not parsed.
- Each request is judged alone, so multi-request and rate-based abuse is not detected.
- Malicious requests that look syntactically normal may be missed.
- This is a research prototype, not a deployed web application firewall or a production security product.
