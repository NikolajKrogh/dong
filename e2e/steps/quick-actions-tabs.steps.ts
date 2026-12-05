import { expect, type Page } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import type { SavedMatch, SavedMatchesResult } from "../../types/footballMatch";
import {
  buildPersistedBrowserStateFromSetupDataset,
  createSetupJourneyDataset,
  PERSISTED_STORE_KEY,
} from "./browser-flow.helpers";

const { Given, Then } = createBdd();

async function openGameWithStatistics(page: Page, partial = false) {
  const persisted = buildPersistedBrowserStateFromSetupDataset(createSetupJourneyDataset());
  const [manual, provider] = persisted.state.matches;
  const homeTeam = partial ? "Wolverhampton Wanderers" : provider.homeTeam;
  const awayTeam = partial ? "Brighton and Hove Albion" : provider.awayTeam;
  const savedMatch: SavedMatch = {
    catalogMatchId: "101",
    identity: { provider: "espn", leagueCode: "eng.1", sourceEventId: "9001", sourceCompetitionId: null },
    homeTeam: { name: homeTeam, sourceTeamId: null, shortName: null },
    awayTeam: { name: awayTeam, sourceTeamId: null, shortName: null },
    kickoffAt: "2026-01-10T18:00:00Z",
    kickoffValidity: "confirmed",
    lifecycle: "finished",
    rawStatus: "Final",
    isCompleted: true,
    homeScore: 2,
    awayScore: 1,
    shootoutHomeScore: null,
    shootoutAwayScore: null,
    aggregateHomeScore: null,
    aggregateAwayScore: null,
    period: null,
    clockSeconds: null,
    displayClock: null,
    season: null,
    venue: null,
    observationVersion: "1",
    availability: "available",
    freshness: { lastAttemptAt: null, lastSuccessfulCheckAt: null, observedAt: null, isStale: false, availabilityReason: null },
    goals: null,
    goalsAvailability: "unavailable",
    hasMoreGoals: false,
    homeTeamStatistics: { shotAttempts: 8, shotsOnGoal: partial ? 0 : 4, fouls: 2, yellowCards: 1, redCards: 0, cornerKicks: 3, possession: 60 },
    awayTeamStatistics: partial ? null : { shotAttempts: 6, shotsOnGoal: 3, fouls: 3, yellowCards: 0, redCards: 0, cornerKicks: 1, possession: 40 },
  };
  const state = {
    ...persisted,
    state: {
      ...persisted.state,
      matches: [
        manual,
        { ...provider, homeTeam, awayTeam, homeGoals: 2, awayGoals: 1, catalogMatchId: savedMatch.catalogMatchId, sourceProvider: "espn", catalogSnapshot: savedMatch },
      ],
    },
  };
  const response: SavedMatchesResult = {
    matches: [savedMatch], availability: "available", missingCatalogMatchIds: [], retryAfterSeconds: null,
  };
  await page.route("**/rest/v1/rpc/read_saved_matches", async (route) => {
    const headers = { "access-control-allow-origin": "*", "access-control-allow-headers": "*" };
    if (route.request().method() === "OPTIONS") {
      await route.fulfill({ status: 204, headers });
      return;
    }
    await route.fulfill({ headers, json: response });
  });
  await page.addInitScript(
    ({ key, data }) => localStorage.setItem(key, JSON.stringify(data)),
    { key: PERSISTED_STORE_KEY, data: state },
  );
  await page.goto("/gameProgress");
}

Given("a solo game with saved match statistics", ({ page }) => openGameWithStatistics(page));

Given("a compact solo game with partial match statistics", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await openGameWithStatistics(page, true);
});

Then("the named quick actions tabs switch panels with the keyboard", async ({ page }) => {
  const dialog = page.getByRole("dialog");
  const list = dialog.getByRole("tablist", { name: "Match quick actions" });
  const overview = list.getByRole("tab", { name: "Overview" });
  const statistics = list.getByRole("tab", { name: "Statistics" });
  const overviewPanel = dialog.getByRole("tabpanel", { name: "Overview" });
  const statisticsPanel = dialog.getByRole("tabpanel", { name: "Statistics" });

  await expect(overview).toHaveAttribute("aria-selected", "true");
  await expect(statistics).toHaveAttribute("aria-selected", "false");
  await expect(overview).toHaveAttribute("tabindex", "0");
  await expect(statistics).toHaveAttribute("tabindex", "-1");
  for (const tab of [overview, statistics]) {
    const id = await tab.getAttribute("id");
    const controls = await tab.getAttribute("aria-controls");
    expect(id).toBeTruthy();
    expect(controls).toBeTruthy();
    await expect(dialog.locator(`[id="${controls}"]`)).toHaveAttribute("aria-labelledby", id!);
  }
  await expect(overviewPanel.getByText("2", { exact: true })).toBeVisible();
  await expect(statisticsPanel).toBeHidden();

  for (let attempt = 0; attempt < 12; attempt++) {
    await page.keyboard.press("Tab");
    if (await overview.evaluate((tab) => tab === document.activeElement)) break;
  }
  await expect(overview).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(statistics).toBeFocused();
  await expect(statistics).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowRight");
  await expect(overview).toBeFocused();
  await expect(overview).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("ArrowRight");
  await expect(statistics).toBeFocused();
  await expect(statistics).toHaveAttribute("aria-selected", "true");
  await expect(overview).toHaveAttribute("aria-selected", "false");
  await expect(statisticsPanel.getByText("Shots on Goal")).toBeVisible();
  await expect(overviewPanel).toBeHidden();
  await expect(dialog.getByRole("tabpanel")).toHaveCount(1);

  await page.keyboard.press("Tab");
  await expect(statisticsPanel).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(statistics).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await expect(overview).toBeFocused();
  await expect(overview).toHaveAttribute("aria-selected", "true");
  await page.keyboard.press("End");
  await expect(statistics).toBeFocused();
  await page.keyboard.press("Home");
  await expect(overview).toBeFocused();
  await expect(overviewPanel).toBeVisible();

  await statistics.click();
  await expect(statisticsPanel).toBeVisible();
  await expect(dialog).toBeVisible();

  await dialog.getByText("Close", { exact: true }).click();
  await expect(dialog).toBeHidden();
  await page.getByTestId("GameProgressMatchCard-m2").click();
  await expect(overview).toHaveAttribute("aria-selected", "true");
  await expect(overviewPanel).toBeVisible();
});

Then("quick actions displays an Overview section without tabs", async ({ page }) => {
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Overview" })).toBeVisible();
  await expect(dialog.getByRole("tablist")).toHaveCount(0);
  await expect(dialog.getByRole("tabpanel")).toHaveCount(0);
});

Then("the manual score can be edited in the Overview section", async ({ page }) => {
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Increase Arsenal score" }).click();
  await expect(dialog.getByRole("status")).toHaveText("Arsenal 1, Chelsea 0");
});
