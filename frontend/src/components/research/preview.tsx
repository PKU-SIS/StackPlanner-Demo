"use client";

import {
  ArrowRight,
  ChevronDown,
  FileText,
  History,
  Layers,
  Waypoints,
} from "lucide-react";
import { type ReactNode, useState } from "react";

import { ActivityPanel, SourceCard } from "./activity";

function revealRevision(node: HTMLParagraphElement | null) {
  node?.scrollIntoView?.({ block: "nearest" });
}

// A standalone illustration for the landing page. Nothing in this component
// loads a thread, submits a request or enters the live report projection.
export function ResearchPreview({
  initialChinese = false,
  replay,
  start,
}: {
  initialChinese?: boolean;
  replay?: { en: ReactNode; zh: ReactNode };
  start?: { en: ReactNode; zh: ReactNode };
}) {
  const [zh, setZh] = useState(initialChinese);
  const [tab, setTab] = useState("report");
  const [panel, setPanel] = useState(false);
  const [memory, setMemory] = useState(false);
  const [revision, setRevision] = useState(false);
  const [citation, setCitation] = useState(true);
  const tabs = [
    ["report", zh ? "报告" : "Report", FileText],
    ["sources", zh ? "来源" : "Sources", Layers],
    ["history", zh ? "版本" : "History", History],
  ] as const;
  const topic = zh ? "低代码与无代码平台" : "Low-Code / No-Code Platforms";
  const heading = zh ? "维护成本" : "Maintenance costs";
  const source = {
    id: "12",
    title: zh ? "低代码应用迁移案例" : "Migrating a low-code application",
  };
  const change = zh
    ? "退出平台前，建议用一条完整的审批流程测试导出功能，核对历史记录、权限和自定义组件能否在新环境中恢复。"
    : "Before leaving a platform, export one approval workflow and check that its records, permissions and custom components can be restored.";
  return (
    <div className="sp-frame sp-preview">
      <div className="sp-studio" data-mobile-panel={panel}>
        <ActivityPanel
          sample
          zh={zh}
          roles={{
            researcher: "done",
            outline: "done",
            writer: revision ? "done" : "active",
          }}
          active={!revision}
          sections={6}
          sourceCount={18}
          toolbar={
            <button className="sp-lang" onClick={() => setZh(!zh)}>
              {zh ? "EN" : "中文"}
            </button>
          }
          memory={
            <button
              aria-expanded={memory}
              aria-label={zh ? "查看记忆" : "Inspect memory"}
              onClick={() => setMemory(!memory)}
            >
              <ChevronDown size={18} />
            </button>
          }
          status={
            revision
              ? zh
                ? "第 04 节已修改"
                : "Section 04 revised"
              : zh
                ? "正在撰写第 04 节"
                : "Drafting section 04"
          }
          detail={heading}
        />
        {memory && (
          <div className="sp-memory-note">
            <strong>{zh ? "当前任务 · 示例" : "Current task · Example"}</strong>
            <p>
              {zh
                ? "第 04 节沿用来源 12，将迁移建议与案例中的发现分开。"
                : "Reuse source 12 in section 04. Separate migration advice from the case findings."}
            </p>
            <button onClick={() => setMemory(false)}>
              {zh ? "收起" : "Close"}
            </button>
          </div>
        )}
        <div className="sp-paper">
          <header className="sp-top">
            <button
              className="sp-mobile"
              aria-label={zh ? "协作区" : "Activity"}
              aria-expanded={panel}
              onClick={() => setPanel(!panel)}
            >
              <Waypoints size={19} />
            </button>
            <nav>
              {tabs.map(([id, label, Icon]) => (
                <button
                  key={id}
                  aria-pressed={id === tab}
                  onClick={() => {
                    setPanel(false);
                    setMemory(false);
                    setTab(id);
                  }}
                >
                  <Icon size={18} />
                  {label}
                </button>
              ))}
            </nav>
            <div className="sp-tools">
              <button className="sp-mobile" onClick={() => setZh(!zh)}>
                {zh ? "EN" : "中文"}
              </button>
            </div>
          </header>
          <main className="sp-reader sp-sample" key={tab}>
            <div className="sp-kicker">
              <span>{zh ? "研究报告" : "Research report"}</span>
              <small>{zh ? "交互示例" : "Interactive sample"}</small>
            </div>
            <h1>{topic}</h1>
            <p className="sp-subtitle">
              {zh
                ? "开发效率与长期维护"
                : "Development efficiency and long-term maintenance"}
            </p>
            {tab === "report" && (
              <>
                <div className="sp-progress">
                  <div>
                    {Array.from({ length: 6 }, (_, i) => (
                      <span
                        key={i}
                        data-status={
                          revision || i < 3
                            ? "completed"
                            : i === 3
                              ? "in_flight"
                              : "pending"
                        }
                      />
                    ))}
                  </div>
                  <small>
                    {revision
                      ? zh
                        ? "已完成 6 / 6 节"
                        : "6 of 6 sections complete"
                      : zh
                        ? "已完成 3 / 6 节"
                        : "3 of 6 sections complete"}
                  </small>
                </div>
                <h2>
                  <span>04</span>
                  {heading}
                </h2>
                <p>
                  {zh
                    ? "低代码工具有助于缩短首次交付时间。长期来看，变更成本取决于团队能否顺利迁移数据、业务规则和自定义扩展。"
                    : "Low-code tools can shorten the path to a first release. Over time, the cost of change depends on how easily a team can move its data, business rules and custom extensions."}{" "}
                  <button
                    className="sp-ref"
                    aria-expanded={citation}
                    onClick={() => setCitation(!citation)}
                  >
                    [12]
                  </button>
                </p>
                {citation && <SourceCard source={source} zh={zh} />}
                {revision && (
                  <p className="sp-added" ref={revealRevision}>
                    {change}
                  </p>
                )}
              </>
            )}
            {tab === "sources" && (
              <>
                <h2>{zh ? "第 04 节的引用" : "Section 04 references"}</h2>
                <SourceCard source={source} zh={zh} />
                <p>
                  {zh
                    ? "示例摘要：如果平台不支持导出组件和界面结构，团队可能需要手动重建部分应用。"
                    : "Sample summary. When a platform cannot export components and interface layouts, the team may need to rebuild parts of the application by hand."}
                </p>
              </>
            )}
            {tab === "history" && (
              <>
                <h2>{zh ? "修订示例" : "Revision example"}</h2>
                <p>
                  {zh
                    ? "只在第 04 节末尾增加一条迁移建议，保留原有引用。"
                    : "Add a migration recommendation to section 04 and preserve the citation."}
                </p>
                <p className="sp-added">{change}</p>
              </>
            )}
          </main>
          <footer className="sp-demo-footer">
            <button
              onClick={() => {
                setRevision(!revision);
                setTab("report");
                setCitation(true);
              }}
            >
              {revision
                ? zh
                  ? "返回初稿"
                  : "Show draft"
                : zh
                  ? "预览局部修改"
                  : "Preview revision"}
              <ArrowRight size={17} />
            </button>
            {replay && (zh ? replay.zh : replay.en)}
            {start ? (
              zh ? (
                start.zh
              ) : (
                start.en
              )
            ) : replay ? null : (
              <small>StackPlanner · {zh ? "离线示例" : "Offline sample"}</small>
            )}
          </footer>
        </div>
      </div>
    </div>
  );
}
