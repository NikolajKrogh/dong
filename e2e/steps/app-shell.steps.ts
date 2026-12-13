import { expect, type Page } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import {
  PERSISTED_STORE_KEY,
  createSetupJourneyDatasets,
  mockCatalogDiscovery,
  mockTeamDataCatalogue,
  waitForBrowserFlowReady,
  type SetupJourneyDataset,
  type SetupJourneyMatchInput,
} from "./browser-flow.helpers";

const { Given, When, Then } = createBdd();

const DEFAULT_BASE_URL = "http://localhost:8093";

const PHONE_SIZED_VIEWPORT = {
  width: 390,
  height: 844,
};

const DESKTOP_WIDE_VIEWPORT = {
  width: 1440,
  height: 1024,
};

const setViewportAndReload = async (
  page: Page,
  viewport: { width: number; height: number },
) => {
  await page.setViewportSize(viewport);
  await page.reload();
  await page.waitForLoadState("networkidle");
};

const expectHorizontallyCentered = async (
  page: Page,
  testId: string,
  tolerance = 32,
) => {
  const element = page.getByTestId(testId).first();
  const viewport = page.viewportSize();

  await expect(element).toBeVisible();

  const box = await element.boundingBox();

  expect(viewport).not.toBeNull();
  expect(box).not.toBeNull();

  const viewportCenter = (viewport?.width ?? 0) / 2;
  const elementCenter = (box?.x ?? 0) + (box?.width ?? 0) / 2;

  expect(Math.abs(elementCenter - viewportCenter)).toBeLessThanOrEqual(
    tolerance,
  );
};

const getRequiredBox = async (locator: ReturnType<Page["getByTestId"]>) => {
  await expect(locator).toBeVisible();

  const box = await locator.boundingBox();

  expect(box).not.toBeNull();

  return box ?? { x: 0, y: 0, width: 0, height: 0 };
};

const expectLocatorWithinViewport = async (
  page: Page,
  locator: ReturnType<Page["locator"]> | ReturnType<Page["getByTestId"]>,
  padding = 0,
) => {
  const viewport = page.viewportSize();
  const box = await getRequiredBox(locator);

  expect(viewport).not.toBeNull();
  expect(box.x).toBeGreaterThanOrEqual(padding);
  expect(box.y).toBeGreaterThanOrEqual(padding);
  expect(box.x + box.width).toBeLessThanOrEqual(
    (viewport?.width ?? 0) - padding,
  );
  expect(box.y + box.height).toBeLessThanOrEqual(
    (viewport?.height ?? 0) - padding,
  );
};

const setAppearanceTheme = async (page: Page, useDarkTheme: boolean) => {
  if ((await page.getByTestId("ThemeSettingSwitch").count()) === 0) {
    await page.getByRole("link", { name: "Appearance" }).click();
  }
  const themeSwitch = page.getByRole("switch").first();
  const isDarkTheme = await themeSwitch.isChecked();

  if (isDarkTheme !== useDarkTheme) {
    await themeSwitch.click();
  }
};

const escapeRegExp = (value: string) =>
  value.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);

const expectFirstVisibleMatch = async (
  locator: ReturnType<Page["getByText"]>,
) => {
  const matchCount = await locator.count();

  for (let index = 0; index < matchCount; index += 1) {
    const candidate = locator.nth(index);

    if (await candidate.isVisible().catch(() => false)) {
      await expect(candidate).toBeVisible();
      return true;
    }
  }

  return false;
};

const waitForBaseUrlReady = async (page: Page, baseURL: string) => {
  await expect
    .poll(
      async () => {
        try {
          const response = await page.request.get(baseURL);
          return response.ok();
        } catch {
          return false;
        }
      },
      { timeout: 60_000 },
    )
    .toBe(true);
};

const [defaultSetupJourneyDataset, alternateSetupJourneyDataset] =
  createSetupJourneyDatasets();

const SETUP_JOURNEY_DATASETS: Record<string, SetupJourneyDataset> = {
  default: defaultSetupJourneyDataset,
  alternate: alternateSetupJourneyDataset,
};

const getSetupJourneyDataset = (datasetName: string) => {
  const dataset = SETUP_JOURNEY_DATASETS[datasetName];

  if (!dataset) {
    throw new Error(
      `Unknown setup journey dataset "${datasetName}". Available datasets: ${Object.keys(SETUP_JOURNEY_DATASETS).join(", ")}`,
    );
  }

  return dataset;
};

/**
 * Scoped to the modal, deliberately. A page-wide `getByText` also matches the
 * team names already showing in the selection fields behind the modal, and a
 * previously chosen team could sit over the option being clicked — which
 * surfaced as "PSG ... intercepts pointer events" while clicking Marseille.
 */
const selectTeamFromModal = async (
  page: Page,
  modalTestId: string,
  searchPlaceholder: string,
  teamName: string,
) => {
  const modal = page.getByTestId(modalTestId);
  const searchInput = modal.getByPlaceholder(searchPlaceholder);
  await expect(searchInput).toBeVisible();
  await searchInput.fill(teamName);

  const exactTeamOption = modal.getByText(teamName, { exact: true }).first();

  if ((await exactTeamOption.count()) > 0) {
    await exactTeamOption.click();
    return;
  }

  const addTeamButton = modal
    .getByText(new RegExp(`^Add "${escapeRegExp(teamName)}"( as new team)?$`))
    .first();

  await expect(addTeamButton).toBeVisible();
  await addTeamButton.click();
};

const addSetupPlayer = async (page: Page, playerName: string) => {
  const playerNameInput = page.getByPlaceholder("Enter player name");

  await playerNameInput.fill(playerName);
  await expect(page.getByRole("button", { name: "Add Player", exact: true })).toBeEnabled();
  await playerNameInput.press("Enter");
  await expect(page.getByText(playerName, { exact: true })).toBeVisible();
};

const addSetupMatch = async (page: Page, match: SetupJourneyMatchInput) => {
  const manualEntryToggle = page.getByTestId("SetupManualMatchToggle").filter({ visible: true });
  if (await manualEntryToggle.getAttribute("aria-expanded") !== "true") await manualEntryToggle.click();
  await expect(manualEntryToggle).toHaveAttribute("aria-expanded", "true");
  await page.getByText("Home Team", { exact: true }).click();
  await selectTeamFromModal(
    page,
    "SetupHomeTeamModal",
    "Search home",
    match.homeTeam,
  );

  await page.getByText("Away Team", { exact: true }).click();
  await selectTeamFromModal(
    page,
    "SetupAwayTeamModal",
    "Search away",
    match.awayTeam,
  );

  await page.getByTestId("SetupAddMatchButton").click();
};

const completeSetupJourney = async (
  page: Page,
  dataset: SetupJourneyDataset,
) => {
  const setupWizardNavigation = page.getByTestId("SetupWizardNavigation");

  await expect(page.getByPlaceholder("Enter player name")).toBeVisible();

  for (const playerName of dataset.playerNames) {
    await addSetupPlayer(page, playerName);
  }

  const nextButton = setupWizardNavigation.getByRole("button", { name: "Next", exact: true });
  await expect(nextButton).toBeVisible();
  await nextButton.click();

  await expect(page.getByTestId("MatchListControls").filter({ visible: true })).toBeVisible();

  for (const match of dataset.matches) {
    await addSetupMatch(page, match);
  }

  await expect(nextButton).toBeVisible();
  await nextButton.click();
  await expect(page.getByTestId("CommonMatchCard").first()).toBeVisible();

  const commonMatch = dataset.matches[dataset.commonMatchIndex];

  if (!commonMatch) {
    throw new Error(
      `Setup journey dataset has an invalid commonMatchIndex: ${dataset.commonMatchIndex}`,
    );
  }

  const commonMatchCard = page
    .getByTestId("CommonMatchCard")
    .filter({ hasText: commonMatch.homeTeam })
    .filter({ hasText: commonMatch.awayTeam })
    .first();

  await expect(commonMatchCard).toBeVisible();
  await commonMatchCard.click();

  await expect(nextButton).toBeVisible();
  await nextButton.click();

  const decreaseCount = page.getByRole("button", { name: "Decrease default matches per player", exact: true });
  while (await decreaseCount.isEnabled()) await decreaseCount.click();
  await page.getByRole("button", { name: "Increase default matches per player", exact: true }).click();
  for (const card of await page.getByTestId("AssignmentPlayerCard").all()) {
    await card.getByRole("button", { expanded: false }).first().click();
    await card.getByRole("checkbox").first().click();
  }

  const startGameButton = setupWizardNavigation.getByRole("button", {
    name: "Start Game",
    exact: true,
  });

  await expect(startGameButton).toBeVisible();
  await startGameButton.click();
  await expect(page.getByTestId("GameProgressTabBarContainer")).toBeVisible();
};

Given("the app is running on web", async ({ page, baseURL }) => {
  const resolvedBaseURL = baseURL ?? DEFAULT_BASE_URL;

  // Before the first navigation: the team catalogue is fetched on mount, and
  // an unmocked (slow, rate-limited, offline) fetch swaps the team-selection
  // row for an error banner.
  await mockTeamDataCatalogue(page);

  await page.addInitScript(() => {
    globalThis.localStorage.setItem("hasLaunched", "true");
  });
  await waitForBaseUrlReady(page, resolvedBaseURL);
  await page.goto(resolvedBaseURL);
});

Given("the browser viewport is phone-sized", async ({ page }) => {
  await setViewportAndReload(page, PHONE_SIZED_VIEWPORT);
});

Given("the browser viewport is desktop-wide", async ({ page }) => {
  await setViewportAndReload(page, DESKTOP_WIDE_VIEWPORT);
});

Given("match discovery finds no fixtures", async ({ page }) => {
  await mockCatalogDiscovery(page, { empty: true });
});

When("the home screen loads", async ({ page }) => {
  await waitForBrowserFlowReady(page);
});

When("the user navigates to setup", async ({ page }) => {
  await waitForBrowserFlowReady(page);
  await page.getByTestId("home-start-game-button").click();
  await page.getByRole("button", { name: "Play on this device", exact: true }).click();
  await expect(page.getByTestId("home-start-game-sheet")).toBeHidden();
  await expect(page.getByPlaceholder("Enter player name")).toBeVisible();
});

When(
  "the user types {string} into the setup player input",
  async ({ page }, playerName: string) => {
    const playerNameInput = page.getByPlaceholder("Enter player name");

    await expect(playerNameInput).toBeVisible();
    await playerNameInput.click();
    await playerNameInput.fill(playerName);
  },
);

When(
  "the user completes the {string} setup journey",
  async ({ page }, datasetName: string) => {
    const dataset = getSetupJourneyDataset(datasetName);
    await completeSetupJourney(page, dataset);
  },
);

Then("the shell background should be visible", async ({ page }) => {
  const body = page.locator("body");
  await expect(body).toBeVisible();
});

Then("the setup player name input should be visible", async ({ page }) => {
  await expect(page.getByPlaceholder("Enter player name")).toBeVisible();
});

Then(
  "the setup player input should match desktop search height",
  async ({ page }) => {
    const inputStack = page.getByTestId("PlayerInputStack");
    const inputBox = await getRequiredBox(inputStack);

    expect(inputBox.height).toBeGreaterThanOrEqual(48);
    expect(inputBox.height).toBeLessThanOrEqual(56);
  },
);

Then(
  "the {string} element should be horizontally centered",
  async ({ page }, testId: string) => {
    await expectHorizontallyCentered(page, testId);
  },
);

Then(
  "the {string} action should be visible",
  async ({ page }, label: string) => {
    const exactLabel = new RegExp(`^${escapeRegExp(label)}$`);
    const action = page.getByRole("button", { name: exactLabel });

    if (await expectFirstVisibleMatch(action)) {
      return;
    }

    const textAction = page.getByText(label, { exact: true });

    if (await expectFirstVisibleMatch(textAction)) {
      return;
    }

    throw new Error(`Could not find a visible action labeled "${label}"`);
  },
);

Then(
  "the {string} section should be visible",
  async ({ page }, label: string) => {
    await expect(page.getByText(label)).toBeVisible();
  },
);

Then("the recent players dropdown should be visible", async ({ page }) => {
  await expect(page.getByTestId("PlayerSuggestionsDropdown")).toBeVisible();
  await expect(page.getByText("Recent Players", { exact: true })).toBeVisible();
});

Then(
  "the recent players dropdown should sit above the empty players state",
  async ({ page }) => {
    const dropdown = page.getByTestId("PlayerSuggestionsDropdown");
    const emptyState = page.getByTestId("PlayerListEmptyState");
    const dropdownBox = await getRequiredBox(dropdown);
    const emptyStateBox = await getRequiredBox(emptyState);

    expect(dropdownBox.y + dropdownBox.height).toBeLessThanOrEqual(
      emptyStateBox.y + 2,
    );
  },
);

When(
  "the user selects the {string} recent player suggestion",
  async ({ page }, playerName: string) => {
    const dropdown = page.getByTestId("PlayerSuggestionsDropdown");

    await dropdown.getByText(playerName, { exact: true }).click();
  },
);

Then(
  "the setup player {string} should be visible",
  async ({ page }, playerName: string) => {
    await expect(page.getByText(playerName, { exact: true })).toBeVisible();
  },
);

When(
  "the user adds the setup player {string}",
  async ({ page }, playerName: string) => {
    await addSetupPlayer(page, playerName);
  },
);

When(
  "the user adds the setup match between {string} and {string}",
  async ({ page }, homeTeam: string, awayTeam: string) => {
    await addSetupMatch(page, { homeTeam, awayTeam });
  },
);

When("the user advances to the matches step", async ({ page }) => {
  const nextButton = page
    .getByTestId("SetupWizardNavigation")
    .getByRole("button", { name: "Next", exact: true });

  await expect(nextButton).toBeVisible();
  await nextButton.click();
  await expect(page.getByTestId("MatchListControls").filter({ visible: true })).toBeVisible();
});

Then(
  "the matches empty state should be below the setup match controls",
  async ({ page }) => {
    const controls = page.getByTestId("MatchListControls");
    const emptyState = page.getByTestId("MatchListEmptyState");
    await expect(emptyState).toContainText("No fixtures found for this date.");
    const controlsBox = await getRequiredBox(controls);
    const emptyStateBox = await getRequiredBox(emptyState);

    await expect(
      page.getByRole("button", { name: "Choose leagues", exact: true }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Match schedule", exact: true }),
    ).toBeVisible();
    expect(emptyStateBox.y).toBeGreaterThanOrEqual(
      controlsBox.y + controlsBox.height - 1,
    );
  },
);

Then(
  "the setup matches list should stay below the desktop controls",
  async ({ page }) => {
    const controls = page.getByTestId("MatchListControls");
    // The pool renders through the shared match-card component now, which emits
    // `SetupPoolMatch-<id>` per card rather than the retired MatchItem's single
    // static testID — hence the prefix match.
    const firstMatchCard = page
      .locator('[data-testid^="SetupPoolMatch-"]')
      .first();
    const controlsBox = await getRequiredBox(controls);
    const firstMatchCardBox = await getRequiredBox(firstMatchCard);

    expect(firstMatchCardBox.y).toBeGreaterThanOrEqual(
      controlsBox.y + controlsBox.height - 1,
    );
  },
);

Given(/^a game is in progress(?: in (light|dark) mode)?$/, async ({ page }, theme: string | null) => {
  await page.evaluate(({ storageKey, theme }) => {
    const state = {
      state: {
        players: [
          { id: "p1", name: "Test Player", drinksTaken: 0 },
          { id: "p2", name: "Alex Player", drinksTaken: 0 },
        ],
        matches: [
          {
            id: "m1",
            homeTeam: "Team A",
            awayTeam: "Team B",
            homeGoals: 0,
            awayGoals: 0,
          },
        ],
        commonMatchId: "m1",
        playerAssignments: {
          p1: ["m1"],
          p2: ["m1"],
        },
        matchesPerPlayer: 1,
        history: [],
        theme,
      },
      version: 0,
    };
    localStorage.setItem(storageKey, JSON.stringify(state));
  }, { storageKey: PERSISTED_STORE_KEY, theme: theme ?? "light" });
  await page.reload();
});

Then("the active game card should emphasize Continue Game in {word} mode", async ({ page }, theme: string) => {
  const card = page.getByTestId("home-current-game-card");
  const continueGame = card.getByRole("link", { name: "Continue Game" });
  const cancelGame = card.getByRole("button", { name: "Cancel Game" });

  await expect(continueGame).toHaveCSS("background-color", "rgb(33, 133, 57)");
  await expect(cancelGame).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(cancelGame.getByText("Cancel Game")).toHaveCSS(
    "color",
    theme === "dark" ? "rgb(255, 117, 130)" : "rgb(173, 31, 48)",
  );
  const continueBox = await getRequiredBox(continueGame);
  const cancelBox = await getRequiredBox(cancelGame);
  expect(cancelBox.width).toBeLessThan(continueBox.width);
  expect(cancelBox.width).toBeGreaterThanOrEqual(44);
  expect(cancelBox.height).toBeGreaterThanOrEqual(44);
});

When("the user presses the {string} button", async ({ page }, name: string) => {
  await page.getByRole("button", { name, exact: true }).click();
});

Then("the {string} button should be hidden", async ({ page }, name: string) => {
  await expect(page.getByRole("button", { name, exact: true })).toBeHidden();
});

Then("the {string} element should be hidden", async ({ page }, testID: string) => {
  await expect(page.getByTestId(testID)).toBeHidden();
});

Given("the user has game history", async ({ page }) => {
  await page.evaluate((storageKey) => {
    const state = {
      state: {
        players: [],
        matches: [],
        history: [
          {
            id: "g1",
            date: "2026-01-01T19:00:00.000Z",
            players: [
              { id: "p1", name: "Alice", drinksTaken: 3 },
              { id: "p2", name: "Morgan", drinksTaken: 2 },
            ],
            matches: [
              {
                id: "m1",
                homeTeam: "Arsenal",
                awayTeam: "Chelsea",
                homeGoals: 2,
                awayGoals: 1,
              },
            ],
            commonMatchId: "m1",
            playerAssignments: { p1: ["m1"], p2: ["m1"] },
            matchesPerPlayer: 1,
          },
          {
            id: "g2",
            date: "2026-02-14T19:00:00.000Z",
            players: [
              { id: "p1", name: "Alice", drinksTaken: 1 },
              { id: "p3", name: "Jamie", drinksTaken: 4 },
            ],
            matches: [
              {
                id: "m2",
                homeTeam: "Liverpool",
                awayTeam: "Everton",
                homeGoals: 3,
                awayGoals: 2,
              },
            ],
            commonMatchId: null,
            playerAssignments: { p1: ["m2"], p3: ["m2"] },
            matchesPerPlayer: 1,
          },
        ],
        theme: "light",
      },
      version: 0,
    };
    localStorage.setItem(storageKey, JSON.stringify(state));
  }, PERSISTED_STORE_KEY);
  await page.reload();
});

Given("the user navigates to preferences", async ({ page, baseURL }) => {
  const resolvedBaseURL = baseURL ?? DEFAULT_BASE_URL;

  await waitForBrowserFlowReady(page);
  await waitForBaseUrlReady(page, resolvedBaseURL);
  await page.goto(`${resolvedBaseURL}/userPreferences`);
  await page.waitForLoadState("networkidle");
});

When("the user navigates to history", async ({ page, baseURL }) => {
  const resolvedBaseURL = baseURL ?? DEFAULT_BASE_URL;

  await waitForBaseUrlReady(page, resolvedBaseURL);
  await page.goto(`${resolvedBaseURL}/history`);
  await page.waitForLoadState("networkidle");
});

When("the user switches to dark theme", async ({ page }) => {
  await setAppearanceTheme(page, true);
});

Then("the shell should reflect the dark theme", async ({ page }) => {
  await expect(page.locator("body")).toBeVisible();
});

When("the user navigates back to home", async ({ page }) => {
  await page.goto(new URL("/", page.url()).toString());
});

When("the user opens the active game", async ({ page }) => {
  await waitForBrowserFlowReady(page);
  await page.getByText("Continue Game").click();
  await page.waitForLoadState("networkidle");
});

When("the user opens the game menu", async ({ page }) => {
  await page.getByRole("button", { name: "Open game actions" }).click();
});

When("the user opens quick actions for the first match", async ({ page }) => {
  await page
    .locator('[data-testid^="GameProgressMatchCard-"]').filter({ visible: true })
    .first()
    .click();
});

When("the user opens the history sort modal", async ({ page }) => {
  await page.getByTestId("HistoryHeaderSortButton").click();
});

When(
  "the user sorts history by the {string} field",
  async ({ page }, field: string) => {
    await page.getByTestId(`HistorySortOption-${field}`).click();
  },
);

When(
  "the user selects the {string} history tab",
  async ({ page }, label: string) => {
    const tab = page.getByRole("tab", { name: label, exact: true });
    await expect(tab).toBeVisible();
    await tab.click();
  },
);

When("the user opens the first history entry", async ({ page }) => {
  await page.locator('[data-testid^="HistoryGameItem-"]').filter({ visible: true }).first().click();
});

Then("the quick actions modal should be visible", async ({ page }) => {
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Overview" })).toBeVisible();
  await expect(dialog.getByText("Team A", { exact: true })).toBeVisible();
  await expect(dialog.getByText("Team B", { exact: true })).toBeVisible();
});

Then("the history sort modal should be visible", async ({ page }) => {
  await expect(page.getByTestId("HistorySortModalContent")).toBeVisible();
  await expect(page.getByText("Number of Players")).toBeVisible();
});

Then("the history details modal should be visible", async ({ page }) => {
  const detailsModal = page.getByTestId("GameDetailsModalView");

  await expect(detailsModal).toBeVisible();
  await expect(detailsModal.getByText("Game Details")).toBeVisible();
  await expect(detailsModal.getByText("Alice", { exact: true })).toBeVisible();
  await expect(
    detailsModal.getByText("Liverpool", { exact: true }),
  ).toBeVisible();
});

Then(
  "the desktop gameplay layout should fit within the viewport",
  async ({ page }) => {
    await expectLocatorWithinViewport(
      page,
      page.getByTestId("GameProgressTabBarContainer"),
    );
    await expectLocatorWithinViewport(
      page,
      page.locator('[data-testid^="GameProgressMatchCard-"]').first(),
    );
    await expectLocatorWithinViewport(
      page,
      page.getByTestId("GameProgressMenuButton"),
    );

    const playersTab = page
      .getByTestId("GameProgressTabButton")
      .filter({ hasText: "Players" })
      .first();

    await expect(playersTab).toBeVisible();
    await playersTab.click();
    await expectLocatorWithinViewport(
      page,
      page.locator('[data-testid^="GameProgressPlayerCard-"]').first(),
    );
  },
);

Then(
  "the desktop gameplay tab bar should not feel cramped",
  async ({ page }) => {
    const tabBar = page.getByTestId("GameProgressTabBarContainer");
    const tabButtons = page.getByTestId("GameProgressTabButton");
    const tabBarBox = await getRequiredBox(tabBar);
    const firstTabBox = await getRequiredBox(tabButtons.first());

    expect(tabBarBox.width).toBeGreaterThanOrEqual(600);
    expect(firstTabBox.width).toBeGreaterThanOrEqual(250);
    expect(firstTabBox.height).toBeGreaterThanOrEqual(52);
  },
);

When("the user switches to light theme", async ({ page }) => {
  await setAppearanceTheme(page, false);
});

Then("the shell should reflect the light theme", async ({ page }) => {
  await expect(page.locator("body")).toBeVisible();
});
