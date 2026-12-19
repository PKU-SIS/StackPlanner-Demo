"use client";

import { useSearchParams } from "next/navigation";

import { useI18n } from "@/core/i18n/hooks";
import { cn } from "@/lib/utils";

export function Welcome({
  className,
}: {
  className?: string;
  mode?: "ultra" | "pro" | "thinking" | "flash";
}) {
  const { t, locale } = useI18n();
  const skill = useSearchParams().get("mode") === "skill";
  return (
    <div className={cn("sp-welcome", className)}>
      <span>
        {skill
          ? "StackPlanner"
          : locale === "zh-CN"
            ? "研究报告"
            : "Research report"}
      </span>
      <h1>{skill ? t.welcome.createYourOwnSkill : t.welcome.greeting}</h1>
      <p>
        {skill
          ? t.welcome.createYourOwnSkillDescription
          : t.welcome.description}
      </p>
    </div>
  );
}
