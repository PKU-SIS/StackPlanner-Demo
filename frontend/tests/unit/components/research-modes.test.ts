import { afterEach, expect, rs, test } from "@rstest/core";
import { renderToStaticMarkup } from "react-dom/server";

import LandingPage from "@/app/page";
import ReplayPage from "@/app/replay/page";

rs.mock("@/core/i18n/server", () => ({
  detectLocaleServer: async () => "en-US",
}));

const original = process.env.STACKPLANNER_REPLAY_ONLY;
afterEach(() => {
  if (original === undefined) delete process.env.STACKPLANNER_REPLAY_ONLY;
  else process.env.STACKPLANNER_REPLAY_ONLY = original;
});

test("recorded case can be explored without a gateway", async () => {
  process.env.STACKPLANNER_REPLAY_ONLY = "1";
  const home = renderToStaticMarkup(await LandingPage());
  const replay = renderToStaticMarkup(ReplayPage());
  expect(home).toContain('href="/replay"');
  expect(replay).toContain('href="/"');
  expect(replay).toContain("发送并回放");
  expect(home + replay).not.toContain('href="/workspace"');
});

test("live mode offers both the recorded case and the workspace", async () => {
  delete process.env.STACKPLANNER_REPLAY_ONLY;
  const home = renderToStaticMarkup(await LandingPage());
  expect(home).toContain('href="/replay"');
  expect(home).toContain('href="/workspace"');
  expect(renderToStaticMarkup(ReplayPage())).toContain('href="/workspace"');
});
