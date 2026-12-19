import { expect, test } from "@playwright/test";

import { MOCK_THREAD_ID, mockLangGraphAPI } from "./utils/mock-api";

test("open an actual report artifact and follow its numbered citation", async ({
  page,
}) => {
  const final = "/mnt/user-data/outputs/report/r1/final/report-1.md";
  mockLangGraphAPI(page, {
    threads: [
      {
        thread_id: MOCK_THREAD_ID,
        title: "Migration study",
        messages: [
          { id: "u", type: "human", content: "Compare migration costs" },
          { id: "a", type: "ai", content: "Delivered the comparison." },
        ],
      },
    ],
  });
  await page.route("**/api/threads/*/report-view", (route) =>
    route.fulfill({
      json: {
        report_view: {
          status: "delivered",
          delivered: true,
          can_continue: false,
          report_id: "r1",
          final_path: final,
        },
      },
    }),
  );
  await page.route("**/api/threads/*/report-dialogue", (route) =>
    route.fulfill({ json: { available: false, versions: [] } }),
  );
  await page.route("**/artifacts" + final, (route) =>
    route.fulfill({
      contentType: "text/markdown",
      body: "# Exit strategy\n\nTry an export [12].\n\n## 来源\n\n[12] Portability study — https://example.org/source",
    }),
  );
  await page.goto("/workspace/chats/" + MOCK_THREAD_ID);
  await expect(
    page.getByRole("heading", { name: "Exit strategy" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "[12]", exact: true }).first().click();
  await expect(
    page.getByRole("region", { name: "Citation" }).getByRole("link"),
  ).toHaveAttribute("href", "https://example.org/source");
  await page.getByRole("button", { name: "Sources", exact: true }).click();
  await expect(
    page.getByRole("link", { name: "Portability study" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Conversation", exact: true }).click();
  await expect(page.getByText("Delivered the comparison.")).toBeVisible();
  await expect(page.getByText("Interactive sample")).toHaveCount(0);
});
