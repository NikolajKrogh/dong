import { expect, type Page } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import {
  buildPersistedBrowserStateFromSetupDataset,
  createSetupJourneyDataset,
  PERSISTED_STORE_KEY,
} from "./browser-flow.helpers";

const { Given, When, Then } = createBdd();

Given("a solo game with manual and provider scores", async ({ page }) => {
  const persisted = buildPersistedBrowserStateFromSetupDataset(createSetupJourneyDataset());
  const [manual, provider] = persisted.state.matches;
  const state = {
    ...persisted,
    state: {
      ...persisted.state,
      matches: [manual, { ...provider, sourceProvider: "espn", homeGoals: 2, awayGoals: 1 }],
    },
  };
  await page.addInitScript(
    ({ key, data }) => localStorage.setItem(key, JSON.stringify(data)),
    { key: PERSISTED_STORE_KEY, data: state },
  );
  await page.goto("/gameProgress");
});

async function openQuickActions(page: Page, matchId: string) {
  await page.getByTestId(`GameProgressMatchCard-${matchId}`).click();
  await expect(page.getByRole("dialog")).toBeVisible();
}

When("the user opens quick actions for {string}", async ({ page }, matchId: string) => {
  await openQuickActions(page, matchId);
});

Then("keyboard score controls update and announce the manual score", async ({ page }) => {
  const dialog = page.getByRole("dialog");
  const increaseHome = dialog.getByRole("button", { name: "Increase Arsenal score" });
  const decreaseHome = dialog.getByRole("button", { name: "Decrease Arsenal score" });
  const increaseAway = dialog.getByRole("button", { name: "Increase Chelsea score" });
  const decreaseAway = dialog.getByRole("button", { name: "Decrease Chelsea score" });
  const score = dialog.getByRole("status");

  await expect(decreaseHome).toBeDisabled();
  await expect(decreaseAway).toBeDisabled();
  await expect(score).toHaveAttribute("aria-live", "polite");
  await expect(score).toHaveText("Arsenal 0, Chelsea 0");

  for (let attempt = 0; attempt < 12; attempt++) {
    await page.keyboard.press("Tab");
    if (await increaseHome.evaluate((button) => button === document.activeElement)) break;
  }
  await expect(increaseHome).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(score).toHaveText("Arsenal 1, Chelsea 0");
  await expect(decreaseHome).toBeEnabled();

  await page.keyboard.press("Shift+Tab");
  await expect(decreaseHome).toBeFocused();
  await page.keyboard.press("Space");
  await expect(score).toHaveText("Arsenal 0, Chelsea 0");
  await expect(decreaseHome).toBeDisabled();

  await increaseHome.focus();
  await page.keyboard.press("Tab");
  await expect(increaseAway).toBeFocused();
  await page.keyboard.press("Space");
  await expect(score).toHaveText("Arsenal 0, Chelsea 1");
  await expect(decreaseAway).toBeEnabled();
});

When("the user closes quick actions and opens them for {string}", async ({ page }, matchId: string) => {
  await page.getByRole("dialog").getByText("Close", { exact: true }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  await openQuickActions(page, matchId);
});

Then("provider scores show without manual score controls", async ({ page }) => {
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("2", { exact: true })).toBeVisible();
  await expect(dialog.getByText("1", { exact: true })).toBeVisible();
  await expect(dialog.getByRole("button", { name: /(?:Increase|Decrease).*score/ })).toHaveCount(0);
});

Given("the browser uses {string} motion", async ({ page }, motion: "no-preference" | "reduce") => {
  await page.emulateMedia({ reducedMotion: motion });
});
