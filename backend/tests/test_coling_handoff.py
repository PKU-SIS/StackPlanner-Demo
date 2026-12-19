"""Exercise the recorded handoff with the public action labels and fresh IDs."""

import json
from pathlib import Path

from deerflow.sp.actions import ActionType, SPAction
from deerflow.sp.actions.handlers.base import HandlerContext
from deerflow.sp.actions.handlers.summarize import SummarizeHandler
from deerflow.sp.memory import StackMemoryEntry, TaskMemoryStack


def test_coling_handoff_preserves_request_and_replaces_three_records():
    case = json.loads((Path(__file__).resolve().parents[2] / "examples/coling.json").read_text(encoding="utf-8"))
    replay = case["separate_handoff"]
    stack = TaskMemoryStack(StackMemoryEntry(actor=actor, action=action, content=action) for actor, action in replay["before"])
    before = stack.get_active_entries()
    assert len(before) == 18 and replay["pop"] == 3
    assert [item.action for item in before[-4:]] == ["user_request", "delegate", "observe", "finish"]
    preserved = [item.to_dict() for item in before[:-3]]
    sources = [item.id for item in before[-3:]]
    action = SPAction(
        action_type=ActionType.SUMMARIZE,
        action_id="handoff",
        idempotency_key="handoff",
        reason="Prepare a handoff",
        metadata={"source_entry_ids": sources, "summary": "The Writer delivered the requested edit."},
    )
    result = SummarizeHandler().handle(action, HandlerContext(state={}, stack=stack))
    assert not result.error
    assert [event["event_type"] for event in result.run_events] == replay["events"]
    assert result.run_events[0]["payload"]["source_entry_ids"] == sources
    after = stack.get_active_entries()
    assert len(after) == replay["after_count"] == 16
    assert [item.to_dict() for item in after[:-1]] == preserved
    assert after[-1].action == "summarize" and after[-1].parent_ids == sources
    assert not set(sources).intersection(item.id for item in stack.entries)
