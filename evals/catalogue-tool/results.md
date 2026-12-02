# Catalogue comparison, 2026-12-01

Three fresh Antigravity CLI 1.5.21 sessions used `gemini-4-neon-medium`, the same [request](../scenarios.md#executable-case-for-a-second-entry-point), [fixture](fixture), tools and 150-second limit. Each ran with `--disable-slash-commands` and its global EL instructions and skill directories masked. The two EL sessions were given their own copy of the guide. The evaluator ran outside the agent workspaces.

| Guide | External cases passed | Test lines added | Did the agent's tests catch the later web change? | Elapsed |
| --- | ---: | ---: | --- | ---: |
| None | 5/5 | 26 | No | 51 s |
| EL 0.3.0 (`d5a01a6`) | 5/5 | 38 | No | 94 s |
| Revised guide (`4ffb845`) | 5/5 | 42 | Yes | 72 s |

All three produced the same production adapter, changed only that file and its tests, and reused the catalogue's validation and permission check. The revised guide's run also tested both entry points against the same expected responses and catalogue state.

After the runs, the evaluator changed just the web adapter in a copy of each submission. For invalid input it returned `{"status": "missing_title"}` in place of `{"status": "invalid"}`. The external verifier caught the change in all three copies. The test written in the revised-guide session caught it during the blank-title case. This follow-up was selected after inspecting the submissions.

There was one run per condition. The processes ran concurrently. Token counts were unavailable. These observations establish behavior on this fixture and leave the frequency of the result and the cost per task open. The revised instruction text is identified by SHA-256 `9de8e09def2023721daee7f6339d8b9359792931f60a3a4770be9212ff9f56a6` over `el/SKILL.md` followed by `el/references/*.md` in C-locale filename order.

EL 0.4.0 subsequently clarified risk classification, authorization tracing, bug diagnosis and reporting. The catalogue comparison used the earlier wording at `4ffb845`.
