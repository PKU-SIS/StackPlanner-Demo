# Purchasing approvals in five turns

[Video](../frontend/public/coling/StackPlanner-COLING-EN.mp4) · [Subtitles](../frontend/public/coling/StackPlanner-COLING-EN.srt) · [Live setup](../README.md#run-a-live-research-task) · [Case data](../examples/coling.json)

Use one conversation for all five turns. Wait for each response before starting the next. The timestamps identify scenes in the edited video. Turns 3 and 4 are included here so you can reconstruct the version history before the final edit.

| Turn | Workspace action | Recorded outcome |
| --- | --- | --- |
| 1 | Enable **Generate a research report** | V1 |
| 2 | Enable **Continue this report** on V1 | Archived answer, V1 unchanged |
| 3 | Continue V1 | V2 |
| 4 | Enable **Continue this report** and set **Edit from** to **Version 1** | V3 |
| 5 | Select **Version 1** again | V4 |

## 1. Compare the alternatives · 00:12

> Compare low-code and conventional development for internal purchasing approvals. How do delivery speed, maintenance and exit costs differ? Write the report in English. Separate empirical studies from vendor claims, include a section on exit costs and give practical recommendations.

The [workspace](../frontend/src/components/research/workspace.tsx) shows the Researcher, Outline agent and Writers. The recorded run found three evidence gaps, completed seven writing tasks and cited 32 sources.

## 2. Check the evidence · 01:01

> Use only this report and its saved sources. Which two references support the cost analysis? Explain one limitation of each in English, in under 100 words. No edits or new searches.

In the recording, the answer cites Brilworks (S104, reference 22) and Rapid Developers (S111, reference 25). Both are vendor estimates. Check **Conversation** for the archived answer and **History** to confirm that only V1 exists. Fresh runs may return other sources and reference numbers.

![Archived answer with V1 still active](../assets/verification.png)

## 3. Create a checklist variant

> In the exit costs section, add one brief paragraph beginning "Exit checklist:" on exporting data, documenting approval rules and testing connectors before migration. Label it as advice. Keep all other text and citations unchanged. No new searches. Write in English.

The first revision appends an exit checklist. Wait until V2 appears before continuing.

## 4. Create a longer alternative

> At the end of the exit costs section, add a short subsection titled “Reducing Platform Exit Risks”. Use the existing evidence to give three practical recommendations in English. Write one concise bullet each for data, workflow and integration portability, with bold labels. Preserve all other text and citations. No new searches.

The second revision uses V1 again. Selecting the base in [Edit from](../frontend/src/components/workspace/report-dialogue.tsx) controls the revision. Opening a file in History only previews it.

## 5. Revise from the original · 01:16

> Add “Reducing Platform Exit Risks” at the end of Exit costs. Give three practical recommendations with bold labels for data, workflow and integration portability. Use one sentence of at most 16 words per bullet. Cover data exports, approval rules and connector tests. Use existing evidence and preserve the rest of the report.

Compare V4 with V1. The recording adds a subsection with data, workflow and integration portability tips. The original remains available.

![Three recommendations in the delivered fourth version](../assets/revision.png)

## Task memory · 01:30

This segment comes from a separate checkpoint handoff. The final three records are a delegation, the Writer's result and delivery. Replacing them with one summary leaves 16 active entries, including the user's request.

The [offline test](../backend/tests/test_coling_handoff.py) passes the recorded action sequence to the [runtime handler](../backend/packages/harness/deerflow/sp/actions/handlers/summarize.py) using fresh IDs and placeholder bodies. It checks the emitted events, retained entries and summary lineage. Run it from the repository root with Python 3.12 and uv.

```sh
cd backend
uv run --frozen pytest -q tests/test_coling_handoff.py
```

## Experience memory · 01:42

The recorded run loaded [report-research](../skills/public/report-research/SKILL.md), [report-outline](../skills/public/report-outline/SKILL.md) and [report-node-writing](../skills/public/report-node-writing/SKILL.md). The video highlights how the Outline agent uses a saved rule to examine each part of the question separately.

## What the case includes

The case file contains the original user prompts, version relationships, original report fingerprints, selected reference mappings and the handoff's actor and action labels. The fingerprints identify the original artifacts. New live runs will vary. The package excludes full reports, accounts, raw checkpoints and private logs.
