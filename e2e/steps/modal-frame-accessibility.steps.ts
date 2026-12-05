import { expect, type Locator, type Page } from "@playwright/test";
import { createBdd } from "playwright-bdd";

import {
  PERSISTED_STORE_KEY,
  mockHostRoomServices,
  seedHostRoomAuthSession,
} from "./browser-flow.helpers";

const { Given, When, Then } = createBdd();

Given("a long local game history in {string} mode", async ({ page }, theme: string) => {
  const players = Array.from({ length: 28 }, (_, index) => ({
    id: `player-${index}`,
    name: `Player ${index + 1}`,
    drinksTaken: 0,
  }));
  await page.addInitScript(({ key, theme, players }) => {
    localStorage.setItem(key, JSON.stringify({
      version: 0,
      state: {
        theme,
        players,
        history: [{
          id: "long-game",
          date: "2026-01-01T19:00:00.000Z",
          players,
          matches: [],
          commonMatchId: null,
          playerAssignments: {},
          matchesPerPlayer: 1,
        }],
      },
    }));
  }, { key: PERSISTED_STORE_KEY, theme, players });
  await page.goto("/");
});

async function escapeToOpener(page: Page, dialog: Locator, opener: Locator) {
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
}

Then("Start Game opens in {string} mode and restores focus by keyboard", async ({ page }, theme: string) => {
  const opener = page.getByRole("button", { name: "Start New Game", exact: true });
  await opener.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Start New Game", exact: true });
  await expect(dialog).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(1);
  await expect(dialog.getByTestId("home-start-game-sheet")).toHaveCSS(
    "background-color",
    theme === "dark" ? "rgb(27, 34, 44)" : "rgb(255, 255, 255)",
  );
  await expect(dialog.getByRole("button", { name: "Close game choices" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(dialog.getByRole("button", { name: "Play on this device" })).toBeFocused();
  await escapeToOpener(page, dialog, opener);
});

Then("Game Details has a named keyboard-scrollable region and restores focus", async ({ page }) => {
  await page.goto("/history");
  const opener = page.getByTestId("HistoryGameItem-long-game");
  await opener.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Game details", exact: true });
  const close = dialog.getByRole("button", { name: "Close game details" });
  await expect(close).toBeFocused();
  await expect(close).toBeInViewport({ ratio: 1 });
  const region = dialog.getByRole("region", { name: "Game details" });
  await page.keyboard.press("Tab");
  await expect(region).toBeFocused();
  const lastPlayer = region.getByText("Player 28", { exact: true });
  await expect(lastPlayer).not.toBeInViewport();
  await page.keyboard.press("End");
  await expect(lastPlayer).toBeInViewport();
  await escapeToOpener(page, dialog, opener);
});

Given("Alice is in the signed-in user's friends list", async ({ page }) => {
  await mockHostRoomServices(page);
  await seedHostRoomAuthSession(page);
  await page.route("**/rest/v1/rpc/list_social_relationships", route => route.fulfill({
    json: {
      items: [{
        account_id: "00000000-0000-4000-8000-000000000001",
        username: "Alice",
        relationship: "friends",
        request_id: "00000000-0000-4000-8000-000000000002",
      }],
      next_cursor: null,
    },
  }));
  await page.goto("/friends");
});

When("the user opens the Unfriend confirmation by keyboard", async ({ page }) => {
  const opener = page.getByRole("button", { name: "More actions for Alice" });
  await opener.press("Enter");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Unfriend", exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
});

Then("the confirmation contains keyboard focus until Escape returns it to More actions", async ({ page }) => {
  const dialog = page.getByRole("dialog", { name: "Unfriend Alice?", exact: true });
  const cancel = dialog.getByRole("button", { name: "Cancel", exact: true });
  await expect(cancel).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(dialog.getByRole("button", { name: "Unfriend", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(cancel).toBeFocused();
  await escapeToOpener(page, dialog, page.getByRole("button", { name: "More actions for Alice" }));
});

When("the user opens the match schedule controls", async ({ page }) => {
  await page.goto("/setupGame?step=matches");
  await page.getByRole("button", { name: "Match schedule", exact: true }).press("Enter");
});

Then("the date and time pickers focus their Close buttons and return to their openers", async ({ page }) => {
  for (const [label, title] of [["Match date", "Select date"], ["Start time", "Select time"]]) {
    const opener = page.getByRole("button", { name: label, exact: true });
    await opener.press("Enter");
    const dialog = page.getByRole("dialog", { name: title, exact: true });
    await expect(dialog.getByRole("button", { name: "Close", exact: true })).toBeFocused();
    await escapeToOpener(page, dialog, opener);
  }
  await page.getByRole("button", { name: "Match date", exact: true }).press("Enter");
  const calendar = page.getByRole("dialog", { name: "Select date", exact: true });
  await expect(calendar).toBeVisible();
  await page.mouse.click(2, 2);
  await expect(calendar).toBeHidden();
});

Given("the browser uses {string} motion and records modal transitions", async ({ page }, motion: "no-preference" | "reduce") => {
  await page.emulateMedia({ reducedMotion: motion });
  await page.evaluate(() => {
    document.documentElement.dataset.modalMotionSamples = "0";
    document.addEventListener("animationstart", event => {
      const target = event.target;
      if (target instanceof HTMLElement && target.querySelector('[data-testid="home-start-game-sheet"]')) {
        const samples = Number(document.documentElement.dataset.modalMotionSamples);
        document.documentElement.dataset.modalMotionSamples = String(samples + 1);
      }
    });
  });
});

Then("Start Game uses the preference and opens local setup after dismissal", async ({ page }) => {
  const opener = page.getByRole("button", { name: "Start New Game", exact: true });
  const dialog = page.getByRole("dialog", { name: "Start New Game", exact: true });
  const reduced = await page.evaluate(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  await opener.press("Enter");
  await expect(dialog.getByRole("button", { name: "Close game choices" })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(dialog.getByRole("button", { name: "Play on this device" })).toBeFocused();
  await expect(page.locator("html")).toHaveAttribute("data-modal-motion-samples", reduced ? "0" : "1");
  // Change the preference while the dialog is open to exercise the exit path independently.
  await page.emulateMedia({ reducedMotion: reduced ? "no-preference" : "reduce" });
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/setupGame$/);
  await expect(dialog).toBeHidden();
  await expect(page.locator("html")).toHaveAttribute("data-modal-motion-samples", "1");
});
