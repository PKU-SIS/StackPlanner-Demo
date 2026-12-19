import { expect, test } from "@playwright/test";

import { mockLangGraphAPI } from "./utils/mock-api";

test.describe("Landing page", () => {
  test("renders the header and hero section", async ({ page }) => {
    await page.goto("/");

    await expect(
      page.locator("header").first().getByText("StackPlanner", { exact: true }),
    ).toBeVisible();
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("h1")).toContainText("Low-Code");

    await expect(page.getByText("Interactive sample")).toBeVisible();
    await page.getByRole("button", { name: "Sources" }).click();
    await expect(page.getByText(/Sample summary/)).toBeVisible();
    await page.getByRole("button", { name: "Preview revision" }).click();
    await expect(page.getByText(/Before leaving a platform/)).toBeInViewport({
      ratio: 1,
    });
    await page.getByRole("button", { name: "Show draft" }).click();
    await expect(page.getByText(/Before leaving a platform/)).not.toBeVisible();
    await expect(page.locator("body")).not.toContainText(/DeerFlow/i);
    await expect(
      page.getByRole("link", { name: /live research/i }),
    ).toBeVisible();
  });

  for (const width of [320, 375, 390]) {
    test(`does not overflow at ${width}px width`, async ({ page }) => {
      await page.setViewportSize({ width, height: 812 });
      await page.goto("/");

      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBeLessThanOrEqual(width);
      await expect(page.locator("main").first()).toBeInViewport();
    });
  }

  test("Live research link navigates to workspace", async ({ page }) => {
    mockLangGraphAPI(page);

    await page.goto("/");

    const getStarted = page.getByRole("link", { name: /live research/i });
    await getStarted.click();

    // Should redirect to /workspace/chats/new
    await page.waitForURL("**/workspace/chats/new");
    await expect(page).toHaveURL(/\/workspace\/chats\/new/);
  });
});

test("replay keeps the real report, its revision and citation mapping separate", async ({
  page,
}) => {
  await page.goto("/replay");
  await page.getByRole("button", { name: "发送并回放" }).click();
  await expect(page.getByText("Central 接收问题")).toBeVisible();
  await page.getByRole("button", { name: "暂停", exact: true }).click();
  await page.locator("nav button").nth(3).click();
  await expect(page.getByText("排队中")).toHaveCount(1);
  await page.getByRole("button", { name: "下一步" }).click();
  await page.getByText("查看草稿").first().click();
  await expect(page.locator("details[open] p").first()).toBeVisible();
  await page.locator("nav button").nth(4).click();
  await expect(page.locator(".rp-doc")).not.toContainText("迁移演练建议");
  await page.locator("nav button").nth(5).click();
  await expect(page.getByText("展开完整新增段落")).toBeInViewport();
  await page.locator("nav button").nth(6).click();
  await page
    .getByRole("button", { name: "[S26]", exact: true })
    .first()
    .click();
  await expect(page.locator(".rp-ref a")).toHaveAttribute("href", /wiley/);
  await page.getByRole("button", { name: "关闭引用" }).click();
  await page.getByRole("button", { name: "查看 V2" }).click();
  await expect(page.locator(".rp-doc")).toContainText("迁移演练建议");
});
