import { expect, type Locator } from "@playwright/test";
import { createBdd } from "playwright-bdd";

const { Given, Then } = createBdd();

Given("the browser prefers {string} motion for the game actions sheet", async ({ page }, motion: "no-preference" | "reduce") => {
  await page.emulateMedia({ reducedMotion: motion });
});

async function position(element: Locator) {
  await expect(element).toBeInViewport({ ratio: 1 });
  const box = await element.boundingBox();
  if (!box) throw new Error("Expected the sheet control to have a position");
  return { x: Math.round(box.x), y: Math.round(box.y) };
}

Then("the Game Actions sheet keeps its anchors while navigating with the keyboard", async ({ page, $testInfo }) => {
  const frame = page.getByTestId("GameActionsSheetFrame");
  const header = frame.getByTestId("GameActionsSheetHeader");
  const handle = frame.getByTestId("GameActionsSheetHandle");
  const close = header.getByRole("button", { name: "Close game actions" });
  const back = header.getByRole("button", { name: "Back to game actions" });
  const notifications = frame.getByRole("button", { name: "Goal notifications", exact: true });

  await close.click({ trial: true });
  const anchors = await Promise.all([position(header), position(handle), position(close)]);
  await page.screenshot({ path: $testInfo.outputPath("game-actions.png") });
  const expectAnchors = async () => {
    expect(await Promise.all([position(header), position(handle), position(close)])).toEqual(anchors);
  };
  await close.focus();
  await page.keyboard.press("Tab");
  await expect(frame.getByRole("button", { name: "Home", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(frame.getByRole("button", { name: "Setup", exact: true })).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(notifications).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(back).toBeFocused();
  await expect(frame.getByRole("button", { name: "Enable notifications" })).toBeVisible();
  await expectAnchors();
  await page.screenshot({ path: $testInfo.outputPath("goal-notifications.png") });

  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(back).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(notifications).toBeFocused();
  await expectAnchors();

  await page.keyboard.press("Enter");
  await expect(back).toBeFocused();
  await expectAnchors();
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  await page.keyboard.press("Space");
  await expect(frame).toBeHidden();
  await expect(page.getByRole("button", { name: "Open game actions" })).toBeFocused();
});
