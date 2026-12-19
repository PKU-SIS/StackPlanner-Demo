type Row = Record<string, unknown>;

function row(value: unknown): Row {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Row)
    : {};
}

function rows(value: unknown): Row[] {
  return Array.isArray(value)
    ? value.map(row).filter((item) => Object.keys(item).length > 0)
    : [];
}

function strings(value: unknown): string[] {
  return Array.isArray(value)
    ? [
        ...new Set(
          value.filter((id): id is string => typeof id === "string" && !!id),
        ),
      ]
    : [];
}

function text(value: unknown) {
  return typeof value === "string" ? value : "";
}

function payload(value: unknown): Row {
  if (typeof value !== "string") return row(value);
  try {
    return row(JSON.parse(value));
  } catch {
    return {};
  } // Tool previews can end mid-JSON.
}

// Only quote an unambiguous parenthesized label. Keep the full task available.
function gapLabel(task: string, id: string) {
  if (!/^g\d+$/.test(id)) return "";
  const labels = Array.from(task.matchAll(/\b(g\d+)\s*\(([^()]+)\)/g)).filter(
    (match) => match[1] === id,
  );
  const label = labels.length === 1 ? (labels[0]?.[2] ?? "") : "";
  // Omit a trailing list of internal outline nodes in the compact view.
  return label.replace(/,?\s+for n\d+(?:\/n\d+)*$/, "");
}

function entryView(e: Row) {
  const meta = row(e.metadata),
    body = payload(e.content);
  return {
    id: text(e.id),
    actor: text(e.actor),
    localEdit: meta.report_task === "local_edit",
    action: text(e.action),
    status: text(e.status),
    stage: text(e.stage),
    priority: text(e.priority),
    ref: text(e.result_ref),
    content: text(e.content),
    report: text(meta.report_id) || text(body.report_id),
    file: text(body.final_report).split("/").pop(),
    summary: text(body.summary),
    timestamp: text(e.ts),
    format: text(e.content).trimStart().startsWith("{")
      ? "structured"
      : "plain",
  };
}
export type MemoryEntry = ReturnType<typeof entryView>;

export function memoryView(entries: unknown, messages: unknown) {
  const memory = rows(entries);
  const active: MemoryEntry[] = [],
    inactive: MemoryEntry[] = [];
  for (const e of memory) {
    (e.status === "active" || e.status === "pinned" ? active : inactive).push(
      entryView(e),
    );
  }
  const recalls = memory.flatMap((e) => {
    const recall = row(row(e.metadata).recall);
    if (e.action !== "recall_memory" || !Array.isArray(recall.items)) return [];
    return [
      {
        query: text(recall.query),
        summary: text(recall.summary),
        items: rows(recall.items).map((item) => ({
          content: text(item.content),
          source: text(item.source),
        })),
      },
    ];
  });
  const log = rows(messages);
  const results = new Map<string, Row>();
  let requested = memory.some((e) => e.action === "recall_memory");
  for (const m of log) {
    if (m.type !== "tool") continue;
    if (m.name === "sp_recall_memory") requested = true;
    if (m.name === "sp_delegate" && text(m.tool_call_id)) {
      const response = payload(m.content);
      if (!response.error)
        results.set(text(m.tool_call_id), payload(response.result));
    }
  }
  const trail = log.flatMap((m) =>
    m.type === "ai"
      ? rows(m.tool_calls).flatMap((call) => {
          if (call.name === "sp_recall_memory") requested = true;
          const args = row(call.args);
          if (call.name !== "sp_delegate" || args.target_agent !== "researcher")
            return [];
          const id = text(call.id);
          const result = results.get(id);
          const attempts = rows(result?.gap_attempts);
          const ids = new Set([
            ...strings(row(args.metadata).report_gap_ids),
            ...attempts.map((a) => text(a.gap_id)).filter(Boolean),
          ]);
          if (!ids.size) return [];
          const task = text(args.task);
          return [
            {
              id,
              task,
              reason: text(args.reason),
              report: text(result?.report_id),
              gaps: [...ids].map((gap) => {
                const attempt = attempts.find((a) => a.gap_id === gap);
                return {
                  id: gap,
                  label: gapLabel(task, gap),
                  execution: text(attempt?.execution),
                  materials: strings(attempt?.material_ids),
                };
              }),
            },
          ];
        })
      : [],
  );
  return { active, inactive, recalls, requested, trail };
}

/** Fail closed if the checkpoint changed between the two read requests. */
export function stackReplay(entries: MemoryEntry[], value: unknown) {
  const event = row(value);
  const summary = entries.at(-1);
  if (
    summary?.action !== "summarize" ||
    !summary.id ||
    summary.id !== event.summary_id ||
    event.after !== entries.length ||
    !Array.isArray(event.sources) ||
    event.sources.length < 2 ||
    event.before !== entries.length + event.sources.length - 1 ||
    !event.sources.every((s: unknown) => typeof s === "string" && !!s) ||
    !Array.isArray(event.recent_ids)
  )
    return null;
  const ids = strings(event.recent_ids);
  const recent = entries.slice(0, -1).filter((e) => ids.includes(e.id));
  if (
    !recent.length ||
    recent.length !== event.recent_ids.length ||
    recent.some((e, i) => e.id !== ids[i])
  )
    return null;
  return {
    summary,
    recent,
    sources: event.sources as string[],
    before: entries.length + event.sources.length - 1,
    after: entries.length,
    automatic: event.automatic === true,
  };
}
