import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { ResearchPreview } from "@/components/research/preview";
import { detectLocaleServer } from "@/core/i18n/server";

export default async function LandingPage() {
  const locale = await detectLocaleServer();
  const replayOnly = process.env.STACKPLANNER_REPLAY_ONLY === "1";
  const replay = (label: string) => (
    <Link className={replayOnly ? undefined : "sp-replay-link"} href="/replay">
      {label}
    </Link>
  );
  const live = (label: string) => (
    <Link href="/workspace" prefetch={false}>
      {label}
      <ArrowRight size={18} />
    </Link>
  );

  return (
    <ResearchPreview
      initialChinese={locale === "zh-CN"}
      replay={{
        en: replay("Replay · 中文"),
        zh: replay("完整流程回放"),
      }}
      start={
        replayOnly
          ? undefined
          : { en: live("Live research"), zh: live("开始实时研究") }
      }
    />
  );
}
