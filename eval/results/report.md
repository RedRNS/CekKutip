# CekKutip evaluation report

Generated 2026-12-10T09:05:40.327Z. Tool 0.1.0, commit efb0442 (with uncommitted changes). Model: gemini-3.1-flash-lite.
Thresholds: TAU_T 0.9, TAU_A 0.6, TAU_L 0.6, TAU_V 0.4 (eval/results/thresholds.json).
Intervals: 95% percentile bootstrap, 1000 resamples, seed 20261209.

## Split: test

### Main comparison

| Run | n | Macro-F1 [95% CI] | False accusation rate [95% CI] | Abstain rate [95% CI] | Median latency (ms) | Cost per 1,000 (USD) | Could not check |
| --- | --- | --- | --- | --- | --- | --- | --- |
| b1_llm_only.test | 50 | 0.000 [0.000, 0.000] | 0.000 [0.000, 0.000] | 0.000 [0.000, 0.000] | 92 | n/a | 50 |
| b2_crossref_top1.test | 50 | 0.330 [0.260, 0.391] | 0.357 [0.176, 0.538] | 0.000 [0.000, 0.000] | 3038 | n/a | 5 |
| b3_doi_check.test | 50 | 0.276 [0.199, 0.340] | 0.643 [0.462, 0.815] | 0.000 [0.000, 0.000] | 0 | n/a | 0 |
| cekkutip-a1.test | 50 | 0.614 [0.540, 0.671] | 0.393 [0.200, 0.581] | 0.000 [0.000, 0.000] | 706 | n/a | 4 |
| cekkutip-a2.test | 50 | 0.901 [0.814, 0.967] | 0.036 [0.000, 0.120] | 0.200 [0.100, 0.320] | 968 | n/a | 5 |
| cekkutip-a3.test | 50 | 0.970 [0.913, 1.000] | 0.036 [0.000, 0.120] | 0.200 [0.100, 0.320] | 7 | n/a | 1 |
| cekkutip-a4.test | 50 | 0.901 [0.795, 0.978] | 0.036 [0.000, 0.115] | 0.180 [0.080, 0.280] | 815 | n/a | 1 |
| cekkutip-a5.test | 50 | 0.970 [0.913, 1.000] | 0.036 [0.000, 0.120] | 0.200 [0.100, 0.320] | 445 | n/a | 1 |
| cekkutip-a6.test | 50 | 0.981 [0.933, 1.000] | 0.036 [0.000, 0.120] | 0.200 [0.100, 0.320] | 397 | n/a | 0 |
| cekkutip.test | 50 | 0.901 [0.819, 0.965] | 0.000 [0.000, 0.000] | 0.160 [0.060, 0.260] | 4008 | n/a | 7 |

_Latency is meaningful only for a run that made its own requests (an empty cache). A run that replays cached lookups and model answers shows much lower latency. Token counts and cost are replayed from the cache and stay valid._

### F1 per verdict

| Run | verified | mismatch | suspect | out_of_index |
| --- | --- | --- | --- | --- |
| b1_llm_only.test | 0.000 | 0.000 | 0.000 | 0.000 |
| b2_crossref_top1.test | 0.714 | 0.000 | 0.606 | 0.000 |
| b3_doi_check.test | 0.571 | 0.000 | 0.533 | 0.000 |
| cekkutip-a1.test | 0.971 | 0.952 | 0.533 | 0.000 |
| cekkutip-a2.test | 0.941 | 0.900 | 0.762 | 1.000 |
| cekkutip-a3.test | 0.971 | 0.952 | 0.957 | 1.000 |
| cekkutip-a4.test | 0.923 | 0.778 | 0.957 | 0.947 |
| cekkutip-a5.test | 0.971 | 0.952 | 0.957 | 1.000 |
| cekkutip-a6.test | 0.971 | 0.952 | 1.000 | 1.000 |
| cekkutip.test | 0.914 | 1.000 | 0.800 | 0.889 |

### Verified against not verified (binary)

| Run | Precision | Recall | F1 | Accuracy |
| --- | --- | --- | --- | --- |
| b1_llm_only.test | 0.000 | 0.000 | 0.000 | 0.640 |
| b2_crossref_top1.test | 0.625 | 0.833 | 0.714 | 0.760 |
| b3_doi_check.test | 0.588 | 0.556 | 0.571 | 0.700 |
| cekkutip-a1.test | 1.000 | 0.944 | 0.971 | 0.980 |
| cekkutip-a2.test | 1.000 | 0.889 | 0.941 | 0.960 |
| cekkutip-a3.test | 1.000 | 0.944 | 0.971 | 0.980 |
| cekkutip-a4.test | 0.857 | 1.000 | 0.923 | 0.940 |
| cekkutip-a5.test | 1.000 | 0.944 | 0.971 | 0.980 |
| cekkutip-a6.test | 1.000 | 0.944 | 0.971 | 0.980 |
| cekkutip.test | 0.941 | 0.889 | 0.914 | 0.940 |

### Ablations (change against the full pipeline)

| Run | Macro-F1 | Change | False accusation rate | Change | Abstain rate | Change |
| --- | --- | --- | --- | --- | --- | --- |
| cekkutip.test | 0.901 |  | 0.000 |  | 0.160 |  |
| cekkutip-a1.test | 0.614 | -0.287 | 0.393 | +0.393 | 0.000 | -0.160 |
| cekkutip-a2.test | 0.901 | -0.000 | 0.036 | +0.036 | 0.200 | +0.040 |
| cekkutip-a3.test | 0.970 | +0.069 | 0.036 | +0.036 | 0.200 | +0.040 |
| cekkutip-a4.test | 0.901 | +0.000 | 0.036 | +0.036 | 0.180 | +0.020 |
| cekkutip-a5.test | 0.970 | +0.069 | 0.036 | +0.036 | 0.200 | +0.040 |
| cekkutip-a6.test | 0.981 | +0.080 | 0.036 | +0.036 | 0.200 | +0.040 |

### With and without synthetic (perturbed) items

| Run | Perturbed items | Macro-F1, all | Macro-F1, without | False accusation rate, all | Without |
| --- | --- | --- | --- | --- | --- |
| b1_llm_only.test | 10 | 0.000 [0.000, 0.000] | 0.000 [0.000, 0.000] | 0.000 | 0.000 |
| b2_crossref_top1.test | 10 | 0.330 [0.260, 0.391] | 0.502 [0.401, 0.574] | 0.357 | 0.357 |
| b3_doi_check.test | 10 | 0.276 [0.199, 0.340] | 0.429 [0.317, 0.523] | 0.643 | 0.643 |
| cekkutip-a1.test | 10 | 0.614 [0.540, 0.671] | 0.502 [0.416, 0.570] | 0.393 | 0.393 |
| cekkutip-a2.test | 10 | 0.901 [0.814, 0.967] | 0.914 [0.815, 0.974] | 0.036 | 0.036 |
| cekkutip-a3.test | 10 | 0.970 [0.913, 1.000] | 0.976 [0.932, 1.000] | 0.036 | 0.036 |
| cekkutip-a4.test | 10 | 0.901 [0.795, 0.978] | 0.968 [0.906, 1.000] | 0.036 | 0.036 |
| cekkutip-a5.test | 10 | 0.970 [0.913, 1.000] | 0.976 [0.932, 1.000] | 0.036 | 0.036 |
| cekkutip-a6.test | 10 | 0.981 [0.933, 1.000] | 0.990 [0.966, 1.000] | 0.036 | 0.036 |
| cekkutip.test | 10 | 0.901 [0.819, 0.965] | 0.868 [0.740, 0.947] | 0.000 | 0.000 |

## Agreement between labelers

Cohen kappa 0.990 on 130 references (observed agreement 0.992, expected by chance 0.265). 0 without two labels were left out.

| Labeler 1 \ Labeler 2 | verified | mismatch | suspect | out_of_index |
| --- | --- | --- | --- | --- |
| verified | 45 | 1 | 0 | 0 |
| mismatch | 0 | 26 | 0 | 0 |
| suspect | 0 | 0 | 32 | 0 |
| out_of_index | 0 | 0 | 0 | 26 |

