"use client";

import type { Root, RootContent } from "hast";
import { BookOpen, Download, X } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { SKIP, visit } from "unist-util-visit";

import { createMarkdownLinkComponent } from "@/components/workspace/messages/markdown-link";
import { downloadArtifact } from "@/core/artifacts/download";
import { urlOfArtifact } from "@/core/artifacts/utils";
import {
  SafeStreamdown,
  streamdownPluginsWithoutRawHtml,
} from "@/core/streamdown";
import { reportDisplayText, type Reference } from "@/core/threads/research";
import type { ReportWriterNode } from "@/core/threads/types";

import { SourceCard } from "./activity";

// Only turn plain text into reference buttons. Keep code and existing links intact.
function citationLinks(entries: Map<string, Reference>) {
  return () => (tree: Root) => {
    visit(tree, (node, index, parent) => {
      if (
        node.type === "element" &&
        ["pre", "code", "a", "math", "svg"].includes(node.tagName)
      )
        return SKIP;
      if (node.type !== "text" || !parent || index == null) return;
      const parts: RootContent[] = [];
      let offset = 0;
      for (const match of node.value.matchAll(/\[(S?\d+)\]/g)) {
        const id = match[1];
        if (!id || !entries.has(id)) continue;
        parts.push(
          { type: "text", value: node.value.slice(offset, match.index) },
          {
            type: "element",
            tagName: "a",
            properties: { href: "#sp-reference-" + id },
            children: [{ type: "text", value: match[0] }],
          },
        );
        offset = match.index + match[0].length;
      }
      if (!parts.length) return;
      parts.push({ type: "text", value: node.value.slice(offset) });
      parent.children.splice(index, 1, ...(parts as typeof parent.children));
      return index + parts.length;
    });
  };
}

function ReportText({
  threadId,
  markdown,
  entries,
  zh,
}: {
  threadId: string;
  markdown: string;
  entries: Map<string, Reference>;
  zh: boolean;
}) {
  const [selected, setSelected] = useState<Reference>();
  const config = useMemo(() => {
    const Link = createMarkdownLinkComponent(threadId);
    return {
      ...streamdownPluginsWithoutRawHtml,
      rehypePlugins: [
        ...(streamdownPluginsWithoutRawHtml.rehypePlugins ?? []),
        citationLinks(entries),
      ],
      components: {
        a: ({ href, ...props }: React.ComponentProps<"a">) => {
          const source = href?.startsWith("#sp-reference-")
            ? entries.get(href.slice("#sp-reference-".length))
            : null;
          return source ? (
            <button
              type="button"
              className="sp-ref"
              title={source.title}
              onClick={() => setSelected(source)}
            >
              {props.children}
            </button>
          ) : (
            <Link href={href} {...props} />
          );
        },
      },
    };
  }, [entries, threadId]);
  return (
    <>
      <SafeStreamdown {...config} className="sp-prose">
        {markdown}
      </SafeStreamdown>
      {selected && (
        <div
          className="sp-pinned"
          role="region"
          aria-label={zh ? "引用来源" : "Citation"}
        >
          <SourceCard source={selected} zh={zh} />
          <button
            type="button"
            onClick={() => setSelected(undefined)}
            aria-label={zh ? "关闭" : "Close"}
          >
            <X size={17} />
          </button>
        </div>
      )}
    </>
  );
}

export function ReportReader({
  threadId,
  zh,
  nodes,
  content,
  loading,
  error,
  path,
  draft,
  showSources,
  sources,
  entries,
  onSelect,
}: {
  threadId: string;
  zh: boolean;
  nodes: ReportWriterNode[];
  content?: string;
  loading: boolean;
  error: boolean;
  path?: string;
  draft?: ReportWriterNode;
  showSources: boolean;
  sources: Reference[];
  entries: Map<string, Reference>;
  onSelect: (id: string) => void;
}) {
  const done = nodes.filter((n) => n.status === "completed").length;
  const fallback = loading
    ? zh
      ? "正在读取文件…"
      : "Opening document…"
    : error
      ? zh
        ? "无法读取文件，请从对话中检查交付记录。"
        : "File unavailable. Check the delivery in the conversation."
      : zh
        ? "章节草稿完成后会在这里显示。"
        : "Completed drafts will appear here.";
  const download = async () => {
    if (!path) return;
    try {
      await downloadArtifact({
        url: urlOfArtifact({ filepath: path, threadId, download: true }),
        filename: path.split("/").at(-1) ?? "report.md",
      });
    } catch {
      toast.error(zh ? "下载失败" : "Download failed");
    }
  };
  return (
    <article className="sp-reader">
      <div className="sp-kicker">
        <span>
          {showSources
            ? zh
              ? "引用来源"
              : "Sources"
            : draft
              ? zh
                ? "章节草稿"
                : "Chapter draft"
              : zh
                ? "研究报告"
                : "Research report"}
        </span>
        {path && !error && (
          <button type="button" onClick={() => void download()}>
            <Download size={15} />
            {zh ? "下载文稿" : "Download"}
          </button>
        )}
      </div>
      {nodes.length > 0 && !showSources && (
        <>
          <div className="sp-progress">
            <div>
              {nodes.map((n) => (
                <span key={n.node_id} data-status={n.status} title={n.title} />
              ))}
            </div>
            <small>
              {zh
                ? `本轮写作已完成 ${done} / ${nodes.length} 项`
                : `${done} of ${nodes.length} writing tasks complete`}
            </small>
          </div>
          {(!path || draft) && (
            <div className="sp-chapters">
              {nodes.map((n) => (
                <button
                  type="button"
                  key={n.node_id}
                  disabled={!n.draft_path || n.status !== "completed"}
                  aria-pressed={draft?.node_id === n.node_id}
                  onClick={() => onSelect(n.node_id)}
                >
                  <BookOpen size={14} />
                  {n.title}
                </button>
              ))}
            </div>
          )}
        </>
      )}
      {!content ? (
        <p className="sp-muted">{fallback}</p>
      ) : showSources ? (
        sources.length ? (
          sources.map((source, i) => (
            <SourceCard key={i} source={source} zh={zh} />
          ))
        ) : (
          <p className="sp-muted">
            {zh
              ? "当前文稿中尚未找到可识别的来源。"
              : "No bibliography found in this document yet."}
          </p>
        )
      ) : (
        <ReportText
          key={path}
          threadId={threadId}
          zh={zh}
          markdown={reportDisplayText(content, zh)}
          entries={entries}
        />
      )}
    </article>
  );
}
