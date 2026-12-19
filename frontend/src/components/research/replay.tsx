"use client";

import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronDown,
  CirclePause,
  CirclePlay,
  Clock3,
  FileText,
  Layers3,
  MessagesSquare,
  RotateCcw,
  Waypoints,
  X,
} from "lucide-react";
import { useState, useEffect } from "react";

import { readReport, type Activity } from "@/core/threads/research";

import { ActivityPanel, SourceCard } from "./activity";
import data from "./recording.json";
import { SearchFeed } from "./search-feed";

const labels = ["提问", "检索", "大纲", "写作", "报告", "续改", "追问"];
const times = data.frames;
const clock = (time: number) =>
  [Math.floor(Math.round(time) / 60), Math.round(time) % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
const docs = data.documents.map((text) => ({
  ...readReport(text),
  text: text.split(/^## (?:来源|参考文献|References|Sources)\s*$/m)[0] ?? text,
}));
function startPoint() {
  if (typeof window === "undefined") return 0;
  const hash = window.location.hash;
  if (hash === "#play") return 1;
  if (hash === "#edit") return times.map((f) => f.stage).lastIndexOf(5);
  const stage = [
    "",
    "#search",
    "#outline",
    "#writing",
    "#report",
    "#revision",
    "#qa",
  ].indexOf(hash);
  return Math.max(
    0,
    times.findIndex((f) => f.stage === stage && (stage !== 6 || !f.active)),
  );
}
const initial = {
  researcher: "idle",
  outline: "idle",
  writer: "idle",
} as const;
function Inline({
  text,
  version,
  select,
}: {
  text: string;
  version: number;
  select: (id: string) => void;
}) {
  const doc = docs[version];
  return (
    <>
      {text.split(/(\[S?\d+\]|\*\*[^*]+\*\*)/g).map((part, i) => {
        if (part.startsWith("**"))
          return (
            <strong key={i}>
              <Inline
                text={part.slice(2, -2)}
                version={version}
                select={select}
              />
            </strong>
          );
        const raw = part.slice(1, -1);
        const id = String(
          data.mapping[raw as keyof typeof data.mapping] ?? raw,
        );
        return part.startsWith("[") && doc?.entries.has(id) ? (
          <button key={i} className="sp-ref" onClick={() => select(id)}>
            {part}
          </button>
        ) : (
          part
        );
      })}
    </>
  );
}

export function ResearchReplay({ workspace }: { workspace?: React.ReactNode }) {
  const [pos, setPos] = useState(0);
  useEffect(() => {
    function jump() {
      const target = startPoint();
      setPos(target);
      play(window.location.hash === "#play");
      view("");
      select("");
      expandPrompt(false);
      show(false);
    }
    jump();
    window.addEventListener("hashchange", jump);
    return () => window.removeEventListener("hashchange", jump);
  }, []);
  const [playing, play] = useState(false);
  const [rate, speed] = useState(1);
  const [panel, show] = useState(false);
  const [mode, view] = useState("");
  const [source, select] = useState("");
  const [expand, expandPrompt] = useState(false);
  const f = times[pos]!;
  const { stage, turn, at, detail, status, version } = f;
  const done = pos === times.length - 1;
  const roles = (pos ? f.roles : initial) as Activity;
  const active = f.active;
  const doc = docs[version];
  const isReady = version >= 0;
  const ref = doc?.entries.get(source);
  const queries = data.searches.slice(0, f.searches);
  const completed = data.chapters.filter((c) => c.at <= at).length;
  const info = mode === "info";
  const open = (tab: string) => {
    view(tab);
    select("");
    play(false);
    show(false);
  };
  function seek(i: number, auto = false) {
    if (i < 0 || i >= times.length) return;
    open("");
    setPos(i);
    play(auto);
    expandPrompt(false);
  }
  useEffect(() => {
    if (!playing || done) return;
    const timer = setTimeout(() => {
      setPos(pos + 1);
      select("");
      expandPrompt(false);
      if (pos === times.length - 2) play(false);
    }, f.ms / rate);
    return () => clearTimeout(timer);
  }, [playing, done, pos, rate, f.ms]);
  const cite = (id: string) => {
    select(id);
    play(false);
  };
  const render = (text: string, v = version) =>
    text
      .split(/\n+/)
      .filter(Boolean)
      .map((line, i) => {
        const body = (
          <Inline text={line.replace(/^#+\s+/, "")} version={v} select={cite} />
        );
        return line.startsWith("# ") ? (
          <h1 key={i}>{body}</h1>
        ) : line.startsWith("## ") ? (
          <h2 key={i}>{body}</h2>
        ) : line.startsWith("### ") ? (
          <h3 key={i}>{body}</h3>
        ) : (
          <p key={i}>{body}</p>
        );
      });
  const navigate = (s: number) =>
    seek(
      s === 6 || s === 5
        ? times.map((x) => x.stage).lastIndexOf(s)
        : times.findIndex((x) => x.stage === s),
    );
  const ask = data.questions[turn - 1] ?? "";
  const showIntro = pos === 0 && !mode;
  const writing = stage === 3;
  const reading = stage === 4 || mode === "doc";
  return (
    <div className="sp-frame sp-preview rp" data-playing={playing}>
      <div className="sp-studio" data-mobile-panel={panel}>
        <ActivityPanel
          replay
          zh
          roles={roles}
          active={active}
          status={status}
          detail={detail}
          sourceCount={doc?.entries.size}
          sections={at >= data.outlineAt ? data.chapters.length : 0}
          toolbar={
            <button className="sp-lang" onClick={() => open("info")}>
              #17 · 运行记录
            </button>
          }
          memory={
            <button aria-label="查看任务记录" onClick={() => open("info")}>
              <ChevronDown size={18} />
            </button>
          }
        />
        <div className="sp-paper">
          <header className="sp-top">
            <button
              className="sp-mobile"
              aria-label="智能体协作"
              onClick={() => show(!panel)}
            >
              <Waypoints size={19} />
            </button>
            <nav>
              {labels.map((s, i) => (
                <button
                  key={s}
                  aria-pressed={stage === i}
                  onClick={() => navigate(i)}
                >
                  <span>{i < stage ? <Check size={14} /> : i + 1}</span>
                  {s}
                </button>
              ))}
            </nav>
            {workspace}
          </header>
          <main
            className="sp-reader rp-main"
            key={mode || String(stage) + (f.scene === "question" ? "q" : "")}
            onWheel={() => play(false)}
            onTouchMove={() => play(false)}
          >
            {!showIntro && (
              <div className="rp-line">
                <span>
                  第 {turn} 轮 ·{" "}
                  {turn === 1
                    ? "报告生成"
                    : turn === 2
                      ? "局部修改"
                      : "只读问答"}
                </span>
                <span>
                  <Clock3 size={14} /> 实际经过 {clock(at)}
                </span>
              </div>
            )}
            {mode && (
              <button className="rp-return" onClick={() => open("")}>
                <X size={16} />
                返回回放
              </button>
            )}
            {info ? (
              <section className="rp-info">
                <h1>这次研究如何完成</h1>
                <p>
                  DeepResearch Bench #17 原题 · StackPlanner 原生执行图 ·
                  DeepSeek Flash
                </p>
                <p>
                  这是按实际事件压缩的回放。首轮采用演示篇幅范围
                  3,000–15,000，后两轮是演示追加要求。播放不调用模型。
                </p>
                <p>
                  另一次试跑的首稿估算为
                  6,996，未通过一万字档的篇幅检查。这里展示的是重新开始的独立会话。
                </p>
                <h3>当前任务记录</h3>
                {times
                  .slice(1, pos + 1)
                  .reverse()
                  .map((x, i) => (
                    <button key={i} onClick={() => seek(pos - i)}>
                      <time>{clock(x.at)}</time>
                      <strong>{x.status}</strong>
                      <span>{x.detail}</span>
                    </button>
                  ))}
                {!pos && <p>点击开始，查看每一步的任务记录。</p>}
              </section>
            ) : mode === "sources" ? (
              <section>
                <h1>文中引用 · {doc?.entries.size}</h1>
                {doc?.sources.map((s) => (
                  <SourceCard key={s.id} source={s} zh />
                ))}
              </section>
            ) : showIntro ? (
              <section className="rp-intro">
                <div className="rp-eyebrow">
                  <Layers3 size={18} /> STACKPLANNER <span> / </span> DEEP
                  RESEARCH
                </div>
                <h1>你想研究什么？</h1>
                <p>从一个问题出发，跟随智能体检索、写作，再继续修改报告。</p>
                <div className="rp-input">
                  <div className="rp-line">
                    <span>DeepResearch Bench · #17</span>
                    <button onClick={() => expandPrompt(!expand)}>
                      {expand ? "收起" : "展开原题"}
                      <ChevronDown size={15} />
                    </button>
                  </div>
                  <div className="rp-question">
                    {expand ? ask : ask.split("\n")[0]?.replace(/^"/, "")}
                  </div>
                  <div className="rp-actions">
                    <span>
                      <FileText size={17} /> 研究报告 · 中文
                    </span>
                    <button className="rp-go" onClick={() => seek(1, true)}>
                      发送并回放 <ArrowUp size={17} />
                    </button>
                  </div>
                </div>
                <div className="rp-hint">
                  真实运行回放 · 预置原题 · 点击上方任意步骤可直接查看
                </div>
              </section>
            ) : reading ? (
              <section className="rp-doc">
                <div className="rp-actions">
                  <b>
                    <Check size={18} /> 已交付 · V{version + 1}
                  </b>
                  <button onClick={() => open("sources")}>
                    来源 {doc?.entries.size}
                    <ArrowUpRight size={16} />
                  </button>
                </div>
                {render(doc?.text ?? "")}
              </section>
            ) : f.scene === "question" || stage === 0 ? (
              <section className="rp-talk">
                <div className="rp-user">{ask}</div>
                <h3>
                  <Layers3 size={19} />
                  Central
                </h3>
                <p>{detail}</p>
              </section>
            ) : stage === 1 || f.scene === "search" ? (
              <>
                <SearchFeed
                  queries={queries}
                  planning={roles.outline === "active"}
                  zh
                />
                {f.saved > 0 && (
                  <div className="rp-saved">
                    <Layers3 size={18} />
                    已收录 {f.saved} 个候选来源<span>引用以最终报告为准</span>
                  </div>
                )}
              </>
            ) : stage === 2 || writing ? (
              <section className="rp-outline">
                <div className="rp-line">
                  <span>
                    {writing ? "Writer · 章节进度" : "Outline · 写作计划"}
                  </span>
                  <strong>
                    {writing ? completed + " / " : ""}
                    {data.chapters.length} 节
                  </strong>
                </div>
                <h1>{data.title}</h1>
                <div className="sp-progress">
                  <div>
                    {data.chapters.map((c) => (
                      <span
                        key={c.title}
                        data-status={
                          at >= c.at
                            ? "completed"
                            : writing && at >= c.begin
                              ? "in_flight"
                              : "pending"
                        }
                      />
                    ))}
                  </div>
                </div>
                {data.chapters.map((c, i) => (
                  <details
                    key={i}
                    onToggle={(e) => {
                      if (e.currentTarget.open) play(false);
                    }}
                  >
                    <summary
                      data-state={
                        at >= c.at
                          ? "completed"
                          : writing && at >= c.begin
                            ? "in_flight"
                            : "pending"
                      }
                    >
                      <span>{String(i + 1).padStart(2, "0")}</span>
                      {c.title}
                      <small>
                        {at >= c.at
                          ? "查看草稿"
                          : writing
                            ? at >= c.begin
                              ? "写作中"
                              : "排队中"
                            : "已规划"}
                      </small>
                    </summary>
                    {at >= c.at ? (
                      <div>{render(c.draft, -1)}</div>
                    ) : (
                      <p>该节草稿尚未提交。</p>
                    )}
                  </details>
                ))}
              </section>
            ) : stage === 5 ? (
              <section className="rp-edit">
                <details
                  className="rp-request"
                  onToggle={(e) => {
                    if (e.currentTarget.open) play(false);
                  }}
                >
                  <summary>
                    修改要求 · 仅追加迁移演练建议 <ChevronDown size={16} />
                  </summary>
                  <div className="rp-user">{ask}</div>
                </details>
                <h2>{data.edited}</h2>
                <div className="rp-compare">
                  <div className="rp-before">
                    <b>V1 · 原文末段</b>
                    <p>
                      <Inline text={data.before} version={0} select={cite} />
                    </p>
                  </div>
                  {version === 1 ? (
                    <div className="rp-add">
                      <b>V2 · 新增</b>
                      {render(
                        expand ? data.added : data.added.slice(0, 111) + "…",
                      )}
                      <button
                        className="rp-return"
                        onClick={() => {
                          play(false);
                          expandPrompt(!expand);
                        }}
                      >
                        {expand ? "收起" : "展开完整新增段落"}
                        <ChevronDown size={16} />
                      </button>
                    </div>
                  ) : (
                    <div className="sp-plan-note">
                      <FileText size={16} />
                      {status}
                    </div>
                  )}
                </div>
              </section>
            ) : (
              <section className="rp-talk">
                <div className="rp-user">{ask}</div>
                <h3>
                  <MessagesSquare size={20} />
                  StackPlanner
                </h3>
                {done ? (
                  <>
                    {render(data.answer)}
                    <p className="rp-mapnote">
                      材料编号对应报告引用　S26 →{" "}
                      <button className="sp-ref" onClick={() => cite("6")}>
                        [6]
                      </button>
                      {"　"}S62 →{" "}
                      <button className="sp-ref" onClick={() => cite("16")}>
                        [16]
                      </button>
                    </p>
                    <div className="rp-saved">
                      <Check size={18} />
                      只读回答 · 报告保持 V2
                    </div>
                  </>
                ) : (
                  <p>{detail}</p>
                )}
              </section>
            )}
          </main>
          {ref && (
            <div className="rp-ref">
              <SourceCard source={ref} zh />
              <button aria-label="关闭引用" onClick={() => select("")}>
                <X size={18} />
              </button>
            </div>
          )}
          {isReady && !mode && (
            <div className="rp-follow">
              <button onClick={() => open("doc")}>
                <FileText size={17} />
                查看 V{version + 1}
              </button>
              <button onClick={() => open("sources")}>引用</button>
              {stage < 6 && (
                <button
                  onClick={() =>
                    seek(
                      times.findIndex((x) => x.stage === stage + 1),
                      true,
                    )
                  }
                >
                  {stage === 4 ? "继续修改这份报告" : "追问已有依据"}
                  <ArrowRight size={16} />
                </button>
              )}
              {done && (
                <button onClick={() => navigate(5)}>
                  回看修改
                  <ArrowRight size={16} />
                </button>
              )}
            </div>
          )}
          <footer className="rp-player">
            <div className="rp-bar">
              <i style={{ width: (pos / (times.length - 1)) * 100 + "%" }} />
            </div>
            <button
              className="rp-play"
              onClick={() => {
                if (done || !pos) seek(1, true);
                else {
                  view("");
                  select("");
                  play(!playing);
                }
              }}
            >
              {done ? (
                <RotateCcw />
              ) : playing ? (
                <CirclePause />
              ) : (
                <CirclePlay />
              )}
              {done ? "重播" : playing ? "暂停" : !pos ? "播放全程" : "继续"}
            </button>
            <span>轨迹回放 · 等待已压缩</span>
            <button
              onClick={() => speed(rate === 1 ? 2 : rate === 2 ? 0.5 : 1)}
            >
              {rate}×
            </button>
            <button disabled={!pos} onClick={() => seek(pos - 1)}>
              上一步
            </button>
            <button disabled={done} onClick={() => seek(pos + 1)}>
              下一步
            </button>
          </footer>
        </div>
      </div>
    </div>
  );
}
