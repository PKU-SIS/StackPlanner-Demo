"use client";

import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  Check,
  FileText,
  Layers,
  Play,
  Send,
  Square,
  UserRound,
} from "lucide-react";
import { type ReactNode, useEffect, useState } from "react";

import { fetch as fetchWithAuth } from "@/core/api/fetcher";
import { getBackendBaseURL } from "@/core/config";
import { type MemoryEntry, stackReplay } from "@/core/threads/memory-view";

import styles from "./stack-replay.module.css";

function StackCard({ entry: e, zh }: { entry: MemoryEntry; zh: boolean }) {
  const { actor, action } = e;
  const labels: Record<string, string> = zh
    ? {
        user_request: "用户请求",
        delegate: "委派任务",
        observe: "返回结果",
        finish: "完成任务",
      }
    : {
        user_request: "User request",
        delegate: "Delegation",
        observe: "Result",
        finish: "Task complete",
      };
  const Icon =
    action === "user_request"
      ? UserRound
      : action === "delegate"
        ? Send
        : action === "finish"
          ? Check
          : FileText;
  const body =
    action === "finish"
      ? ""
      : e.file
        ? [e.report, e.file].filter(Boolean).join("  /  ")
        : e.localEdit
          ? zh
            ? "局部修改报告"
            : "Local report edit"
          : e.format === "plain"
            ? e.content.split(/(?<=\.)\s/)[0]
            : e.summary;
  return (
    <div className={styles.card} data-action={action}>
      <Icon size={17} aria-hidden />
      <div className="min-w-0">
        <div className="text-[15px] font-semibold capitalize">
          {action !== "user_request" && actor && actor + " · "}
          {labels[action] ?? action}
        </div>
        {body && (
          <div className="text-muted-foreground line-clamp-2 text-sm leading-5">
            {body}
          </div>
        )}
      </div>
    </div>
  );
}

type Replay = NonNullable<ReturnType<typeof stackReplay>>;

function ReplayPanel({ event, zh }: { event: Replay; zh: boolean }) {
  // The sequence comes from the checkpoint. Playback duration is illustrative.
  const [step, setStep] = useState<number | null>(null);
  const playing = step !== null;
  const cards = event.recent.slice(-4);
  const count = cards.length;
  const collapsed = step === null || step > count;
  const folding = step === count;
  useEffect(() => {
    if (step === null) return;
    const timer = window.setTimeout(
      () => setStep(step > count ? null : step + 1),
      step < count - 1
        ? 1400
        : step === count - 1
          ? 2100
          : step === count
            ? 900
            : 3200,
    );
    return () => window.clearTimeout(timer);
  }, [step, count]);
  const names: Record<string, string> = zh
    ? {
        replan: "调整计划",
        inspect_evidence: "查看证据",
        inspect_draft: "阅读章节草稿",
        inspect_sources: "核对已有来源",
        reuse_version: "复用报告版本",
        finish: "任务完成",
        summarize: "旧摘要",
        delegate: "委派",
        observe: "结果",
        user_request: "用户请求",
      }
    : {
        replan: "Replan",
        inspect_evidence: "Trace evidence",
        inspect_draft: "Read section draft",
        inspect_sources: "Check saved sources",
        reuse_version: "Reuse report version",
        finish: "Finish",
        summarize: "Prior summary",
        delegate: "Delegation",
        observe: "Result",
        user_request: "Request",
      };
  const sources = event.sources;
  return (
    <section className={styles.panel} data-testid="stack-replay">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xl font-semibold tracking-tight">
          {zh ? "任务记忆栈" : "Task memory stack"}
        </h3>
        <button
          type="button"
          onClick={() => setStep(playing ? null : 0)}
          className={styles.play}
          data-testid="replay-toggle"
        >
          {playing ? <Square size={13} /> : <Play size={14} />}
          {playing
            ? zh
              ? "结束回放"
              : "End replay"
            : zh
              ? "回放压缩过程"
              : "Replay condensation"}
        </button>
      </div>
      <div className="text-muted-foreground mt-1 mb-4 text-sm">
        {playing
          ? zh
            ? "回放已保存的任务记录 · 时间已压缩"
            : "Recorded activity · Timings compressed"
          : zh
            ? "根据相邻存档还原最近一次记忆压缩"
            : "Last condensation · Verified against consecutive checkpoints"}
      </div>
      <div className={styles.grid}>
        <div>
          <h4>
            {zh ? "本轮最近记录" : "Latest turn"}{" "}
            <span>{zh ? "最新在上" : "Newest first"}</span>
          </h4>
          <div className={styles.stack}>
            {cards
              .slice(0, playing ? Math.min(count, (step ?? 0) + 1) : count)
              .reverse()
              .map((e) => (
                <StackCard key={e.id} entry={e} zh={zh} />
              ))}
          </div>
        </div>
        <div>
          <h4>
            {zh ? "较早的记忆" : "Earlier entries"}{" "}
            <span>
              {event.automatic
                ? zh
                  ? "自动压缩"
                  : "Automatic"
                : zh
                  ? "摘要"
                  : "Summary"}
            </span>
          </h4>
          <div className={styles.fold} data-folding={folding}>
            {collapsed ? (
              <div className={styles.summary}>
                <Layers size={26} />
                <b>{zh ? "一条记忆摘要" : "1 memory summary"}</b>
                <span>
                  {zh
                    ? `合并了 ${sources.length} 条较早的记录`
                    : `Condensed from ${sources.length} earlier entries`}
                </span>
              </div>
            ) : (
              sources.map((action, i) => (
                <div
                  className={styles.source}
                  style={{
                    transform: folding
                      ? `translateY(${(sources.length / 2 - i - 0.5) * 115}%) scale(.88)`
                      : undefined,
                  }}
                  key={i}
                >
                  <span>{String(i + 1).padStart(2, "0")}</span>
                  {names[action] ?? action}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
      <div className={styles.total} aria-live="polite">
        {step !== null && step < count - 1 ? (
          <>
            <span>{zh ? "本轮记录" : "Latest turn"}</span>
            <b>
              {step + 1} / {count}
            </b>
            <span className="ml-auto text-sm text-[#a0eedb]">
              {zh ? "按记录顺序入栈" : "Adding entries in recorded order"}
            </span>
          </>
        ) : (
          <>
            <span>{zh ? "活跃记忆条目" : "Active entries"}</span>
            <b>{event.before}</b>
            {collapsed && (
              <>
                <ArrowRight size={20} />
                <b className="text-[#67f3ce]">{event.after}</b>
              </>
            )}
            <span className="ml-auto text-sm text-[#a0eedb]">
              {collapsed
                ? zh
                  ? `保留 ${event.after - 1} 条，新增 1 条摘要`
                  : `${event.after - 1} retained + 1 summary`
                : folding
                  ? zh
                    ? "正在合并记录"
                    : "Condensing entries"
                  : zh
                    ? "压缩前"
                    : "Before condensation"}
            </span>
          </>
        )}
      </div>
    </section>
  );
}

export function StackReplay({
  children,
  threadId,
  active,
  zh,
}: {
  children: ReactNode;
  threadId: string;
  active: MemoryEntry[];
  zh: boolean;
}) {
  const last = active.at(-1);
  const query = useQuery({
    queryKey: ["thread-memory-condensation", threadId, last?.id],
    enabled: !!threadId && last?.action === "summarize",
    queryFn: async ({ signal }) => {
      const resp = await fetchWithAuth(
        `${getBackendBaseURL()}/api/threads/${encodeURIComponent(threadId)}/memory-condensation`,
        { signal },
      );
      if (!resp.ok) throw new Error("Memory history unavailable");
      return (await resp.json()) as unknown;
    },
    gcTime: 0,
    retry: false,
    refetchOnWindowFocus: false,
  });
  const event = stackReplay(active, query.data);
  if (!threadId || !event) return children;
  return (
    <>
      <ReplayPanel key={event.summary.id} event={event} zh={zh} />
      <details>
        <summary className="mb-3 cursor-pointer text-sm font-semibold">
          {zh ? "查看当前记忆记录" : "Inspect current records"}
        </summary>
        {children}
      </details>
    </>
  );
}
