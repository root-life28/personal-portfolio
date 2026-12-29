---
recordId: project:alarm-budget
---

## Problem Statement

Most detectors raise an alarm at a fixed probability of 0.5. A security team, however, is limited by how many alerts it can investigate. This project starts from the question a team can answer, "how many false alarms per 1,000 clean machines can we accept?", and derives the threshold from it.

## Technical Approach

The threshold is set as a conformal quantile of detector scores on benign samples that were not used in training. If future benign samples are exchangeable with those calibration samples, the probability that a new one raises an alarm is at most the budget. No assumption is needed about which model produced the scores.

## Key Capabilities

- Conformal threshold selection for any detector that outputs scores.
- Budgets expressed as false alarms per 1,000 benign observations.
- Minimum calibration sample size for a given budget.
- Clopper–Pearson upper bounds on observed false-alarm rates.
- Expected calibration error and Brier score.
- Isotonic and sigmoid probability recalibration.

## Methodology

Logistic regression and random forest detectors were each evaluated in 15 family-held-out runs on CIC-MalMem-2022. Every run used 5,846 benign samples for calibration and 5,847 separate benign samples for testing.

## Reading the Results

At a budget of 5 false alarms per 1,000, random forest detection of the hardest withheld family rose from 97.5% to 99.5%. The mean false-alarm rate was 4.65 per 1,000, below the budget, while the worst single run reached 5.47.

On this dataset the fixed 0.5 threshold already produced few false alarms, so the budget mainly serves to trade a small number of them for higher detection.

## Limitations and Research Status

- The guarantee depends on future benign observations being exchangeable with the calibration observations.
- It is an average over calibration draws, not an absolute ceiling for each run, and it does not promise zero false positives.
- A threshold calibrated on one laboratory dataset carries no guarantee for another organization's machines.
