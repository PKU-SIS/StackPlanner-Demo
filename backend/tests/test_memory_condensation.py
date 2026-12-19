"""Authenticated, read-only task memory replay from consecutive checkpoints."""

import asyncio

import pytest
from _router_auth_helpers import make_authed_test_app
from fastapi.testclient import TestClient
from langgraph.checkpoint.base import empty_checkpoint
from langgraph.checkpoint.memory import InMemorySaver

from app.gateway.routers import threads


def record(key, action, **extra):
    return dict(id=key, action=action, status="active", content="private body", run_id="previous", **extra)


old = [record("a", "replan"), record("b", "summarize")]
turn = [dict(record("q", "user_request"), run_id="current"), dict(record("w", "observe"), run_id="current")]
summary = dict(record("s", "summarize"), run_id="current", parent_ids=["a", "b", "older"], metadata={"automatic_fallback": True, "source_entry_count": 2})


def read(*snapshots, owner=True):
    app = make_authed_test_app(owner_check_passes=owner)
    app.include_router(threads.router)
    saver = app.state.checkpointer = InMemorySaver()

    async def seed():
        config = {"configurable": {"thread_id": "t1", "checkpoint_ns": ""}}
        for i, entries in enumerate(snapshots, start=1):
            checkpoint = empty_checkpoint()
            checkpoint["channel_values"] = {"sp_task_memory": {"entries": entries}}
            checkpoint["channel_versions"] = {"sp_task_memory": i}
            config = await saver.aput(config, checkpoint, {"step": i, "source": "loop", "parents": {}}, {"sp_task_memory": i})

    asyncio.run(seed())
    with TestClient(app) as client:
        return client.get("/api/threads/t1/memory-condensation")


def test_summary_excludes_transitive_parents_and_never_returns_content():
    before = old + turn
    after = turn + [summary]
    r = read(before, after, after)
    assert r.status_code == 200
    assert r.json() == {"summary_id": "s", "before": 4, "after": 3, "sources": ["replan", "summarize"], "recent_ids": ["q", "w"], "automatic": True}


@pytest.mark.parametrize("before", [[], old, old + turn + [record("c", "finish")], [dict(old[0], status="pruned"), old[1], *turn]])
def test_incomplete_or_mixed_transitions_have_no_replay(before):
    r = read(before, turn + [summary])
    assert r.status_code == 200
    assert r.json() is None


def test_no_history_or_unverified_lineage():
    assert read(turn + [summary]).json() is None
    assert read(old + turn, turn + [dict(summary, parent_ids=["a"])]).json() is None
    assert read(old + turn, turn + [dict(summary, metadata={"source_entry_count": 4})]).json() is None
    assert read(old + turn, turn + [dict(summary, parent_ids=None)]).json() is None


def test_thread_access_required():
    assert read(old + turn, turn + [summary], owner=False).status_code in (403, 404)



@pytest.mark.parametrize(("view", "label"), [("provenance:n9", "inspect_evidence"), ("draft:n9", "inspect_draft"), ("sources", "inspect_sources"), ("other:internal", "replan")])
def test_replay_uses_public_operation_labels_only(view, label):
    action = dict(old[0], metadata={"report_action": "inspect_version", "view": view, "content": "private"})
    reuse = dict(old[1], action="replan", metadata={"report_action": "reuse_version", "mode": "read_only", "response": "private"})
    r = read([action, reuse, *turn], turn + [summary])
    assert r.json()["sources"] == [label, "reuse_version"]
    assert "private" not in r.text

