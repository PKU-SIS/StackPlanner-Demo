import type { Message } from "@langchain/langgraph-sdk";
import { expect, test } from "@rstest/core";

import { dialogueMessageKwargs } from "@/core/threads/report-dialogue";
import {
  preferDocument,
  readReport,
  reportDisplayText,
  reportFile,
  researchActivity,
  versionFiles,
} from "@/core/threads/research";
import type { ReportView, ReportWriterNode } from "@/core/threads/types";

const draft = "/mnt/user-data/outputs/report/r1/drafts/d1.md";
const final = "/mnt/user-data/outputs/report/r1/final/report-1.md";
const nodes: ReportWriterNode[] = [
  {
    node_id: "n1",
    title: "First",
    status: "completed",
    draft_path: draft,
    run_id: "a",
    task_id: "w1",
  },
  {
    node_id: "n2",
    title: "Next",
    status: "in_flight",
    run_id: "a",
    task_id: "w2",
  },
];
const view: ReportView = {
  status: "running",
  can_continue: true,
  writer_pipeline: { max_concurrent: 4, nodes },
};

test("only dispatched writers count and stale work never crosses a revision", () => {
  const first = researchActivity([], {}, view, true);
  expect(first.roles.writer).toBe("active");
  expect(first.writing.map((n) => n.title)).toEqual(["Next"]);
  const messages: Message[] = [
    {
      type: "human",
      content: "only read",
      additional_kwargs: { report_dialogue: { enabled: true } },
    },
  ];
  expect(researchActivity(messages, {}, view, true).nodes).toEqual([]);
  messages.push({
    type: "ai",
    content: "",
    additional_kwargs: { run_id: "b" },
  });
  expect(researchActivity(messages, {}, view, true).roles.writer).toBe("idle");
  expect(
    researchActivity([], {}, { ...view, status: "delivered" }, true).nodes,
  ).toEqual([]);
});

test("activity reflects only the current turn and keeps failures visible", () => {
  const calls: Message[] = [
    {
      type: "ai",
      content: "",
      tool_calls: [
        { id: "a", name: "sp_delegate", args: { target_agent: "outline" } },
      ],
    },
    { type: "human", content: "new task" },
    {
      type: "ai",
      content: "",
      tool_calls: [
        { id: "b", name: "sp_delegate", args: { target_agent: "researcher" } },
      ],
    },
    {
      type: "tool",
      tool_call_id: "b",
      content: "",
      additional_kwargs: { subagent_status: "failed" },
    },
  ];
  expect(researchActivity(calls, {}, null, false).roles).toEqual({
    researcher: "error",
    outline: "idle",
    writer: "idle",
  });
  expect(
    researchActivity(calls.slice(0, -1), {}, null, true).roles.researcher,
  ).toBe("active");
});

test("read only a projected completed draft or a delivered output", () => {
  expect(reportFile({ ...view, final_path: final }, nodes)?.path).toBe(draft);
  expect(
    reportFile({ ...view, status: "delivered", final_path: final }, nodes)
      ?.path,
  ).toBe(final);
  for (const path of [
    "/etc/passwd",
    draft + "/../config",
    draft + "?overwrite",
    draft + "/%2e%2e/config",
  ]) {
    expect(
      reportFile({ ...view, status: "delivered", final_path: path }, nodes),
    ).toBeUndefined();
  }
});

test("history never guesses a file when a report has multiple finals", () => {
  expect(versionFiles([draft, final, final]).get("r1")).toBe(final);
  expect(versionFiles([draft]).size).toBe(0);
  expect(
    versionFiles([final, final.replace("1.md", "2.md")]).get("r1"),
  ).toBeNull();
});

test("native references retain their assigned IDs and safely handle url-less entries", () => {
  const { entries, sources } = readReport(
    "Text [12]\n\n## 来源\n\n[12] Migration — https://example.org/paper\n\n[4] Notes — javascript:bad",
  );
  expect(sources).toHaveLength(2);
  expect(entries.get("12")).toEqual({
    id: "12",
    title: "Migration",
    url: "https://example.org/paper",
  });
  expect(entries.get("4")?.url).toBeUndefined();
  expect(readReport("[4] Not a reference").entries.size).toBe(0);
});

test("legacy source ID, material suffix and inline citations", () => {
  const report = readReport(
    "[citation:Survey](https://example.org/survey)\n## 来源\n1. [S113] Paper — https://example.org/paper（material: m7）",
  );
  expect(report.entries.get("S113")?.url).toBe("https://example.org/paper");
  expect(report.sources.map((s) => s.title)).toEqual(["Paper", "Survey"]);
});

test("a previous final does not cover up a later answer or failure", () => {
  const delivered = { ...view, status: "delivered" as const };
  const turn = {
    message_id: "m2",
    status: "read_only",
    response_only: true,
    native_delivery_created: false,
  };
  expect(preferDocument(delivered)).toBe(true);
  expect(preferDocument(delivered, turn)).toBe(false);
  expect(
    preferDocument(delivered, {
      ...turn,
      status: "failed",
      response_only: false,
    }),
  ).toBe(false);
  expect(
    preferDocument(delivered, {
      ...turn,
      status: "accepted",
      response_only: false,
    }),
  ).toBe(false);
  expect(
    preferDocument(delivered, {
      ...turn,
      status: "accepted",
      response_only: false,
      native_delivery_created: true,
    }),
  ).toBe(true);
  expect(preferDocument({ ...view, status: "awaiting_user" })).toBe(false);
});

test("show only web searches dispatched by this turn's Researcher", () => {
  const messages: Message[] = [
    { type: "human", content: "Research" },
    {
      type: "ai",
      content: "",
      tool_calls: [
        { id: "a", name: "sp_delegate", args: { target_agent: "researcher" } },
      ],
    },
  ];
  const task = {
    id: "a",
    subagent_type: "researcher",
    prompt: "",
    description: "",
    status: "in_progress" as const,
    steps: [
      {
        message_index: 1,
        kind: "ai" as const,
        text: "",
        tool_calls: [
          { name: "web_search", args: { query: "platform migration" } },
          { name: "read_file", args: { query: "not for display" } },
        ],
      },
    ],
  };
  const tasks = { spact_a: task, b: task };
  expect(researchActivity(messages, tasks, null, true).queries).toEqual([
    "platform migration",
  ]);
  expect(
    researchActivity(
      [...messages, { type: "human", content: "Next" }],
      tasks,
      null,
      true,
    ).queries,
  ).toEqual([]);
});

test("report generation requires explicit opt-in and cannot override a continuation", () => {
  const ordinary = { source: "chat" };
  expect(dialogueMessageKwargs("a", null, ordinary)).toBe(ordinary);
  expect(dialogueMessageKwargs("a", null, ordinary, true)).toMatchObject({
    source: "chat",
    report_length: { target_words: 10000 },
  });
  const binding = { enabled: true, report_id: "report" } as const;
  const selection = { threadId: "a", binding };
  expect(dialogueMessageKwargs("a", selection, ordinary, true)).toEqual({
    ...ordinary,
    report_dialogue: binding,
  });
  expect(dialogueMessageKwargs("b", selection, ordinary)).toBe(ordinary);
});

test("only the native bibliography heading is localized in the reader", () => {
  const md = "# Report\n\n## 来源\n\n[1] 企业级低代码 — https://example.org";
  expect(reportDisplayText(md, false)).toBe(
    md.replace("## 来源", "## Sources"),
  );
  expect(reportDisplayText(md, true)).toBe(md);
  expect(reportDisplayText("## 来源\n\nOriginal prose", false)).toBe(
    "## 来源\n\nOriginal prose",
  );
});

test("an explicit edit base stays with its thread and does not change the active binding", () => {
  const active = { enabled: true, report_id: "r2" } as const;
  const selection = {
    threadId: "one",
    binding: { ...active, base_version_id: "t0001" },
  };
  expect(dialogueMessageKwargs("one", selection)?.report_dialogue).toEqual({
    ...active,
    base_version_id: "t0001",
  });
  expect(dialogueMessageKwargs("two", selection)).toBeUndefined();
  expect(
    dialogueMessageKwargs("one", { threadId: "one", binding: active })
      ?.report_dialogue,
  ).toEqual({ enabled: true, report_id: "r2" });
});

test("a PDF table row in the saved bibliography falls back to the host only in the reader", () => {
  const body = "## Table\n\n| Label | 8 | 71 |";
  const url = "https://example.org/report.pdf#2";
  const md =
    body +
    "\n\n## Sources\n\n[5] | Label | 8 | 71 | — " +
    url +
    "\n\n[6] A | B — https://example.org/b";
  const report = readReport(md);
  expect(report.entries.get("5")).toEqual({
    id: "5",
    title: "example.org",
    url,
  });
  expect(report.entries.get("6")?.title).toBe("A | B");
  expect(reportDisplayText(md, false)).toBe(
    md.replace("[5] | Label | 8 | 71 |", "[5] example.org"),
  );
  expect(reportDisplayText(md, true)).toContain(body);
});
