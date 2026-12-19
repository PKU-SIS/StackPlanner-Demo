import { expect, test } from "@rstest/core";
import type { NextRequest } from "next/server";

import { DELETE as deleteEntry } from "@/app/api/memory/[...path]/route";
import { GET as readMemory } from "@/app/api/memory/route";

test("replay mode disables both memory proxies before accessing the request", async () => {
  const original = process.env.STACKPLANNER_REPLAY_ONLY;
  process.env.STACKPLANNER_REPLAY_ONLY = "1";
  try {
    const request = {} as NextRequest;
    expect((await readMemory(request)).status).toBe(404);
    const params = Promise.resolve({ path: ["entry"] });
    expect((await deleteEntry(request, { params })).status).toBe(404);
  } finally {
    if (original === undefined) delete process.env.STACKPLANNER_REPLAY_ONLY;
    else process.env.STACKPLANNER_REPLAY_ONLY = original;
  }
});
