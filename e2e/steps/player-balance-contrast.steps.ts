import { expect, test } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import {
  buildPersistedBrowserStateFromSetupDataset,
  createSetupJourneyDataset,
  PERSISTED_STORE_KEY,
} from "./browser-flow.helpers";

const { Given, Then } = createBdd();

Given("a player owes three drinks in a {string} game", async ({ page }, theme: string) => {
  const persisted = buildPersistedBrowserStateFromSetupDataset(createSetupJourneyDataset());
  const [commonMatch, ...otherMatches] = persisted.state.matches;
  const state = {
    ...persisted,
    state: {
      ...persisted.state,
      theme,
      matches: [{ ...commonMatch, homeGoals: 2, awayGoals: 1 }, ...otherMatches],
    },
  };
  await page.addInitScript(
    ({ key, data }) => localStorage.setItem(key, JSON.stringify(data)),
    { key: PERSISTED_STORE_KEY, data: state },
  );
  await page.goto("/gameProgress");
  await page.getByTestId("GameProgressTabButton").filter({ hasText: "Players" }).click();
});

function luminance(color: string) {
  const channels = /^rgb\((\d+), (\d+), (\d+)\)$/.exec(color);
  if (!channels) throw new Error(`Expected an opaque computed RGB color, got ${color}`);
  const [red, green, blue] = channels.slice(1).map((channel) => {
    const srgb = Number(channel) / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return red * 0.2126 + green * 0.7152 + blue * 0.0722;
}

Then("the live debt badge meets contrast in the {string} theme and keeps the drink controls usable", async ({ page }, theme: string) => {
  const card = page.getByTestId("GameProgressPlayerCard-p1");
  const badge = card.getByText("3.0 more", { exact: true });
  await expect(badge).toBeVisible();
  await expect(badge).toHaveCSS("font-size", "13px");
  const colors = await badge.evaluate((node) => ({
    foreground: getComputedStyle(node).color,
    background: getComputedStyle(node.parentElement!).backgroundColor,
  }));
  const foreground = luminance(colors.foreground);
  const background = luminance(colors.background);
  const ratio = (Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05);
  await test.info().attach("badge-contrast", {
    body: JSON.stringify({ theme, ...colors, ratio, viewport: page.viewportSize() }, null, 2),
    contentType: "application/json",
  });
  await test.info().attach("live-player-card", {
    body: await card.screenshot({ animations: "disabled" }),
    contentType: "image/png",
  });
  expect(foreground > background).toBe(theme === "dark");
  expect(ratio, `Rendered badge contrast for ${colors.foreground} on ${colors.background}`).toBeGreaterThanOrEqual(4.5);

  await card.getByRole("button", { name: "Increase drinks consumed by Alex" }).click();
  await expect(card.getByText("2.5 more", { exact: true })).toBeVisible();
  await card.getByRole("button", { name: "Decrease drinks consumed by Alex" }).click();
  await expect(badge).toBeVisible();
});
