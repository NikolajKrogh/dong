import { expect, type Locator, type Page } from "@playwright/test";
import { createBdd } from "playwright-bdd";

import { AVAILABLE_LEAGUES } from "../../constants/leagues";
import {
  ACTIVE_GAME_MEMBER_ID,
  GUEST_ROOM_SESSION_GRANT_STORAGE_KEY,
  PERSISTED_STORE_KEY,
  buildActiveTwoClientSnapshot,
  resetActiveTwoClientFixture,
} from "./browser-flow.helpers";

const { Given, When, Then } = createBdd();
const overlayPath = /\/taskOverlay\?/;
const gamePath = /\/gameProgress$/;
const leaguesPath = /\/userPreferences\/leagues$/;

Given("a member opens a mocked active room", async ({ page }) => {
  resetActiveTwoClientFixture();
  const snapshot = buildActiveTwoClientSnapshot();
  const grant = {
    guestToken: "mock-room-status-guest",
    participantId: ACTIVE_GAME_MEMBER_ID,
    sessionId: snapshot.sessionId,
    joinCode: snapshot.joinCode,
    displayName: "Active Member",
  };
  await page.route("**/functions/v1/guest-room-access", route => route.fulfill({
    json: {
      ...snapshot,
      participants: snapshot.participants.map(participant => participant.id === grant.participantId
        ? { ...participant, membershipType: "guest" }
        : participant),
    },
  }));
  await page.addInitScript(({ key, grant }) => {
    localStorage.setItem("hasLaunched", "true");
    localStorage.setItem(key, JSON.stringify(grant));
  }, { key: GUEST_ROOM_SESSION_GRANT_STORAGE_KEY, grant });
  await page.goto("/");
  await page.getByRole("button", { name: "Continue Game" }).click();
  await expect(page.getByTestId("GameProgressMatchCard-active-common")).toBeVisible();
});

function roomStatus(page: Page) {
  return page.getByRole("dialog", { name: "Room status", exact: true });
}

When("the member opens Room status from Game Actions", async ({ page }) => {
  const menu = page.getByRole("button", { name: "Open game actions" });
  await menu.press("Enter");
  await expect(page).toHaveURL(overlayPath);
  const oldURL = page.url();
  const sheet = page.getByTestId("GameActionsSheetFrame");
  await sheet.getByRole("button", { name: "Room status", exact: true }).press("Enter");
  await expect(roomStatus(page)).toBeVisible();
  await expect(roomStatus(page)).toContainText("Room status is read-only here.");
  await expect(roomStatus(page).getByRole("button", { name: "Close room status" })).toBeFocused();
  await expect(sheet).toBeHidden();
  await expect(page).toHaveURL(overlayPath);
  expect(page.url()).not.toBe(oldURL);
});

async function expectClosed(page: Page, dialog: Locator, route: RegExp, opener: Locator) {
  await expect(page).toHaveURL(route);
  await expect(dialog).toBeHidden();
  await expect(opener).toBeFocused();
}

for (const dismissal of ["browser Back", "Escape"]) {
  Then(`${dismissal} closes Room status to the game and restores focus`, async ({ page }) => {
    if (dismissal === "browser Back") await page.goBack();
    else await page.keyboard.press("Escape");
    await expectClosed(page, roomStatus(page), gamePath, page.getByRole("button", { name: "Open game actions" }));
  });
}
Then("choosing Home leaves Room status before opening Home", async ({ page }) => {
  await roomStatus(page).getByRole("button", { name: "Home", exact: true }).press("Enter");
  await expect(page).toHaveURL("/");
  await expect(roomStatus(page)).toBeHidden();
});

const configured = AVAILABLE_LEAGUES.slice(0, 2);

Given("the user opens a league settings fixture", async ({ page }) => {
  await page.addInitScript(({ leagueOptions, storageKey }) => {
    localStorage.setItem(storageKey, JSON.stringify({
      state: { configuredLeagues: leagueOptions, defaultSelectedLeagues: [leagueOptions[0]] },
      version: 0,
    }));
  }, { leagueOptions: configured, storageKey: PERSISTED_STORE_KEY });
  await page.goto("/userPreferences/leagues");
});

function leagueDialog(page: Page) {
  return page.getByRole("dialog").filter({ hasText: "Set Default Leagues" });
}

When("the user opens Set Default Leagues by keyboard", async ({ page }) => {
  await page.getByTestId("DefaultLeaguesRow").press("Enter");
  await expect(page).toHaveURL(overlayPath);
  await expect(leagueDialog(page)).toBeVisible();
  await expect(leagueDialog(page).getByRole("button", { name: "Close default leagues" })).toBeFocused();
});

async function changeDraft(page: Page) {
  const dialog = leagueDialog(page);
  await expect(dialog.getByText("1 of 2 selected")).toBeVisible();
  await dialog.getByText(configured[1].name, { exact: true }).click();
  await expect(dialog.getByText("2 of 2 selected")).toBeVisible();
}

for (const dismissal of ["browser Back", "Escape"]) {
  Then(`${dismissal} cancels the draft and restores focus to Set Default Leagues`, async ({ page }) => {
    await changeDraft(page);
    if (dismissal === "browser Back") await page.goBack();
    else await page.keyboard.press("Escape");
    const opener = page.getByTestId("DefaultLeaguesRow");
    await expectClosed(page, leagueDialog(page), leaguesPath, opener);
    await expect(opener).toContainText("1 selected");
  });
}

Then("saving the draft closes the task and updates the focused settings row", async ({ page }) => {
  await changeDraft(page);
  await leagueDialog(page).getByText("Save Defaults (2)", { exact: true }).click();
  const opener = page.getByTestId("DefaultLeaguesRow");
  await expectClosed(page, leagueDialog(page), leaguesPath, opener);
  await expect(opener).toContainText("2 selected");
});

Then("opening the overlay URL in a fresh tab offers recovery to Home", async ({ page, context }) => {
  const orphan = await context.newPage();
  try {
    await orphan.goto(page.url());
    await expect(orphan.getByRole("heading", { name: "This panel is no longer available" })).toBeVisible();
    await expect(leagueDialog(orphan)).toBeHidden();
    await orphan.getByRole("button", { name: "Home", exact: true }).press("Enter");
    await expect(orphan).toHaveURL("/");
  } finally {
    await orphan.close();
  }
});
