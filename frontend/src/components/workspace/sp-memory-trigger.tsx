"use client";

import { useQuery } from "@tanstack/react-query";
import {
  BrainCircuit,
  FileText,
  History,
  Layers,
  RefreshCw,
  Search,
} from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useThread } from "@/components/workspace/messages/context";
import { StackReplay } from "@/components/workspace/stack-replay";
import { Tooltip } from "@/components/workspace/tooltip";
import { getAPIClient } from "@/core/api";
import { useI18n } from "@/core/i18n/hooks";
import { memoryView, type MemoryEntry } from "@/core/threads/memory-view";
import type { AgentThreadState } from "@/core/threads/types";

function Timeline({ entries, zh }: { entries: MemoryEntry[]; zh: boolean }) {
  const groups: MemoryEntry[][] = [];
  for (const e of entries) {
    if (e.action === "user_request" || !groups.length) groups.push([]);
    groups.at(-1)?.push(e);
  }
  const labels: Record<string, string> = zh
    ? {
        user_request: "用户请求",
        delegate: "任务委派",
        observe: "返回结果",
        finish: "完成",
        summarize: "记忆摘要",
        replan: "调整计划",
        recall_memory: "长期记忆检索",
      }
    : {
        user_request: "Request",
        delegate: "Delegation",
        observe: "Result",
        finish: "Finish",
        summarize: "Memory summary",
        replan: "Replan",
        recall_memory: "Long-term recall",
      };
  return groups.reverse().map((group, index) => (
    <div
      key={group[0]?.id ?? index}
      className="bg-background mb-4 rounded-2xl border p-4 sm:px-6"
    >
      {group.map((e, i) => {
        const compact =
          e.action === "summarize" ||
          e.action === "finish" ||
          e.format === "structured";
        const preview = compact ? e.summary : e.content;
        return (
          <details
            key={e.id || i}
            className="group/entry relative border-l border-teal-600/30 pb-4 pl-5 last:border-transparent last:pb-0"
          >
            <summary className="cursor-pointer list-none">
              <span className="bg-background absolute top-1.5 -left-[6px] size-[11px] rounded-full border-[3px] border-teal-600" />
              <span className="flex flex-wrap items-center gap-x-2 text-sm">
                <b className="capitalize">{e.actor}</b>
                <span className="text-muted-foreground">
                  {labels[e.action] ?? e.action}
                </span>
                {e.report && (
                  <span className="rounded bg-teal-500/10 px-2 font-mono text-xs font-medium text-teal-800 dark:text-teal-200">
                    {e.report}
                  </span>
                )}
                {e.status !== "active" && (
                  <span className="text-muted-foreground text-xs">
                    {e.status}
                  </span>
                )}
                <span className="text-muted-foreground ml-auto text-xs group-open/entry:hidden">
                  {zh ? "展开记录" : "Details"} ＋
                </span>
                <span className="text-muted-foreground ml-auto hidden text-xs group-open/entry:inline">
                  {zh ? "收起" : "Collapse"} −
                </span>
              </span>
              {preview && (
                <span className="mt-1 line-clamp-3 text-[15px] leading-relaxed group-open/entry:hidden">
                  {preview}
                </span>
              )}
              {e.file && (
                <span className="mt-1 flex items-center gap-2 text-sm">
                  <FileText size={15} />
                  {e.file}
                </span>
              )}
            </summary>
            <div className="bg-muted/55 mt-2 rounded-lg p-3 text-sm">
              <div className="text-muted-foreground mb-2 text-xs">
                {[e.timestamp, e.stage, e.priority, e.ref]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
              <p className="whitespace-pre-wrap">{e.content}</p>
            </div>
          </details>
        );
      })}
    </div>
  ));
}

const pane =
  "min-h-0 overflow-y-auto overscroll-contain px-4 py-4 sm:px-7 [overflow-wrap:anywhere]";
const hint = "mb-3 text-sm text-muted-foreground";
export function SPMemoryTrigger({ threadId }: { threadId: string }) {
  const { thread, isMock } = useThread();
  const zh = useI18n().locale === "zh-CN";
  const [open, setOpen] = useState(false);
  const state = useQuery({
    queryKey: ["thread-memory", threadId, thread.isLoading],
    enabled: open && !!threadId && !isMock,
    queryFn: async () =>
      (await getAPIClient(false).threads.getState<AgentThreadState>(threadId))
        .values,
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
    refetchInterval: open && thread.isLoading ? 5000 : false,
  });
  const snapshot = !isMock ? state.data : undefined;
  const live = thread.isLoading;
  const memory = live
    ? (thread.values.sp_task_memory ?? snapshot?.sp_task_memory)
    : (snapshot?.sp_task_memory ?? thread.values.sp_task_memory);
  const messages =
    live && thread.messages.length >= (snapshot?.messages?.length ?? 0)
      ? thread.messages
      : (snapshot?.messages ?? thread.messages);
  const view = open ? memoryView(memory?.entries, messages) : null;
  const label = zh ? "查看任务记忆" : "Inspect memory";
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <Tooltip content={label}>
        <DialogTrigger asChild>
          <Button
            aria-label={label}
            className="text-muted-foreground hover:text-foreground"
            data-testid="sp-memory-trigger"
            size="sm"
            variant="ghost"
          >
            <BrainCircuit />
            <span className="hidden sm:inline">{zh ? "查看" : "Inspect"}</span>
          </Button>
        </DialogTrigger>
      </Tooltip>
      <DialogContent className="flex h-[min(85dvh,740px)] min-h-0 flex-col gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-[850px] [&>button]:text-white">
        <DialogHeader className="gap-1 bg-[#101e33] px-5 py-5 text-left text-white sm:px-7">
          <DialogTitle className="flex items-center gap-3 text-xl tracking-tight">
            <BrainCircuit className="text-[#58e6c4]" />
            {zh ? "StackPlanner 记忆" : "StackPlanner Memory"}
            {state.isFetching && <RefreshCw className="size-4 animate-spin" />}
          </DialogTitle>
          <DialogDescription className="text-slate-300">
            {zh
              ? "当前对话的任务记忆与工具调用记录"
              : "Task memory and tool activity for this conversation"}
          </DialogDescription>
        </DialogHeader>
        {state.isError && (
          <p role="status" className="px-6 pt-3 text-sm">
            {zh
              ? "无法刷新，显示可用记录。"
              : "Refresh failed. Showing available records."}
          </p>
        )}
        {view && (
          <Tabs
            defaultValue="task"
            className="bg-muted/30 min-h-0 flex-1 gap-0"
          >
            <TabsList
              variant="line"
              className="bg-background w-full shrink-0 justify-start overflow-x-auto border-b px-2 group-data-[orientation=horizontal]/tabs:h-12 sm:px-6 [&_svg]:hidden sm:[&_svg]:inline-flex [&>button]:flex-none [&>button]:text-xs sm:[&>button]:text-[15px]"
            >
              <TabsTrigger value="task">
                <Layers />
                {zh ? "任务记忆" : "Task memory"}
              </TabsTrigger>
              <TabsTrigger value="trail">
                <Search />
                {zh ? "补充检索" : "Research trail"}
              </TabsTrigger>
              <TabsTrigger value="recall">
                <History />
                {zh ? "长期记忆" : "Long-term recall"}
              </TabsTrigger>
            </TabsList>
            <TabsContent value="task" className={pane}>
              <StackReplay
                active={view.active}
                threadId={isMock || live ? "" : threadId}
                zh={zh}
              >
                <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
                  <strong className="text-teal-800 dark:text-teal-200">
                    {zh ? "活跃条目" : "Active entries"} · {view.active.length}
                  </strong>
                  <span className="text-muted-foreground">
                    {zh ? "按请求分组，最近的在前" : "Latest request first"}
                  </span>
                </div>
                {!view.active.length && (
                  <p className={hint}>
                    {state.isFetching
                      ? zh
                        ? "加载中…"
                        : "Loading…"
                      : zh
                        ? "暂无活跃记录。"
                        : "No active entries available."}
                  </p>
                )}
                <Timeline entries={view.active} zh={zh} />
                {!!view.inactive.length && (
                  <details>
                    <summary className="mb-3 cursor-pointer text-sm font-medium">
                      {zh ? "非活跃条目" : "Inactive entries"} ·{" "}
                      {view.inactive.length}
                    </summary>
                    <Timeline entries={view.inactive} zh={zh} />
                  </details>
                )}
              </StackReplay>
            </TabsContent>
            <TabsContent value="trail" className={pane}>
              {!view.trail.length && (
                <p className={hint}>
                  {zh
                    ? "当前记录中未找到针对证据缺口的委派。"
                    : "No assignments for evidence gaps in the available tool history."}
                </p>
              )}
              {view.trail
                .slice()
                .reverse()
                .map((turn, i) => (
                  <article key={turn.id || i} className="mb-5">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-lg font-semibold">
                        {zh ? "针对证据缺口的补充检索" : "Follow-up research"}
                      </h3>
                      {turn.report && (
                        <span className="text-muted-foreground text-sm">
                          {zh ? "报告" : "Report"} · {turn.report}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 mb-3 text-[15px] leading-relaxed">
                      {turn.gaps.length > 1
                        ? zh
                          ? `Central 将 ${turn.gaps.length} 个证据缺口合并为一次检索任务，交给 Researcher。`
                          : `Central asked the Researcher to investigate ${turn.gaps.length} evidence gaps in a single assignment.`
                        : zh
                          ? "Central 请 Researcher 补充这项证据。"
                          : "Central asked the Researcher to investigate this evidence gap."}
                    </p>
                    <div className="bg-background mb-3 overflow-hidden rounded-xl border">
                      <div className="flex justify-between gap-2 bg-teal-500/10 px-4 py-3 text-sm font-semibold text-teal-800 dark:text-teal-200">
                        <span>Central → Researcher</span>
                        <span>{zh ? "返回的材料 ID" : "Material IDs"}</span>
                      </div>
                      {turn.gaps.map((g) => (
                        <div
                          key={g.id}
                          className="flex items-start gap-3 border-t px-4 py-3"
                        >
                          <span className="rounded-md bg-teal-500/10 px-2 py-1 font-mono text-xs font-semibold text-teal-800 uppercase dark:text-teal-200">
                            {g.id}
                          </span>
                          <div className="flex-1 text-[15px] leading-relaxed">
                            {g.label}
                            <div className="text-muted-foreground text-sm">
                              {g.execution === "searched"
                                ? zh
                                  ? "已检索"
                                  : "Searched"
                                : g.execution ||
                                  (zh
                                    ? "无执行详情"
                                    : "Execution details unavailable")}
                            </div>
                          </div>
                          {g.materials.length ? (
                            <details className="max-w-[36%] text-right">
                              <summary className="cursor-pointer font-semibold tabular-nums">
                                {g.materials.length}
                              </summary>
                              <p className="text-muted-foreground font-mono text-xs">
                                {g.materials.join(" · ")}
                              </p>
                            </details>
                          ) : (
                            <span>—</span>
                          )}
                        </div>
                      ))}
                    </div>
                    <p className={hint}>
                      {zh
                        ? "数量为每项检索返回的不同材料 ID 数，无法据此判断独立来源数量或证据是否充分。"
                        : "Counts show distinct material IDs per gap. Several IDs may refer to the same source."}
                    </p>
                    {(turn.reason || turn.task) && (
                      <details open={turn.gaps.some((g) => !g.label)}>
                        <summary className="cursor-pointer text-sm font-semibold">
                          {zh ? "查看委派原文" : "Original assignment"}
                        </summary>
                        {turn.reason && (
                          <p className="mt-2 whitespace-pre-wrap">
                            {turn.reason}
                          </p>
                        )}
                        {turn.task && (
                          <p className="mt-2 whitespace-pre-wrap">
                            {turn.task}
                          </p>
                        )}
                      </details>
                    )}
                  </article>
                ))}
            </TabsContent>
            <TabsContent value="recall" className={pane}>
              <h3 className="mb-2 text-lg font-semibold">
                {zh ? "长期记忆检索" : "Long-term memory recall"}
              </h3>
              {!view.recalls.length && (
                <p className={hint}>
                  {view.requested
                    ? zh
                      ? "已发起检索，当前保存的任务记忆中没有结果详情。"
                      : "Recall was requested. Result details are unavailable in the current task memory."
                    : zh
                      ? "当前记录中未找到长期记忆检索。"
                      : "No recall request in the available records."}
                </p>
              )}
              {view.recalls
                .slice()
                .reverse()
                .map((r, i) => (
                  <article
                    key={i}
                    className="bg-background mb-4 space-y-2 rounded-xl border p-4"
                  >
                    <strong>
                      {zh ? "返回条目" : "Items returned"} · {r.items.length}
                    </strong>
                    {r.query && <p className={hint}>{r.query}</p>}
                    <p>{r.summary}</p>
                    {r.items.map((item, j) => (
                      <div key={j} className="border-t pt-2">
                        <p>{item.content}</p>
                        <p className={hint}>{item.source}</p>
                      </div>
                    ))}
                  </article>
                ))}
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}
