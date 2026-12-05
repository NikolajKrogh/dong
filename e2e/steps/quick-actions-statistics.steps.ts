import { expect, type Page } from "@playwright/test";
import { createBdd } from "playwright-bdd";

const { Then } = createBdd();

async function openStatistics(page: Page) {
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("tab", { name: "Statistics" }).click();
  return dialog.getByRole("tabpanel", { name: "Statistics" });
}

Then("Quick Actions exposes full team statistics as readable text", async ({ page }) => {
  const panel = await openStatistics(page);
  await expect(panel.getByRole("heading", { name: "Possession" })).toBeVisible();
  await expect(panel).toMatchAriaSnapshot(`
    - tabpanel "Statistics":
      - /children: equal
      - heading "Possession"
      - text: Liverpool 60% Everton 40%
      - heading "Shots on Goal"
      - text: Liverpool 4 Everton 3
      - heading "Shot Attempts"
      - text: Liverpool 8 Everton 6
      - heading "Fouls"
      - text: Liverpool 2 Everton 3
      - heading "Yellow Cards"
      - text: Liverpool 1 Everton 0
      - heading "Red Cards"
      - text: Liverpool 0 Everton 0
      - heading "Corner Kicks"
      - text: Liverpool 3 Everton 1
  `);
  const graphics = panel.locator('[aria-hidden="true"] svg');
  await expect(graphics).toHaveCount(7);
  await expect(graphics.first()).toBeVisible();
});

Then("Quick Actions exposes partial statistics at increased text size", async ({ page, $testInfo }) => {
  const panel = await openStatistics(page);
  await expect(panel.getByRole("heading", { name: "Possession" })).toBeVisible();
  await panel.evaluate((element) => {
    const text = [...element.querySelectorAll<HTMLElement>("div, span, h1, h2, h3")].filter(
      (node) => [...node.childNodes].some((child) => child.nodeType === Node.TEXT_NODE && child.textContent?.trim()),
    );
    const sizes = text.map((node) => Number.parseFloat(getComputedStyle(node).fontSize));
    text.forEach((node, index) => { node.style.fontSize = `${sizes[index] * 1.5}px`; });
  });
  await expect(panel).toMatchAriaSnapshot(`
    - tabpanel "Statistics":
      - heading "Possession"
      - text: Wolverhampton Wanderers 60% Brighton and Hove Albion Unavailable
      - heading "Shots on Goal"
      - text: Wolverhampton Wanderers 0 Brighton and Hove Albion Unavailable
  `);
  expect(await panel.evaluate((element) => {
    const bounds = element.getBoundingClientRect();
    const range = document.createRange();
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      range.selectNodeContents(node);
      if ([...range.getClientRects()].some((rect) => rect.left < bounds.left - 1 || rect.right > bounds.right + 1)) return false;
    }
    return bounds.left >= 0 && bounds.right <= innerWidth;
  })).toBe(true);
  await page.screenshot({ path: $testInfo.outputPath("compact-statistics.png") });
});

Then("Quick Actions says match statistics are unavailable", async ({ page }) => {
  await expect(page.getByRole("dialog").getByText("Match statistics are unavailable.")).toBeVisible();
});
