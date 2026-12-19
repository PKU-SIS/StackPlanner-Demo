import type { Message } from "@langchain/langgraph-sdk";

import { extractCitationSources } from "@/core/citations/sources";
import { visiblePipelineNodes } from "@/core/tasks/pipeline";
import { parseSubtaskResult } from "@/core/tasks/subtask-result";
import type { Subtask } from "@/core/tasks/types";

import type { ReportDialogueView } from "./report-dialogue";
import type { ReportView, ReportWriterNode } from "./types";

export type Role = "researcher" | "outline" | "writer";
export type Activity = Record<Role, "idle" | "active" | "done" | "error">;

export function currentTurn(messages: Message[]) {
  let latest = messages.length - 1;
  while (latest >= 0 && messages[latest]?.type !== "human") latest--;
  const turn = messages.slice(Math.max(0, latest));
  const binding = turn[0]?.additional_kwargs?.report_dialogue as
    | { enabled?: boolean }
    | undefined;
  const runId = turn
    .map(
      (message) =>
        (message as { run_id?: string }).run_id ??
        (message.additional_kwargs?.run_id as string | undefined),
    )
    .find(Boolean);
  return {
    turn,
    revisionRunId: binding?.enabled ? (runId ?? null) : undefined,
  };
}

export function researchActivity(
  messages: Message[],
  tasks: Record<string, Subtask>,
  view: ReportView | null | undefined,
  loading: boolean,
) {
  const { turn, revisionRunId } = currentTurn(messages);
  const nodes = visiblePipelineNodes(view, loading, new Set(), revisionRunId);
  const roles: Activity = {
    researcher: "idle",
    outline: "idle",
    writer: "idle",
  };
  // Scope live task state to calls present in this turn. The context can
  // also contain prior turns, sidecar tasks and historic Writer attempts.
  const queries: string[] = [];
  const results = new Map<string, Subtask["status"]>();
  for (const message of turn) {
    if (message.type === "tool") {
      results.set(
        message.tool_call_id,
        parseSubtaskResult(
          typeof message.content === "string" ? message.content : "",
          message.additional_kwargs,
        ).status,
      );
    }
  }
  for (const message of turn) {
    if (message.type !== "ai") continue;
    for (const call of message.tool_calls ?? []) {
      if (!call.id || !["sp_delegate", "task"].includes(call.name)) continue;
      const target: unknown = call.args.target_agent ?? call.args.subagent_type;
      const role = target === "reporter" ? "writer" : target;
      if (role !== "researcher" && role !== "outline" && role !== "writer")
        continue;
      const task = tasks[call.id] ?? tasks["spact_" + call.id];
      if (role === "researcher") {
        for (const step of task?.steps ?? []) {
          for (const tool of step.tool_calls ?? []) {
            const args = tool.args as { query?: unknown } | undefined;
            if (
              tool.name === "web_search" &&
              typeof args?.query === "string" &&
              args.query.trim()
            ) {
              queries.push(args.query.trim());
            }
          }
        }
      }
      const status = results.get(call.id) ?? task?.status;
      const state =
        status === "completed"
          ? "done"
          : status === "failed"
            ? "error"
            : loading
              ? "active"
              : "idle";
      if (roles[role] !== "active") roles[role] = state;
    }
  }
  const writing = nodes.filter(
    (node) => node.status === "in_flight" && view?.status === "running",
  );
  if (nodes.length) {
    roles.writer = writing.length
      ? "active"
      : nodes.some((n) => n.status === "failed" || n.status === "stopped")
        ? "error"
        : nodes.every((n) => n.status === "completed")
          ? "done"
          : "idle";
  }
  return {
    roles,
    nodes,
    writing,
    queries,
    userMessageId: turn[0]?.type === "human" ? turn[0].id : undefined,
  };
}

export function reportFile(
  view: ReportView | null | undefined,
  nodes: ReportWriterNode[],
  selected?: string,
) {
  const final = view?.status === "delivered" ? view.final_path : undefined;
  const drafts = nodes.filter(
    (node) => node.status === "completed" && node.draft_path,
  );
  const draft = drafts.find((n) => n.node_id === selected) ?? drafts.at(-1);
  const path = final ?? draft?.draft_path;
  if (
    !path?.startsWith("/mnt/user-data/outputs/") ||
    /[?#%\\]|(?:^|\/)\.\.?(?:\/|$)/.test(path)
  )
    return;
  return { path, draft: final ? undefined : draft };
}

// Keep older downloads intact. Replace a table fragment only in a numbered
// reference with a valid source URL, never in the report body.
const bibliographyHeading =
  /^##\s+(?:来源|参考文献|Sources|References)[ \t]*\r?$/im;
function referenceDisplay(markdown: string) {
  if (!markdown.includes("|")) return markdown;
  const parts = markdown.split(bibliographyHeading);
  const refs = parts.at(-1);
  if (parts.length < 2 || !refs) return markdown;
  return (
    markdown.slice(0, -refs.length) +
    refs.replace(
      /^((?:\d+\.\s*)?\[S?\d+\][ \t]+)(\|[^|\r\n]*\|[^\r\n]*\|)([ \t]+—[ \t]+(https?:\/\/\S+))/gim,
      (
        line: string,
        prefix: string,
        _title: string,
        suffix: string,
        url: string,
      ) => (URL.canParse(url) ? prefix + new URL(url).hostname + suffix : line),
    )
  );
}

export function reportDisplayText(markdown: string, zh: boolean) {
  const display = referenceDisplay(markdown);
  return zh
    ? display
    : display.replace(
        /^## 来源(?=\r?\n(?:\r?\n)?(?:1\. )?\[S?1\] )/m,
        "## Sources",
      );
}

export type Reference = { id: string; title: string; url?: string };

// Native deliveries use [1] and older snapshots use 1. [S1]. Never
// infer a source by its position, or interpret arbitrary body links as a bibliography.
export function readReport(markdown: string) {
  const entries = new Map<string, Reference>();
  const parts = referenceDisplay(markdown).split(bibliographyHeading);
  const bibliography = parts.at(-1) ?? "";
  if (parts.length > 1) {
    for (const line of bibliography.split("\n")) {
      const match = /^(?:\d+\.\s*)?\[(S?\d+)\]\s+(.+)$/.exec(line.trim());
      if (!match?.[1] || !match[2]) continue;
      const id = match[1];
      const label = match[2].replace(/（material:\s*[^）]+）$/, "").trim();
      const link = /\s+—\s+(https?:\/\/\S+)$/i.exec(label);
      let url: string | undefined;
      if (link?.[1] && URL.canParse(link[1])) url = new URL(link[1]).href;
      entries.set(id, {
        id,
        title: url ? label.slice(0, link?.index) : label,
        url,
      });
    }
  }
  const sources = [...entries.values()];
  for (const source of extractCitationSources(markdown)) {
    if (!sources.some((entry) => entry.url === source.url)) {
      sources.push({ id: source.domain, title: source.title, url: source.url });
    }
  }
  return { sources, entries };
}

// A version ID alone does not identify a particular file. Only offer a link
// when this thread actually presented one unambiguous final for the report.
export function versionFiles(paths: string[]) {
  const files = new Map<string, string | null>();
  for (const path of paths) {
    const id =
      /^\/mnt\/user-data\/outputs\/report\/(r\d+)\/final\/report-\d+\.md$/.exec(
        path,
      )?.[1];
    if (!id) continue;
    files.set(id, files.has(id) && files.get(id) !== path ? null : path);
  }
  return files;
}

// A report can remain delivered after a later read-only answer or failure.
// In that case surface the reply, while keeping the document accessible.
export function preferDocument(
  view: ReportView | null,
  turn?: ReportDialogueView["current_turn"],
) {
  if (view?.status === "running") return true;
  if (view?.status !== "delivered") return false;
  return (
    !turn ||
    (turn.status === "accepted" &&
      turn.native_delivery_created &&
      !turn.response_only)
  );
}
