# StackPlanner backend

Use the root README for demo setup. Run offline backend checks from `backend/`
with `uv run --frozen pytest`. Never start paid model runs as part of verification.
Do not commit credentials, local accounts, databases, raw traces or generated reports.

## Runtime conventions

- Keep the native report entry, evidence checks and acceptance lifecycle. Use
  `length.contract_for_band` and the runner's `--length-band` for report budgets;
  do not add post-generation truncation or rewrite accepted historical reports.
- Post-delivery dialogue lives in `packages/harness/deerflow/sp/report/turns/`.
  Require explicit dialogue opt-in, authenticated ownership and an accepted
  native delivery. Fork before editing; preserve sealed reports and prior versions.
- Existing-section edits use the Writer local-edit path. Chapter-tree changes
  must update the native tree. Exact reuse and read-only inspection must not
  create a new delivery or advance the accepted head.
- Keep source provenance separate from report wording. Distinguish saved material
  boundaries from the excerpt returned by a read, and disclose missing or
  truncated evidence. Preserve citation, file-hash and turn/run/head bindings.
- Gateway report-dialogue and memory views are owner-checked read-only
  projections. Do not expose host paths, raw diagnostics or removed memory text.
- Memory condensation exposes only a verified top-of-stack event with checkpoint
  lineage. Return no event when the lineage or adjacent diff is ambiguous.
  See `tests/test_memory_condensation.py` and `tests/test_coling_handoff.py`.
- Keep the recorded replay independent of the live Gateway and model keys.
  Preserve the recorded UI and existing authenticated live-thread access.

See `../docs/architecture.md` for the demo scope and implementation entry points.
