import { Search, Network } from "lucide-react";

export function SearchFeed({
  queries,
  planning,
  zh,
}: {
  queries: string[];
  planning: boolean;
  zh: boolean;
}) {
  return (
    <section className="sp-feed">
      <div className="sp-kicker">
        <span>{planning ? "Outline" : "Researcher"}</span>
        <small>
          {zh
            ? `${queries.length} 次检索请求`
            : `${queries.length} search requests`}
        </small>
      </div>
      <h1>
        {planning
          ? zh
            ? "组织报告大纲"
            : "Planning the report"
          : zh
            ? "检索研究资料"
            : "Researching the question"}
      </h1>
      {planning && (
        <div className="sp-plan-note">
          <Network size={19} />
          {zh
            ? "根据已收集的资料梳理章节，检查证据缺口。"
            : "Organizing the material into sections and checking for gaps."}
        </div>
      )}
      <div className="sp-query-list">
        {queries
          .slice(-5)
          .reverse()
          .map((q, i) => (
            <div key={queries.length - i}>
              <Search size={17} />
              <span>{q}</span>
              <small>{String(queries.length - i).padStart(2, "0")}</small>
            </div>
          ))}
      </div>
    </section>
  );
}
