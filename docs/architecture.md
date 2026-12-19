# Implementation and provenance

This repository starts from the StackPlanner 2.0 report runtime at commit `efebbfadd777de4977875afcf8e57569c98dbadc` plus the working changes on the local `sp-demo-report` branch. It has independent Git history. The snapshot excludes historical experiment deliveries, benchmark runs, pilot scripts and associated tests, legacy public demo threads, original Git metadata and local runtime state. Check future upstream changes against this baseline before importing them.

| Surface | Code | Data source |
| --- | --- | --- |
| Home | [ResearchPreview](../frontend/src/components/research/preview.tsx) | Bilingual sample with in-page state |
| English video | [MP4 and subtitles](../frontend/public/coling/) | [Five recorded prompts](../examples/coling.json), four report versions, and a separate handoff |
| Chinese replay | [ResearchReplay](../frontend/src/components/research/replay.tsx) | [Recorded case](../frontend/src/components/research/recording.json) with 25 frames, stage timings, report versions and references |
| Live | [ResearchWorkspace](../frontend/src/components/research/workspace.tsx) | Authenticated thread events, report artifacts and version metadata |
| Task memory | [Inspector](../frontend/src/components/workspace/sp-memory-trigger.tsx) | Current thread snapshot and optional read-only condensation events from the [Gateway](../backend/app/gateway/routers/threads.py) |
| Report workflow | [Report runtime](../backend/packages/harness/deerflow/sp/report/) | Planning, source material, section drafts, delivery and follow-up turns |

The README screenshots come from the English recording session. The user interface and interaction flow are unchanged. The /replay page is a separate Chinese case. Its timing is for presentation. It does not measure model latency. The local live profile does not enable the generic background memory service.

Set `STACKPLANNER_REPLAY_ONLY=1` at both build and runtime for a replay deployment. This removes live navigation, redirects workspace visits and disables Gateway rewrites and memory proxies. Do not enable the upstream static-thread mode. The demo uses its own recording.

Open `/coling/StackPlanner-COLING-EN.mp4` for the exact English video. The workspace entry points are `/`, `/replay` and `/workspace`. Use `/replay#play` to begin the Chinese example automatically. Keep the model key confined to the backend environment.
