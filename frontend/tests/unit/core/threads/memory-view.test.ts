import { expect, test } from "@rstest/core";

import { memoryView, stackReplay } from "@/core/threads/memory-view";

test("active includes pinned entries, while pruned and superseded remain inspectable", () => {
  const entries = ["active", "pruned", "pinned", "superseded"].map(
    (status) => ({ status }),
  );
  const view = memoryView([...entries, null], []);
  expect(view.active.map((e) => e.status)).toEqual(["active", "pinned"]);
  expect(view.inactive.map((e) => e.status)).toEqual(["pruned", "superseded"]);
});

const call = {
  type: "ai",
  tool_calls: [
    {
      name: "sp_delegate",
      id: "lookup",
      args: {
        target_agent: "researcher",
        task: "Look up g8 (delivery costs, for n1/n6), g9 (risks for n7/n15).",
        reason: "Outline needs evidence.",
        metadata: { report_gap_ids: ["g8", "g9"] },
      },
    },
  ],
};
const result = {
  type: "tool",
  name: "sp_delegate",
  tool_call_id: "lookup",
  content: JSON.stringify({
    result: JSON.stringify({
      report_id: "r8",
      gap_attempts: [
        {
          gap_id: "g8",
          execution: "searched",
          material_ids: ["m1", "m1", "m2"],
        },
        { gap_id: "g9", execution: "skipped" },
      ],
    }),
  }),
};

test("pair delegation with its own tool response and count distinct material IDs only", () => {
  const trail = memoryView(
    [],
    [call, { ...result, tool_call_id: "other" }, result],
  ).trail;
  expect(trail).toHaveLength(1);
  expect(trail[0]?.report).toBe("r8");
  expect(trail[0]?.gaps).toEqual([
    {
      id: "g8",
      label: "delivery costs",
      execution: "searched",
      materials: ["m1", "m2"],
    },
    { id: "g9", label: "risks", execution: "skipped", materials: [] },
  ]);
});

test("no result inferred from an assignment, an unrelated response or a truncated payload", () => {
  for (const response of [
    { ...result, tool_call_id: "other" },
    { ...result, content: '{"result":"...<truncated>"}' },
    null,
  ]) {
    const [item] = memoryView([], [call, response]).trail;
    expect(item?.gaps.every((g) => !g.execution && !g.materials.length)).toBe(
      true,
    );
    expect(item?.task).toContain("Look up");
  }
  expect(memoryView([], [result]).trail).toHaveLength(0);
});

test("a recall call alone never implies hits, and an explicit empty response stays distinguishable", () => {
  const messages = [
    { type: "ai", tool_calls: [{ id: "memory", name: "sp_recall_memory" }] },
  ];
  expect(memoryView([], messages).requested).toBe(true);
  expect(memoryView([], messages).recalls).toHaveLength(0);
  const entry = {
    action: "recall_memory",
    metadata: { recall: { items: [], summary: "No evidence" } },
  };
  expect(memoryView([entry], messages).recalls[0]?.items).toEqual([]);
  expect(
    memoryView([{ ...entry, metadata: { recall: {} } }], messages).recalls,
  ).toHaveLength(0);
});

test("replay binds the summary and the retained turn to the current stack", () => {
  const entries = memoryView(
    [
      { id: "a", status: "active", action: "user_request" },
      { id: "b", status: "active", action: "finish" },
      { id: "s", status: "active", action: "summarize" },
    ],
    [],
  ).active;
  const event = {
    before: 8,
    after: 3,
    summary_id: "s",
    recent_ids: ["a", "b"],
    sources: Array<string>(6).fill("replan"),
    automatic: true,
  };
  const replay = stackReplay(entries, event);
  expect(replay?.recent.map((e) => e.id)).toEqual(["a", "b"]);
  expect(replay?.sources).toHaveLength(6);
  for (const change of [
    { before: 12 },
    { summary_id: "missing" },
    { recent_ids: ["b", "a"] },
    { recent_ids: ["a", "x"] },
    { sources: ["replan"] },
    { sources: null },
    { after: 4 },
    { recent_ids: ["s"] },
  ]) {
    expect(stackReplay(entries, { ...event, ...change })).toBeNull();
  }
  expect(stackReplay(entries, null)).toBeNull();
});
