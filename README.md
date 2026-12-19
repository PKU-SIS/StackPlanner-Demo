# StackPlanner Demo

Should a purchasing team build its approval workflow from scratch or use a low-code platform? Follow one analyst as StackPlanner drafts a report, checks the evidence behind two cost estimates, and revises just the exit-costs section.

**[Watch the English demo (1 min 59 s)](frontend/public/coling/StackPlanner-COLING-EN.mp4)** · [English subtitles](frontend/public/coling/StackPlanner-COLING-EN.srt) · [Five prompts and version history](docs/coling.md) · [中文快速开始](docs/quickstart-zh.md)

[![StackPlanner writing the comparison with six of seven writing tasks complete](assets/writing.png)](frontend/public/coling/StackPlanner-COLING-EN.mp4)

## Follow the recorded case

Open the MP4 in a local player after cloning. If GitHub only shows file metadata, choose **Download raw file**. The video, subtitles, and [case data](examples/coling.json) work without a model account.

| Video | What to look for |
| --- | --- |
| 00:12–01:01 | The team addresses three evidence gaps and produces V1 with 32 references. |
| 01:01–01:16 | [The analyst checks two sources](assets/verification.png). The answer is archived without changing V1. |
| 01:16–01:30 | [The analyst edits from V1](assets/revision.png). V4 adds three portability recommendations. |
| 01:30–01:42 | A separate handoff replay replaces three recent records with one summary. |
| 01:42–01:54 | The Outline agent uses a previously saved skill to check each part of the question. |

Run these optional commands from the repository root with Python 3. The last command prints just the final prompt for copying into a live workspace.

```sh
python3 scripts/coling.py --check
python3 scripts/coling.py
python3 scripts/coling.py --turn 5
```

## Run a live research task

Stop any replay server using port 3000 first. Live mode requires Python 3.12, uv, Node.js 22, pnpm and a provider account with access to the configured model and web tools. The [sample profile](examples/live.example.yaml) uses the model alias from the demo. Verify availability with your provider before running. Live prompts and searches go to external services and may incur charges.

1. In a Bash terminal at the repository root, start the authenticated local Gateway. The key is read without echo and is passed only to the Gateway command.

   ```bash
   read -rs -p 'DeepSeek API key ' key
   echo
   DEEPSEEK_API_KEY="$key" ./scripts/demo-gateway.sh
   unset key
   ```

2. In a second terminal at the repository root, run the UI.

   ```sh
   cd frontend
   pnpm install --frozen-lockfile
   pnpm live
   ```

3. Open [StackPlanner](http://127.0.0.1:3000/), select **Live research** and complete local account setup. In a new conversation, select **Generate a research report** before sending a question. When the report arrives, use **Continue this report** to request a targeted edit or ask about a citation.

**To follow the video**, use [all five prompts](docs/coling.md) in one conversation. For each revision select **Version 1** as the base, including after V2 and V3 have been delivered. Live results depend on the model and available sources.

Keep the Gateway on loopback. Its local profile disables host shell access and leaves general background memory off. StackPlanner task memory is shown when a live thread provides it. Never commit keys, accounts, local databases or raw thread exports.

## Local playback and the additional Chinese case

Run `docker compose up --build` from the repository root, or run `pnpm install --frozen-lockfile` followed by `pnpm replay` in `frontend/`. Open the [English video](http://127.0.0.1:3000/coling/StackPlanner-COLING-EN.mp4) directly. The [interactive Chinese replay](http://127.0.0.1:3000/replay) is a separate three-turn example with two versions. Both work without the Gateway.

## Development

- Run `pnpm check` and `pnpm test run` in `frontend/`.
- Run `uv run --frozen pytest tests/test_coling_handoff.py tests/test_memory_condensation.py tests/test_report_dialogue_api.py tests/test_sp_report_search_materials.py tests/test_config_example_yaml.py` in `backend/`.
- The root Compose file launches only replay. Files under `docker/` support the upstream runtime and use separate configuration.

See [implementation and provenance](docs/architecture.md) for the source baseline and code paths.

## Acknowledgments

Built from [StackPlanner 2.0](https://github.com/PKU-SIS/StackPlanner2.0) and the [DeerFlow](https://github.com/bytedance/deer-flow) runtime. See [LICENSE](LICENSE) for the inherited MIT notice.
