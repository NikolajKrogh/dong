import { expect, test, type Page } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { liveBoard } from "../../__tests__/fixtures/matchCatalog/scoreboards";
import { normalizeEspnScoreboard } from "../../supabase/functions/_shared/football-matches/espnMatchNormalizer";
import type { SavedMatch } from "../../types/footballMatch";
import {
  buildPersistedBrowserStateFromSetupDataset,
  createSetupJourneyDataset,
  PERSISTED_STORE_KEY,
} from "./browser-flow.helpers";

const { Given, When, Then } = createBdd();

const longHome = "Club Atlético Independiente";
const longAway = "Wolverhampton Wanderers";
const longScheduled = "San Lorenzo de Almagro";
const brokenCrest = "https://crests.example.test/broken.png";

Given("a {string} match grid with long club names and missing crests", async ({ page }, theme: string) => {
  const persisted = buildPersistedBrowserStateFromSetupDataset(createSetupJourneyDataset());
  const base = {
    ...normalizeEspnScoreboard(liveBoard, "eng.1").matches[0],
    observationVersion: "1",
    freshness: { lastAttemptAt: null, lastSuccessfulCheckAt: null, observedAt: null, isStale: false, availabilityReason: null },
  };
  const scored: SavedMatch = {
    ...base,
    catalogMatchId: "101",
    lifecycle: "live",
    homeScore: 12,
    awayScore: 1,
    homeTeam: { name: longHome, shortName: "Independiente", sourceTeamId: null, logoUrl: brokenCrest },
    awayTeam: { name: longAway, shortName: "Wolves", sourceTeamId: null },
  };
  const scheduled: SavedMatch = {
    ...base,
    catalogMatchId: "102",
    lifecycle: "scheduled",
    homeScore: null,
    awayScore: null,
    homeTeam: { name: longScheduled, shortName: null, sourceTeamId: null },
    awayTeam: { name: "Arsenal", shortName: null, sourceTeamId: null },
  };
  const matches = [scored, scheduled].map((snapshot, index) => ({
    id: `m${index + 1}`,
    homeTeam: snapshot.homeTeam.name,
    awayTeam: snapshot.awayTeam.name,
    homeGoals: snapshot.homeScore ?? 0,
    awayGoals: snapshot.awayScore ?? 0,
    sourceProvider: "espn",
    catalogSnapshot: snapshot,
  }));
  const state = {
    ...persisted,
    state: {
      ...persisted.state,
      theme,
      matches,
      history: [{
        id: "crest-history",
        date: "2026-01-01T19:00:00.000Z",
        players: [{ id: "p1", name: "Alice", drinksTaken: 0 }],
        matches,
        commonMatchId: "m1",
        playerAssignments: { p1: ["m1", "m2"] },
        matchesPerPlayer: 1,
      }],
    },
  };
  await page.route(brokenCrest, (route) => route.abort());
  await page.addInitScript(
    ({ key, data }) => localStorage.setItem(key, JSON.stringify(data)),
    { key: PERSISTED_STORE_KEY, data: state },
  );
  await page.goto("/gameProgress");
  if (page.viewportSize()!.width >= 1024) {
    await page.getByRole("button", { name: "Switch to match list" }).click();
  }
  const scoredCard = page.getByTestId("GameProgressMatchCard-m1");
  const scheduledCard = page.getByTestId("GameProgressMatchCard-m2");
  await expect(scoredCard.getByText("Independiente", { exact: true })).toBeVisible();
  await expect(scheduledCard.getByText(longScheduled, { exact: true })).toBeVisible();
  await expect(scoredCard.getByRole("img", { name: longHome })).toBeVisible();
  await checkCrests(scoredCard, scheduledCard, 45);
  await page.getByRole("button", { name: "Switch to match grid" }).click();
  await expect(page.getByRole("button", { name: "Switch to match list" })).toBeVisible();
});

async function checkGrid(page: Page) {
  const scored = page.getByTestId("GameProgressMatchCard-m1");
  const scheduled = page.getByTestId("GameProgressMatchCard-m2");
  await expect(scored).toHaveAccessibleName(new RegExp(`${longHome}.*${longAway}`));
  await expect(scored).toHaveAccessibleDescription(new RegExp(`${longHome} versus ${longAway}, 12 to 1, Live`));
  await expect(scheduled).toHaveAccessibleName(/San Lorenzo de Almagro.*Arsenal/);
  await expect(scheduled).toHaveAccessibleDescription(/San Lorenzo de Almagro versus Arsenal, — to —, Scheduled/);
  for (const [card, name] of [[scored, "Independiente"], [scored, "Wolves"], [scheduled, longScheduled], [scheduled, "Arsenal"]] as const) {
    await expect(card.getByText(name, { exact: true })).toBeVisible();
  }
  await expect(scored.getByText("12", { exact: true })).toBeVisible();
  await expect(scored.getByText("1", { exact: true })).toBeVisible();
  await expect(scored.getByText("Live", { exact: true })).toBeVisible();
  await expect(scheduled.getByText("—", { exact: true })).toHaveCount(2);
  await expect(scheduled.getByText("Scheduled", { exact: true })).toBeVisible();
  await checkCrests(scored, scheduled, 32);

  const scoredBox = (await scored.boundingBox())!;
  const scheduledBox = (await scheduled.boundingBox())!;
  const scoredScore = (await scored.getByText("12", { exact: true }).boundingBox())!;
  const scheduledScore = (await scheduled.getByText("—", { exact: true }).first().boundingBox())!;
  expect(scoredBox.height).toBeCloseTo(scheduledBox.height, 0);
  expect(scoredScore.x - scoredBox.x).toBeCloseTo(scheduledScore.x - scheduledBox.x, 0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);

  await test.info().attach(`grid-${page.viewportSize()!.width}`, {
    body: await scored.locator("..").screenshot({ animations: "disabled" }),
    contentType: "image/png",
  });
}

async function checkCrests(scored: ReturnType<Page["getByTestId"]>, scheduled: ReturnType<Page["getByTestId"]>, size: number) {
  for (const [card, initials] of [[scored, "CA"], [scheduled, "SL"]] as const) {
    const crests = card.getByTestId("team-crest");
    await expect(crests.first().getByTestId("team-crest-fallback")).toHaveText(initials);
    await expect.poll(() => crests.last().locator("img").evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
    for (const crest of await crests.all()) {
      const bounds = await crest.boundingBox();
      expect(bounds?.width).toBe(size);
      expect(bounds?.height).toBe(size);
    }
  }
}

Then("the match grid keeps names, scores and status readable at its viewport widths", async ({ page }) => {
  await checkGrid(page);
  const viewport = page.viewportSize()!;
  if (viewport.width === 390) {
    await page.setViewportSize({ width: 320, height: viewport.height });
    await checkGrid(page);
  }
});

When("the user opens the scored grid card with the keyboard", async ({ page }) => {
  const scored = page.getByTestId("GameProgressMatchCard-m1");
  await scored.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("dialog")).toBeVisible();
});

Then("quick actions shows the full clubs and the provider score", async ({ page }) => {
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText(longHome, { exact: true })).toBeVisible();
  await expect(dialog.getByText(longAway, { exact: true })).toBeVisible();
  await expect(dialog.getByText("12", { exact: true })).toBeVisible();
  await expect(dialog.getByRole("button", { name: /(?:Increase|Decrease).*score/ })).toHaveCount(0);
});

Then("history keeps the same clubs identifiable across crest states", async ({ page }) => {
  await page.goto("/history");
  await page.getByTestId("HistoryGameItem-crest-history").click();
  const details = page.getByTestId("GameDetailsModalView");
  const scored = details.getByTestId("HistoryMatchCard-m1");
  const scheduled = details.getByTestId("HistoryMatchCard-m2");
  await expect(scored.getByText(longHome, { exact: true })).toBeVisible();
  await expect(scheduled.getByText(longScheduled, { exact: true })).toBeVisible();
  await checkCrests(scored, scheduled, 30);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(page.viewportSize()!.width);
  await test.info().attach(`history-${page.viewportSize()!.width}`, {
    body: await details.screenshot({ animations: "disabled" }),
    contentType: "image/png",
  });
});
