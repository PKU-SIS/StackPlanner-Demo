import { expect, test } from "@rstest/core";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { ResearchPreview } from "@/components/research/preview";
import { ReportReader } from "@/components/research/reader";
import { readReport } from "@/core/threads/research";

test("the interactive illustration is labeled in both languages", () => {
  for (const initialChinese of [true, false]) {
    const html = renderToStaticMarkup(
      createElement(ResearchPreview, { initialChinese }),
    );
    expect(html).toContain(initialChinese ? "交互示例" : "Interactive sample");
    expect(html).toContain("StackPlanner");
    expect(html).not.toMatch(/DeerFlow|StackPlanner 2\.0|>Live</i);
  }
});

test("only recognized citations become controls in a delivered report", () => {
  const content =
    "# Report\n\nClaim [12] [99]. `[12]`\n\n## 来源\n\n[12] Paper — https://example.org/paper";
  const html = renderToStaticMarkup(
    createElement(ReportReader, {
      threadId: "t",
      zh: false,
      nodes: [],
      content,
      loading: false,
      error: false,
      showSources: false,
      ...readReport(content),
      onSelect: () => undefined,
    }),
  );
  expect(html).toContain('class="sp-ref"');
  expect(html).toContain('title="Paper"');
  expect(html).toContain("[99]");
  expect(html).not.toContain("Interactive sample");
});
