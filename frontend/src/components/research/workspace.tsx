"use client";

import {
  FileText,
  History,
  Layers,
  MessagesSquare,
  PanelLeft,
  Waypoints,
} from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";

import { SidebarTrigger } from "@/components/ui/sidebar";
import { useArtifacts } from "@/components/workspace/artifacts";
import { useThread } from "@/components/workspace/messages/context";
import { useMaybeSidecar } from "@/components/workspace/sidecar";
import { SPMemoryTrigger } from "@/components/workspace/sp-memory-trigger";
import { useArtifactContent } from "@/core/artifacts/hooks";
import { useI18n } from "@/core/i18n/hooks";
import { extractPresentFilesFromMessage } from "@/core/messages/utils";
import { useSubtaskContext } from "@/core/tasks/context";
import { useThreadReportView } from "@/core/threads/hooks";
import {
  dialogueOutcome,
  type ReportDialogueView,
} from "@/core/threads/report-dialogue";
import {
  preferDocument,
  versionFiles,
  readReport,
  reportFile,
  researchActivity,
} from "@/core/threads/research";
import { env } from "@/env";

import { ActivityPanel } from "./activity";
import { ReportReader } from "./reader";
import { SearchFeed } from "./search-feed";

type Tab = "history" | "report" | "sources" | "conversation";

export function ResearchWorkspace({
  threadId,
  isNewThread,
  welcome,
  needsAnswer,
  dialogue,
  actions,
  conversation,
  composer,
  title,
}: {
  threadId: string;
  isNewThread: boolean;
  welcome: boolean;
  needsAnswer: boolean;
  dialogue?: ReportDialogueView | null;
  actions: ReactNode;
  conversation: ReactNode;
  composer: ReactNode;
  title: ReactNode;
}) {
  const { thread, isMock } = useThread();
  const { locale, t } = useI18n();
  const zh = locale === "zh-CN";
  const { select: openArtifact, setOpen } = useArtifacts();
  const sidecar = useMaybeSidecar();
  const { tasks } = useSubtaskContext();
  const enabled =
    !isNewThread && !isMock && env.NEXT_PUBLIC_STATIC_WEBSITE_ONLY !== "true";
  const { data } = useThreadReportView(threadId, {
    enabled,
    isMock,
    isLoading: thread.isLoading,
  });
  const view =
    enabled &&
    data &&
    data.status !== "not_report" &&
    (!thread.isLoading ||
      data.status === "running" ||
      data.status === "awaiting_user")
      ? data
      : null;
  const { roles, nodes, writing, queries, userMessageId } = researchActivity(
    thread.messages,
    tasks,
    view,
    thread.isLoading,
  );
  const versions = dialogue?.available ? dialogue.versions : [];
  const presented = useMemo(
    () =>
      versionFiles([
        ...(thread.values.artifacts ?? []),
        ...thread.messages.flatMap(extractPresentFilesFromMessage),
      ]),
    [thread.values.artifacts, thread.messages],
  );
  const activeReport = dialogue?.binding?.report_id;
  const previousPath = activeReport ? presented.get(activeReport) : null;
  const turn = dialogue?.current_turn;
  const scope = JSON.stringify([threadId, userMessageId, turn?.status]);
  const [selection, setSelection] = useState<{
    scope: string;
    tab: Tab;
    draft?: string;
  }>();
  const selected = selection?.scope === scope ? selection : undefined;
  const file =
    reportFile(view, nodes, selected?.draft) ??
    (enabled && !view && !thread.isLoading && previousPath
      ? { path: previousPath, draft: undefined }
      : undefined);
  const { content, isLoading, error } = useArtifactContent({
    filepath: file?.path ?? "",
    threadId,
    enabled: !!file,
  });
  const report = useMemo(() => readReport(content ?? ""), [content]);
  const [compact, setCompact] = useState(false);
  const [showActivity, setShowActivity] = useState(false);
  const tabs = [
    ["report", zh ? "报告" : "Report", FileText],
    ["sources", zh ? "来源" : "Sources", Layers],
    ["history", zh ? "版本" : "History", History],
    ["conversation", zh ? "对话" : "Conversation", MessagesSquare],
  ] as const;
  const active = thread.isLoading || view?.status === "running";
  const gathering =
    active &&
    !file &&
    !nodes.length &&
    (queries.length > 0 ||
      roles.researcher === "active" ||
      roles.outline === "active");
  const hasReport =
    gathering || !!file || nodes.length > 0 || versions.length > 0;
  const tab =
    !hasReport ||
    needsAnswer ||
    welcome ||
    thread.error ||
    (selected?.tab === "history" && !versions.length)
      ? "conversation"
      : (selected?.tab ??
        (gathering || ((file || nodes.length > 0) && preferDocument(view, turn))
          ? "report"
          : "conversation"));
  const stage = writing.length
    ? zh
      ? `正在撰写 ${writing.length} 节`
      : `Writing ${writing.length} section${writing.length > 1 ? "s" : ""}`
    : gathering
      ? roles.outline === "active"
        ? zh
          ? "正在规划章节"
          : "Planning sections"
        : roles.researcher === "active"
          ? zh
            ? "正在检索资料"
            : "Researching sources"
          : zh
            ? "正在协调研究"
            : "Coordinating research"
      : view
        ? {
            running: t.conversation.reportStatus.running,
            stopped: t.conversation.reportStatus.stopped,
            delivered: t.conversation.reportStatus.delivered,
            technical_error: t.conversation.reportStatus.technical,
            awaiting_user: t.conversation.reportStatus.awaiting,
            incomplete: t.conversation.reportStatus.incomplete,
            not_report: "",
          }[view.status]
        : active
          ? zh
            ? "正在处理请求"
            : "Working on your request"
          : welcome
            ? zh
              ? "等待研究问题"
              : "Ready for a research question"
            : zh
              ? "当前会话"
              : "Conversation";
  const detail = writing.length
    ? writing.map((n) => n.title).join(" · ")
    : active
      ? (thread.values.sp_current_stage ?? undefined)
      : undefined;
  const memory = thread.values.sp_task_memory?.entries;
  return (
    <div className="sp-frame">
      <div
        className="sp-studio"
        data-compact={compact}
        data-mobile-panel={showActivity}
      >
        <ActivityPanel
          zh={zh}
          roles={roles}
          active={active}
          status={
            dialogue && turn && !active && !preferDocument(view, turn)
              ? dialogueOutcome(dialogue, false, zh)
              : stage
          }
          detail={detail}
          sourceCount={report.sources.length || undefined}
          sections={nodes.length}
          entries={Array.isArray(memory) ? memory.length : undefined}
          toolbar={
            <button
              className="sp-collapse"
              type="button"
              aria-label={zh ? "收起协作区" : "Collapse activity"}
              onClick={() => setCompact(true)}
            >
              <PanelLeft size={18} />
            </button>
          }
          memory={enabled ? <SPMemoryTrigger threadId={threadId} /> : null}
        />
        <div className="sp-paper">
          <header className="sp-top">
            <SidebarTrigger />
            <button
              className="sp-expand"
              type="button"
              aria-label={zh ? "显示协作区" : "Show activity"}
              onClick={() => setCompact(false)}
            >
              <Waypoints size={19} />
            </button>
            <button
              className="sp-mobile"
              type="button"
              aria-label={zh ? "智能体协作" : "Agent activity"}
              aria-expanded={showActivity}
              onClick={() => setShowActivity(!showActivity)}
            >
              <Waypoints size={19} />
            </button>
            <div className={hasReport ? "sp-hidden" : "sp-title"}>
              {welcome ? (zh ? "新建研究" : "New research") : null}
              {title}
            </div>
            {hasReport && (
              <nav>
                {tabs
                  .filter(([key]) => key !== "history" || versions.length > 0)
                  .map(([key, label, Icon]) => (
                    <button
                      type="button"
                      key={key}
                      aria-pressed={key === tab}
                      disabled={
                        key !== "conversation" &&
                        (needsAnswer ||
                          !!thread.error ||
                          (key !== "history" &&
                            !file &&
                            !nodes.length &&
                            !(key === "report" && gathering)))
                      }
                      onClick={() => {
                        setSelection({
                          scope,
                          tab: key,
                          draft: selected?.draft,
                        });
                        setShowActivity(false);
                      }}
                    >
                      <Icon size={16} />
                      {label}
                    </button>
                  ))}
              </nav>
            )}
            <div className="sp-tools">{actions}</div>
          </header>
          <main className="sp-main">
            <div className="sp-output" hidden={tab !== "conversation"}>
              {conversation}
            </div>
            {tab === "history" && (
              <article className="sp-reader">
                <div className="sp-kicker">
                  <span>{zh ? "已交付版本" : "Delivered versions"}</span>
                </div>
                {versions.map((version, i) => {
                  const path = presented.get(version.report_id);
                  return (
                    <div className="sp-version" key={version.version_id}>
                      <strong>
                        {zh ? "版本" : "Version"} {i + 1}
                      </strong>
                      {version.is_active && (
                        <span>{zh ? "当前" : "Current"}</span>
                      )}
                      {path ? (
                        <button
                          onClick={() => {
                            sidecar?.close();
                            openArtifact(path);
                            setOpen(true);
                          }}
                        >
                          {zh ? "查看文件" : "View file"} <FileText size={15} />
                        </button>
                      ) : (
                        <small>
                          {zh ? "未找到对应文件" : "File unavailable"}
                        </small>
                      )}
                    </div>
                  );
                })}
              </article>
            )}
            {gathering && tab === "report" && (
              <article className="sp-reader">
                <SearchFeed
                  queries={queries}
                  planning={roles.outline === "active"}
                  zh={zh}
                />
              </article>
            )}
            {!(gathering && tab === "report") &&
              tab !== "conversation" &&
              tab !== "history" && (
                <ReportReader
                  key={file?.path ?? threadId}
                  threadId={threadId}
                  zh={zh}
                  nodes={nodes}
                  path={file?.path}
                  draft={file?.draft}
                  content={content}
                  loading={isLoading}
                  error={!!error}
                  showSources={tab === "sources"}
                  {...report}
                  onSelect={(draft) =>
                    setSelection({ scope, tab: "report", draft })
                  }
                />
              )}
            {composer}
          </main>
        </div>
      </div>
    </div>
  );
}
