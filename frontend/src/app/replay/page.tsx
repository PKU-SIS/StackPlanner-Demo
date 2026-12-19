import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { ResearchReplay } from "@/components/research/replay";
import "@/styles/replay.css";

export const dynamic = "force-dynamic";

export default function ReplayPage() {
  const replayOnly = process.env.STACKPLANNER_REPLAY_ONLY === "1";
  return (
    <ResearchReplay
      workspace={
        <Link
          className="rp-workspace"
          href={replayOnly ? "/" : "/workspace"}
          prefetch={false}
        >
          {replayOnly ? "返回示例" : "开始实时研究"} <ArrowUpRight size={15} />
        </Link>
      }
    />
  );
}
