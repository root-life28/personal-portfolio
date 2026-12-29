---
recordId: project:awv-ecc
---

## Problem Statement

A standard soft-voting ensemble gives every member the same vote. That ignores two facts: some members are more accurate than others, and some make the same mistakes. AWV-ECC adjusts the vote for both.

## Technical Approach

Each base classifier receives a weight that rises as its error rate falls and shrinks as its errors correlate with those of other members. The weights are normalized to sum to one and applied to the members' predicted probabilities.

Error rates and correlations are estimated from out-of-fold predictions on the training data only, so no test information reaches the weights.

## Key Capabilities

- Adaptive weighting with error-correlation correction.
- Stratified cross-validation for out-of-fold error estimates.
- Scikit-learn-compatible classifier interface with configurable base estimators.
- Explicit handling of members with zero errors or constant error vectors.
- A script that reproduces the published protocol and compares against uniform voting and each individual classifier.

## Technologies and Methodology

The default ensemble combines Logistic Regression, Decision Tree, K-Nearest Neighbors, Random Forest, and XGBoost. The reproduction uses the 55 memory-forensics features of CIC-MalMem-2022, covering 15 malware families and 58,027 samples after deduplication.

## Reading the Results

The reproduction classified all 11,606 test samples correctly. Uniform soft voting, Random Forest, and XGBoost did the same, so this benchmark leaves too few errors to show whether the weighting helps.

The implementation also differs from the paper in two reported respects: its ensemble weights are more spread out, and its count of malware samples after deduplication is slightly lower.

## Limitations and Research Status

- The random stratified split places the same malware families in training and test data, so the result does not measure performance on unseen families.
- The experiment does not demonstrate superiority over uniform voting on this benchmark.
- The reported accuracy does not establish real-world malware detection performance.
