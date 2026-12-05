import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";

const { Then } = createBdd();

Then("the guest tabs follow the shared keyboard contract", async ({ page }) => {
  const list = page.getByRole("tablist", { name: "Guest room sections" });
  const matches = list.getByRole("tab", { name: "Matches" });
  const roomLabel = "Room · 3 players";
  const room = list.getByRole("tab", { name: roomLabel, exact: true });
  const matchesPanel = page.getByRole("tabpanel", { name: "Matches" });
  const roomPanel = page.getByRole("tabpanel", { name: roomLabel, exact: true });
  await expect(matchesPanel).toBeVisible();
  await expect(list.getByRole("tab")).toHaveCount(2);
  for (const tab of [matches, room]) {
    const id = await tab.getAttribute("id");
    const controls = await tab.getAttribute("aria-controls");
    expect(id).toBeTruthy();
    expect(controls).toBeTruthy();
    await expect(page.locator(`[id="${controls}"]`)).toHaveAttribute("aria-labelledby", id!);
  }

  const historyLength = await page.evaluate(() => history.length);
  await matches.focus();
  await page.keyboard.press("Shift+ArrowLeft");
  await expect(matches).toBeFocused();
  await expect(matches).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowLeft");
  await expect(room).toBeFocused();
  await expect(room).toHaveAttribute("aria-selected", "true");
  await expect(room).toHaveAttribute("tabindex", "0");
  await expect(matches).toHaveAttribute("tabindex", "-1");
  await expect(roomPanel.getByText("Common match", { exact: true })).toBeVisible();
  await expect(page.getByRole("tabpanel")).toHaveCount(1);
  await expect(matchesPanel).toBeHidden();
  await expect(page.getByTestId("guest-player-pick-panel")).toBeAttached();
  await expect(page).toHaveURL(/[?&]tab=room/);

  await page.keyboard.press("ArrowRight");
  await expect(matches).toBeFocused();
  await expect(matchesPanel).toBeVisible();
  await expect(page).toHaveURL(/[?&]tab=matches/);
  await page.keyboard.press("End");
  await expect(room).toBeFocused();
  await expect(roomPanel).toBeVisible();
  await expect(page).toHaveURL(/[?&]tab=room/);
  await page.keyboard.press("Home");
  await expect(matches).toBeFocused();
  await expect(matchesPanel).toBeVisible();
  await expect(page).toHaveURL(/[?&]tab=matches/);
  await page.keyboard.press("End");
  await expect(roomPanel).toBeVisible();
  await expect(page).toHaveURL(/[?&]tab=room/);
  expect(await page.evaluate(() => history.length)).toBe(historyLength);

  await page.goBack();
  await expect(page).not.toHaveURL(/\/guestRoom/);
  await page.goForward();
  await expect(page).toHaveURL(/\/guestRoom\?tab=room/);
  await expect(room).toHaveAttribute("aria-selected", "true");
  await expect(roomPanel).toBeVisible();
});
