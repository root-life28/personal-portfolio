---
recordId: project:malmem-family-holdout
---

## Problem Statement

Malware detectors evaluated by random cross-validation often report accuracy close to 100%. Under a random split, samples of the same family sit in both the training and the test data, so the score says little about a family the detector has never encountered. Attackers deploy new families, which makes that the more useful question.

## Technical Approach

Every sample of a malware family is removed from training, a new AWV-ECC ensemble is trained on the remaining families, and the detector is scored on the family it did not see. This is repeated for all 15 families, then for each of the three malware categories.

The splits, measures, and decision criteria were fixed in a written protocol before any held-out result was computed. A family passes when detection is at least 95% with no more than 5 false positives per 1,000 benign samples. All runs share one benign test partition.

## Key Capabilities

- Leave-one-family-out and leave-one-category-out validation.
- Pre-specified protocol and decision criteria.
- Expected calibration error and Brier score for each run.
- TreeSHAP comparison of explanations between training families and the withheld family.
- Registered dataset checksum, checked before each run.
- Validation report generated directly from the raw results.
- A single-feature check that looks for dataset-specific shortcuts.

## Reading the Results

Thirteen of the 15 families were detected in full when withheld. Transponder (97.54%) and Reconyc (99.23%) were partly missed, although the baseline trained on every family detected both completely. The three category-held-out runs also met the criteria.

The explanation analysis matters more than the headline rate. The feature the detector relies on most is the total number of Windows services, and a one-threshold rule on that feature alone reached 99.7% accuracy on the baseline test split.

## Limitations and Research Status

- Results apply to CIC-MalMem-2022 only.
- The detector depends heavily on system-wide counts that may reflect how the snapshots were collected rather than what the malware did. This dataset cannot separate the two.
- Validation across different capture environments is still necessary.
- No false positives were observed among 5,847 benign test samples. That does not establish a zero population false-positive rate.
- The study is version 0.1 and has not been peer reviewed.
