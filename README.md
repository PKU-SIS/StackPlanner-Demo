# StackPlanner Demo

Explore how StackPlanner plans a research report, gathers evidence, writes sections and revises a delivered draft. The workspace shows agent activity next to the report, its sources and its revision history.

[中文快速开始](docs/quickstart-zh.md) · [Implementation and provenance](docs/architecture.md)

![StackPlanner live workspace with agent activity, task memory, a delivered report and the version selector](assets/workspace.png)

## Replay the case without a model key

The home page is a bilingual interactive illustration. Choose **Replay · 中文** to explore a recorded Chinese case about the costs and benefits of low-code platforms. Pause during research, open a citation, and compare the original report with the revision. The replay uses bundled data. It does not submit prompts or create a thread.

Run from the repository root with Docker Compose.

```sh
docker compose up --build
```

Alternatively, use Node.js 22 and pnpm 10.26.2 in a POSIX shell.

```sh
cd frontend
pnpm install --frozen-lockfile
pnpm replay
```

Open [the home page](http://127.0.0.1:3000/) or jump to [research](http://127.0.0.1:3000/replay#search), [the report](http://127.0.0.1:3000/replay#report), [revision](http://127.0.0.1:3000/replay#edit) or [follow-up questions](http://127.0.0.1:3000/replay#qa). Installing dependencies and opening external references require network access.

## Run a live research task

Stop the replay server first. Live mode requires Python 3.12, uv, Node.js 22, pnpm and a provider account with access to the configured model and web tools. The [sample profile](examples/live.example.yaml) uses the model alias from the demo. Verify availability with your provider before running. Live prompts and searches go to external services and may incur charges.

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

Keep the Gateway on loopback. Its local profile disables host shell access and leaves general background memory off. StackPlanner task memory is shown when a live thread provides it. Never commit keys, accounts, local databases or raw thread exports.

## Development

- Run `pnpm check` and `pnpm test run` in `frontend/`.
- Run `uv run --frozen pytest tests/test_memory_condensation.py tests/test_report_dialogue_api.py tests/test_sp_report_search_materials.py tests/test_config_example_yaml.py` in `backend/`.
- The root Compose file launches only replay. Files under `docker/` support the upstream runtime and use separate configuration.

## Acknowledgments

Built from [StackPlanner 2.0](https://github.com/PKU-SIS/StackPlanner2.0) and the [DeerFlow](https://github.com/bytedance/deer-flow) runtime. See [LICENSE](LICENSE) for the inherited MIT notice.
