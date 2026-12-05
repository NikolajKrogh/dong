import { expect, test, type Locator, type Page } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import {
  buildPersistedBrowserStateFromSetupDataset,
  createSetupJourneyDataset,
  PERSISTED_STORE_KEY,
} from "./browser-flow.helpers";

const { Given, Then } = createBdd();

Given("a {string} game with {string} motion preference", async ({ page }, theme: string, motion: "no-preference" | "reduce") => {
  const persisted = buildPersistedBrowserStateFromSetupDataset(createSetupJourneyDataset());
  const state = { ...persisted, state: { ...persisted.state, theme } };
  await page.emulateMedia({ reducedMotion: motion });
  await page.addInitScript(
    ({ key, data }) => localStorage.setItem(key, JSON.stringify(data)),
    { key: PERSISTED_STORE_KEY, data: state },
  );
  await page.goto("/gameProgress");
});

async function expectVisibleTouchTarget(page: Page, button: Locator) {
  await expect(button).toBeVisible();
  await expect.poll(async () => {
    const box = await button.boundingBox();
    const viewport = page.viewportSize();
    return Boolean(box && viewport && box.width >= 44 && box.height >= 44 &&
      box.x >= 0 && box.y >= 0 && box.x + box.width <= viewport.width && box.y + box.height <= viewport.height);
  }).toBe(true);
}

Then("the Game Actions trigger opens and closes the sheet by keyboard", async ({ page }) => {
  const opener = page.getByRole("button", { name: "Open game actions" });
  const closer = page.getByRole("button", { name: "Close game actions" });
  const sheet = page.getByTestId("GameActionsSheetFrame");
  await expectVisibleTouchTarget(page, opener);
  await test.info().attach("closed-trigger", { body: await page.screenshot(), contentType: "image/png" });

  await opener.focus();
  await page.keyboard.press("Enter");
  await expect(sheet.getByRole("heading", { name: "Game actions" })).toBeVisible();
  await expect(opener).toHaveCount(0);
  await expectVisibleTouchTarget(page, closer);
  await test.info().attach("open-trigger", { body: await page.screenshot(), contentType: "image/png" });

  await closer.focus();
  await expect(closer).toBeFocused();
  await page.keyboard.press("Space");
  await expect(sheet).toBeHidden();
  await expect(opener).toBeFocused();
});

Then("the End Game action still opens its confirmation", async ({ page }) => {
  const sheet = page.getByTestId("GameActionsSheetFrame");
  await page.keyboard.press("Space");
  await expect(sheet.getByRole("button", { name: "Home", exact: true })).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Setup", exact: true })).toBeVisible();
  await expect(sheet.getByRole("button", { name: "Goal notifications", exact: true })).toBeVisible();
  await sheet.getByRole("button", { name: "End Game", exact: true }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByTestId("EndGameConfirmButton")).toBeVisible();
});
