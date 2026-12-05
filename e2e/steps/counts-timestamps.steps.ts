import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { liveBoard } from "../../__tests__/fixtures/matchCatalog/scoreboards";
import { normalizeEspnScoreboard } from "../../supabase/functions/_shared/football-matches/espnMatchNormalizer";
import type { SavedMatch, SavedMatchesResult } from "../../types/footballMatch";
import {
  buildPersistedBrowserStateFromSetupDataset,
  createSetupJourneyDataset,
  PERSISTED_STORE_KEY,
} from "./browser-flow.helpers";

const { Given, Then } = createBdd();
const times = { fresh: "2026-12-05T11:10:00Z", stale: "2026-12-04T08:15:00Z" };
type Freshness = "unknown" | keyof typeof times;

Given("a {string} game with {int} matches and a {string} refresh time", async ({ page }, theme: string, count: number, freshness: Freshness) => {
  const persisted = buildPersistedBrowserStateFromSetupDataset(createSetupJourneyDataset());
  const manual = Array.from({ length: 3 }, (_, index) => ({
    id: `m${index + 1}`, homeTeam: `Home ${index + 1}`, awayTeam: `Away ${index + 1}`, homeGoals: 0, awayGoals: 0,
  }));
  const lastChecked = freshness === "unknown" ? null : times[freshness];
  const saved: SavedMatch = {
    ...normalizeEspnScoreboard(liveBoard, "eng.1").matches[0],
    catalogMatchId: "101",
    observationVersion: "1",
    freshness: {
      lastAttemptAt: lastChecked, lastSuccessfulCheckAt: lastChecked, observedAt: lastChecked,
      isStale: freshness === "stale", availabilityReason: null,
    },
  };
  const matches = freshness === "unknown" ? manual.slice(0, count) : [
    { ...manual[0], catalogMatchId: saved.catalogMatchId, sourceProvider: "espn", catalogSnapshot: saved,
      homeTeam: saved.homeTeam.name, awayTeam: saved.awayTeam.name,
      homeGoals: saved.homeScore ?? 0, awayGoals: saved.awayScore ?? 0 },
    ...manual.slice(1, count),
  ];
  const state = {
    ...persisted,
    state: {
      ...persisted.state,
      theme,
      matches,
      commonMatchId: matches[0].id,
      soloTracking: freshness === "unknown" ? null : {
        grant: { grantToken: "A".repeat(43), selectionVersion: 1, isReplay: false,
          catalogMatchIds: [saved.catalogMatchId], expiresAt: "2099-01-01T00:00:00Z", state: "active" },
        pending: null,
      },
      history: [0, 1, 3].map(size => ({
        id: `count-${size}`, date: `2026-01-0${size + 1}T19:00:00.000Z`, players: persisted.state.players,
        matches: manual.slice(0, size), commonMatchId: size ? manual[0].id : null,
        playerAssignments: {}, matchesPerPlayer: 0,
      })),
    },
  };
  const response: SavedMatchesResult = {
    matches: [saved], availability: "available", missingCatalogMatchIds: [], retryAfterSeconds: null,
  };
  await page.route("**/rest/v1/rpc/read_saved_matches", route => route.fulfill({ json: response }));
  await page.addInitScript(
    ({ key, data }) => {
      localStorage.setItem("hasLaunched", "true");
      localStorage.setItem(key, JSON.stringify(data));
    },
    { key: PERSISTED_STORE_KEY, data: state },
  );
  await page.goto("/");
});

Then("Home should show the match count {string}", async ({ page }, label: string) => {
  await expect(page.getByTestId("home-current-game-card").getByText(label, { exact: true })).toBeVisible();
});

Then("the scores footer should show the {string} refresh time in {string} mode", async ({ page }, freshness: Freshness, theme: string) => {
  const label = freshness === "unknown" ? "No updates yet" : await page.evaluate(
    timestamp => new Date(timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    times[freshness],
  );
  const footer = page.getByText(label, { exact: true });
  await expect(footer).toHaveCSS("color", theme === "dark" ? "rgb(139, 148, 158)" : "rgb(98, 107, 115)");
  await footer.scrollIntoViewIfNeeded();
  await expect(footer).toBeInViewport();
  await expect(page.getByText("--:--", { exact: true })).toHaveCount(0);
  const delayed = page.getByText("Live scores are delayed. Saved scores are shown.", { exact: true });
  if (freshness === "stale") await expect(delayed).toBeVisible();
  else await expect(delayed).toHaveCount(0);
});

Then("game history should show quantity-aware match counts", async ({ page }) => {
  for (const [size, label] of [[0, "Matches"], [1, "Match"], [3, "Matches"]] as const) {
    const card = page.getByTestId(`HistoryGameItem-count-${size}`);
    await expect(card.getByText(label, { exact: true })).toBeVisible();
    await expect(card).toHaveAccessibleName(new RegExp(`\\b${size} ${label}\\b`));
  }
});
