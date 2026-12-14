import { expect, test, type Locator, type Page } from "@playwright/test";

const iframeWidget = (page: Page) => page.frameLocator('iframe[title="Poll"]');
const inlineWidget = (page: Page) => page.locator('[data-mode="inline"]');

type Widget = (page: Page) => { locator(selector: string): Locator };

const option = ({ root, id }: { root: ReturnType<Widget>; id: string }) =>
  root.locator(`[data-option-id="${id}"]`);

const countOf = async (item: Locator) =>
  Number(await item.locator(".pw-count").textContent());

const widgets: { name: string; root: Widget; maxOptions: number }[] = [
  { name: "iframe", root: iframeWidget, maxOptions: 4 },
  { name: "inline", root: inlineWidget, maxOptions: 3 },
];

for (const { name, root, maxOptions } of widgets) {
  test.describe(`${name} mode`, () => {
    test.beforeEach(async ({ page }) => {
      await page.goto("/");
      await expect(option({ root: root(page), id: "react" })).toBeVisible();
    });

    test("renders the poll and respects data-max-options", async ({ page }) => {
      await expect(root(page).locator('input[type="checkbox"]')).toHaveCount(
        maxOptions,
      );
      await expect(root(page).locator(".pw-title")).not.toBeEmpty();
    });

    test("voting checks the option and increments its count", async ({ page }) => {
      const react = option({ root: root(page), id: "react" });
      const before = await countOf(react);

      await react.locator("input").check();

      await expect(react.locator("input")).toBeChecked();
      await expect(react.locator(".pw-count")).toHaveText(String(before + 1));
    });

    test("the vote survives a reload", async ({ page }) => {
      const react = option({ root: root(page), id: "react" });
      const saved = page.waitForResponse(
        (res) => res.request().method() === "POST" && res.url().endsWith("/vote"),
      );
      await react.locator("input").check();
      await saved;

      await page.reload();

      await expect(
        option({ root: root(page), id: "react" }).locator("input"),
      ).toBeChecked();
    });

    test("unchecking removes the vote", async ({ page }) => {
      const react = option({ root: root(page), id: "react" });
      const before = await countOf(react);

      await react.locator("input").check();
      await expect(react.locator(".pw-count")).toHaveText(String(before + 1));
      await react.locator("input").uncheck();

      await expect(react.locator("input")).not.toBeChecked();
      await expect(react.locator(".pw-count")).toHaveText(String(before));
    });

    test("a fresh browser context is a new anonymous user", async ({ browser }) => {
      const context = await browser.newContext();
      const page = await context.newPage();
      await page.goto("/");

      await expect(
        option({ root: root(page), id: "react" }).locator("input"),
      ).not.toBeChecked();
      await context.close();
    });
  });
}

test.describe("hostile host page", () => {
  test("iframe widget still works with hostile CSS and a buggy JSON.stringify", async ({
    page,
  }) => {
    await page.goto("/?css=1&js=1");
    const react = option({ root: iframeWidget(page), id: "react" });
    await expect(react).toBeVisible();
    const before = await countOf(react);

    await react.locator("input").check();

    await expect(react.locator(".pw-count")).toHaveText(String(before + 1));
  });
});
