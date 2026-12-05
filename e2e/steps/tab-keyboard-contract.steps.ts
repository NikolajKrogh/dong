import { expect, type Locator, type Page } from "@playwright/test";
import { createBdd } from "playwright-bdd";

const { Given, Then } = createBdd();

Given("the empty History page is open for keyboard navigation", async ({ page }) => {
  await page.goto("/history");
  await expect(page.getByText("No game history yet.", { exact: false })).toBeVisible();
});

async function expectSelectedPanel(page: Page, list: Locator, selected: Locator, name: string) {
  await expect(selected).toBeFocused();
  await expect(selected).toHaveAttribute("aria-selected", "true");
  await expect(selected).toHaveAttribute("tabindex", "0");
  await expect(list.getByRole("tab", { selected: true })).toHaveCount(1);
  const panel = page.getByRole("tabpanel", { name, exact: true });
  await expect(panel).toBeVisible();
  await expect(page.getByRole("tabpanel")).toHaveCount(1);
}

async function expectLinkedTabs(page: Page, list: Locator, count: number) {
  const tabs = list.getByRole("tab");
  await expect(tabs).toHaveCount(count);
  for (const tab of await tabs.all()) {
    const tabId = await tab.getAttribute("id");
    const panelId = await tab.getAttribute("aria-controls");
    expect(tabId).toBeTruthy();
    expect(panelId).toBeTruthy();
    const panel = page.locator(`[id="${panelId}"]`);
    await expect(panel).toHaveAttribute("aria-labelledby", tabId!);
    await expect(tab).toHaveAttribute("tabindex", (await tab.getAttribute("aria-selected")) === "true" ? "0" : "-1");
  }
}

Then("History tabs support keyboard selection and keep their URL and Back behavior", async ({ page }) => {
  const list = page.getByRole("tablist", { name: "History views" });
  const games = list.getByRole("tab", { name: "Games" });
  const players = list.getByRole("tab", { name: "Players" });
  const stats = list.getByRole("tab", { name: "Stats" });
  await expectLinkedTabs(page, list, 3);

  await games.focus();
  await page.keyboard.press("ArrowRight");
  await expectSelectedPanel(page, list, players, "Players");
  await expect(page).toHaveURL(/[?&]tab=players/);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("tabpanel", { name: "Players" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(players).toBeFocused();
  await page.keyboard.press("End");
  await expectSelectedPanel(page, list, stats, "Stats");
  await expect(page).toHaveURL(/[?&]tab=stats/);
  await page.keyboard.press("Home");
  await expectSelectedPanel(page, list, games, "Games");
  await page.keyboard.press("ArrowLeft");
  await expectSelectedPanel(page, list, stats, "Stats");

  await page.goBack();
  await expect(games).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel", { name: "Games" })).toBeVisible();
});

Then("Game Progress tabs support keyboard selection and keep their counts and URL state", async ({ page }) => {
  const list = page.getByRole("tablist", { name: "Game progress views" });
  const matches = list.getByRole("tab", { name: "Matches 2" });
  const players = list.getByRole("tab", { name: "Players 2" });
  await expectLinkedTabs(page, list, 2);

  await matches.focus();
  await page.keyboard.press("ArrowRight");
  await expectSelectedPanel(page, list, players, "Players 2");
  await expect(page).toHaveURL(/[?&]gameTab=players/);
  await page.keyboard.press("Tab");
  await expect(page.getByRole("tabpanel", { name: "Players 2" })).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(players).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expectSelectedPanel(page, list, matches, "Matches 2");
  await page.keyboard.press("End");
  await expectSelectedPanel(page, list, players, "Players 2");
  await page.reload();
  await expect(players).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("tabpanel", { name: "Players 2" })).toBeVisible();
  await players.focus();
  await page.keyboard.press("Home");
  await expectSelectedPanel(page, list, matches, "Matches 2");
  await expect(page).not.toHaveURL(/[?&]gameTab=players/);
});
