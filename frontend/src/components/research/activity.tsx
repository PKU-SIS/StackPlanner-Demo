import {
  ArrowUpRight,
  FileText,
  ActivityIcon,
  BookOpen,
  Check,
  Database,
  Files,
  Layers3,
  Network,
  PenTool,
  Search,
  X,
} from "lucide-react";
import type { ReactNode } from "react";

import { PRODUCT_NAME } from "@/core/branding";
import type { Activity, Reference } from "@/core/threads/research";

const agents = [
  { role: "researcher", label: "Researcher", Icon: Search },
  { role: "outline", label: "Outline", Icon: Network },
  { role: "writer", label: "Writer", Icon: PenTool },
] as const;

export function AgentMap({
  roles,
  active,
  zh,
}: {
  roles: Activity;
  active: boolean;
  zh: boolean;
}) {
  const labels = zh
    ? { idle: "未运行", active: "运行中", done: "已完成", error: "失败或停止" }
    : {
        idle: "Idle",
        active: "Working",
        done: "Completed",
        error: "Failed or stopped",
      };
  return (
    <div className="sp-map" data-active={active}>
      <svg
        className="sp-wires"
        viewBox="0 0 360 244"
        fill="none"
        aria-hidden="true"
      >
        {[85, 65].map((r) => (
          <circle
            key={r}
            cx="180"
            cy="92"
            r={r}
            stroke="#398c96"
            strokeDasharray={r === 85 ? "1 5" : "2 4"}
            opacity=".7"
          />
        ))}
        <g className="sp-orbit">
          <circle cx="180" cy="7" r="2.5" fill="#58f5cf" />
          <circle cx="245" cy="92" r="2" fill="#93caff" />
          <circle cx="95" cy="92" r="2" fill="#58f5cf" />
        </g>
        {agents.map(({ role }, i) => (
          <path
            key={role}
            data-state={roles[role]}
            d={`M180 148 C180 182 ${60 + i * 120} 160 ${60 + i * 120} 208`}
          />
        ))}
      </svg>
      <div className="sp-hub">
        <Layers3 />
        <b>Central</b>
      </div>
      <div className="sp-agents">
        {agents.map(({ role, label, Icon }) => (
          <div key={role} data-state={roles[role]} title={labels[roles[role]]}>
            <span>
              <Icon />
              {roles[role] === "done" ? (
                <Check />
              ) : roles[role] === "error" ? (
                <X />
              ) : null}
            </span>
            {label}
            <span className="sp-hidden">{labels[roles[role]]}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ActivityPanel({
  zh,
  roles,
  active,
  status,
  detail,
  toolbar,
  memory,
  sourceCount,
  sections,
  entries,
  sample = false,
  replay = false,
}: {
  zh: boolean;
  roles: Activity;
  active: boolean;
  status: string;
  detail?: string;
  toolbar?: ReactNode;
  memory?: ReactNode;
  sourceCount?: number;
  sections: number;
  entries?: number;
  sample?: boolean;
  replay?: boolean;
}) {
  return (
    <aside className="sp-panel">
      <header>
        <Layers3 className="sp-mark" />
        <strong>{PRODUCT_NAME}</strong>
        {toolbar}
      </header>
      <div className="sp-panel-body">
        <div className="sp-panel-title">
          <h2>{zh ? "智能体协作" : "Agent activity"}</h2>
          <span data-active={active}>
            {replay
              ? zh
                ? "轨迹回放"
                : "Replay"
              : sample
                ? zh
                  ? "示例"
                  : "Sample"
                : active
                  ? zh
                    ? "运行中"
                    : "Live"
                  : zh
                    ? "待命"
                    : "Standby"}
          </span>
        </div>
        <AgentMap active={active} roles={roles} zh={zh} />
        <div className="sp-stage" role="status">
          <ActivityIcon />
          <div>
            <strong>{status}</strong>
            {detail && <p title={detail}>{detail}</p>}
          </div>
        </div>
        <div className="sp-memory">
          <div className="sp-memory-head">
            <Database />
            <strong>{zh ? "任务记忆" : "Task Memory"}</strong>
            {memory}
          </div>
          {entries !== undefined && (
            <div>
              <Files />
              {zh ? "记忆条目" : "Memory entries"}
              <b>{entries}</b>
            </div>
          )}
          <div>
            <BookOpen />
            {zh ? "本轮写作任务" : "Writing tasks this turn"}
            <b>{sections || "—"}</b>
          </div>
          <div>
            <Search />
            {zh ? "文中来源" : "Cited sources"}
            <b>{sourceCount ?? "—"}</b>
          </div>
        </div>
      </div>
    </aside>
  );
}

export function SourceCard({ source, zh }: { source: Reference; zh: boolean }) {
  return (
    <div className="sp-source">
      <FileText size={19} />
      <div>
        <small>
          {zh ? "来源" : "Source"} {source.id}
        </small>
        {source.url ? (
          <a target="_blank" rel="noopener noreferrer" href={source.url}>
            {source.title} <ArrowUpRight size={16} />
          </a>
        ) : (
          <strong>{source.title}</strong>
        )}
        {source.url && <p>{new URL(source.url).hostname}</p>}
      </div>
    </div>
  );
}
