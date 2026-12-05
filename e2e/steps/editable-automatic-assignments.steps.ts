import { expect, type Page } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { HOST_ROOM_PARTICIPANT_ID, HOST_ROOM_SESSION_ID,
  seedHostRoomAuthSession, waitForBrowserFlowReady } from "./browser-flow.helpers";
import { mockEditableAssignments, editableAssignmentState } from "./editable-assignment.helpers";

const { Given, When, Then } = createBdd();
const longMemberName = "Morgan with a deliberately long display name";

When("the host selects their own picks", async ({ page }) => {
  await page.getByRole("button", { name: "Players pick", exact: true }).click();
  await expect(page.getByRole("button", { name: "Players pick", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId(`lobby-assignment-player-${HOST_ROOM_PARTICIPANT_ID}`)).toHaveCount(0);
  const picks = page.getByTestId("lobby-player-pick-panel");
  await expect(picks.getByRole("button", { name: "Increase alice host's additional matches", exact: true })).toBeVisible();
  await picks.getByRole("checkbox", { name: "Cardiff City versus Burnley", exact: true }).click();
  await picks.getByRole("checkbox", { name: "Cagliari versus Lecce", exact: true }).click();
  await expect(page.getByRole("button", { name: "Preview assignments", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Review picks", exact: true })).toHaveCount(0);
  await expect(page.getByTestId("assignment-preview-panel")).toHaveCount(0);
  await expect(page.getByTestId("lobby-start-game")).toHaveText(/Start Game/);
});

Then("the host starts directly with the latest picks", async ({ page }) => {
  const picks = page.getByTestId("lobby-player-pick-panel");
  await picks.getByRole("button", { name: "Increase alice host's additional matches", exact: true }).click();
  await expect(page.getByTestId("lobby-start-game")).toHaveText(/Start Game/);
  await picks.getByRole("button", { name: "Use default count for Alice Host", exact: true }).click();
  await picks.getByRole("checkbox", { name: "Cardiff City versus Burnley", exact: true }).click();
  await expect(page.getByTestId("lobby-start-game")).toHaveText(/Start Game/);
  await expect(page.getByTestId("assignment-preview-panel")).toHaveCount(0);
  await picks.getByRole("checkbox", { name: "Fulham versus Newcastle United", exact: true }).click();
  await page.getByTestId("lobby-start-game").click();
  await enterStartedGame(page);
  expect(editableAssignmentState().committed).toEqual([
    { participantId: HOST_ROOM_PARTICIPANT_ID, matchId: "three" },
    { participantId: HOST_ROOM_PARTICIPANT_ID, matchId: "four" },
  ]);
  expect(editableAssignmentState().generationCount).toBe(0);
});

async function enterStartedGame(page: Page) {
  try { await page.waitForURL(/\/gameProgress/, { timeout: 6000 }); }
  catch (error) {
    const returnButton = page.getByRole("button", { name: "Return to game", exact: true });
    if (!await returnButton.isVisible()) throw error;
    await returnButton.click();
    await page.waitForURL(/\/gameProgress/);
  }
}

Given(/^a host is editing an automatic room with editable assignments(?: in (light|dark) mode)?$/, async ({ page, baseURL, $testInfo }, theme: string | null) => {
  $testInfo.setTimeout(90_000);
  if (theme) {
    await page.setViewportSize({ width: 320, height: 900 });
    await page.addInitScript((themeName) => {
      localStorage.setItem("dong-storage", JSON.stringify({ state: { theme: themeName }, version: 0 }));
    }, theme);
  }
  await mockEditableAssignments(page, theme ? longMemberName : undefined);
  await seedHostRoomAuthSession(page);
  await page.goto(baseURL!);
  await waitForBrowserFlowReady(page);
  await page.getByTestId("home-start-game-button").click();
  await page.getByTestId("home-create-room-button").click();
  await page.waitForURL(/\/lobby\//);
  await page.getByRole("button", { name: /^Assign, step/ }).click();
  await expect(page.getByRole("button", { name: "Randomize Matches", exact: true })).toBeVisible();
});

Then("generation and review are shown as one automatic workflow", async ({ page }) => {
  await expect(page.getByRole("button", { name: "Automatic", exact: true })).toHaveAttribute("aria-pressed", "true");
  const generate = page.getByRole("heading", { name: "Generate assignments" });
  const review = page.getByRole("heading", { name: "Review and adjust picks" });
  await expect(generate).toBeVisible();
  await expect(review).toBeVisible();
  expect((await generate.boundingBox())!.y).toBeLessThan((await review.boundingBox())!.y);
  await expect(page.getByRole("heading", { name: "Manual Assignment" })).toHaveCount(0);
  const players = page.getByTestId("lobby-assignment-players");
  await expect(players.getByText("Additional matches", { exact: true })).toBeVisible();
  await expect(players.getByText("Common match counts separately.", { exact: true })).toBeVisible();
  const memberCard = players.getByTestId("lobby-assignment-player-editable-member");
  await expect(memberCard.getByRole("button", { name: `${longMemberName}, 0 of 2 additional matches` })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

When("the host adjusts a collapsed player's count and restores the default", async ({ page }) => {
  const card = page.getByTestId(`lobby-assignment-player-${HOST_ROOM_PARTICIPANT_ID}`);
  const increase = card.getByRole("button", { name: "Increase alice host's additional matches", exact: true });
  const bounds = await increase.boundingBox();
  expect(bounds?.width).toBeGreaterThanOrEqual(44);
  expect(bounds?.height).toBeGreaterThanOrEqual(44);
  await increase.focus();
  await page.keyboard.press("Enter");
  await expect(card.getByTestId(`lobby-allocation-status-${HOST_ROOM_PARTICIPANT_ID}`)).toHaveText("0/3");
  await expect(card.getByRole("checkbox")).toHaveCount(0);
  await card.getByRole("button", { name: "Use default count for Alice Host", exact: true }).click();
  await expect(card.getByTestId(`lobby-allocation-status-${HOST_ROOM_PARTICIPANT_ID}`)).toHaveText("0/2");
});

When("the host randomizes and edits the full match pool in both views", async ({ page }) => {
  const randomize = page.getByRole("button", { name: "Randomize Matches", exact: true });
  await randomize.focus();
  await expect(randomize).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Randomize Again", exact: true })).toBeEnabled();
  const card = page.getByTestId(`lobby-assignment-player-${HOST_ROOM_PARTICIPANT_ID}`);
  await expect(card.getByTestId(`lobby-allocation-status-${HOST_ROOM_PARTICIPANT_ID}`)).toHaveText("2/2");
  await expect(card.getByRole("status", { name: "2 of 2 additional matches, 2 selected" })).toBeVisible();
  await card.getByRole("button", { expanded: false }).first().click();
  await expect(card.getByRole("checkbox")).toHaveCount(4);
  const otherPlayer = page.getByTestId("lobby-assignment-player-editable-member");
  await otherPlayer.getByRole("button", { expanded: false }).first().click();
  await expect(otherPlayer.getByRole("checkbox")).toHaveCount(4);
  await card.getByRole("checkbox", { name: "Cagliari versus Lecce", exact: true }).click();
  await expect(page.getByTestId("lobby-start-game")).toBeDisabled();
  await expect(card.getByTestId(`lobby-allocation-status-${HOST_ROOM_PARTICIPANT_ID}`)).toHaveText("3/2");
  await card.getByRole("checkbox", { name: "Cardiff City versus Burnley", exact: true }).click();
  await expect(page.getByTestId("lobby-start-game")).toBeEnabled();
  await page.getByRole("button", { name: "Switch to match grid", exact: true }).click();
  const gridPick = card.getByRole("checkbox", { name: "Cagliari versus Lecce", exact: true });
  await expect(gridPick).toBeChecked();
  await expect(gridPick.getByText("Cagliari", { exact: true })).toBeVisible();
  await expect(gridPick.getByText("Lecce", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Switch to match list", exact: true }).click();
  await expect(otherPlayer.getByRole("button", { expanded: true }).first()).toBeVisible();
  await expect(card.getByRole("checkbox", { name: "Cardiff City versus Burnley", exact: true })).not.toBeChecked();
  await page.addScriptTag({ content: readFileSync(createRequire(process.cwd() + "/package.json").resolve("axe-core"), "utf8") });
  const issues = await page.evaluate(async () => {
    const axe = (window as unknown as { axe: { run: (root: string, options: unknown) => Promise<{ violations: { id: string }[] }> } }).axe;
    return (await axe.run("body", { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] } })).violations;
  });
  expect(issues).toEqual([]);
});

Then("starting preserves the edited automatic selections", async ({ page }) => {
  await page.getByTestId("lobby-start-game").click();
  await enterStartedGame(page);
  const { committed, snapshot, generationCount } = editableAssignmentState();
  expect(committed.filter(a => a.participantId === HOST_ROOM_PARTICIPANT_ID)).toEqual(["two", "three"].map(matchId => ({ participantId: HOST_ROOM_PARTICIPANT_ID, matchId })));
  expect(snapshot.assignmentMode).toBe("automatic");
  expect(generationCount).toBe(1);
});

When("the host starts and edits the running automatic game", async ({ page }) => {
  await page.getByTestId("lobby-start-game").click();
  await enterStartedGame(page);
  await page.goto(new URL("/editGame", page.url()).toString());
  await page.getByRole("button", { name: /^Assign, step/ }).click();
  const card = page.getByTestId(`lobby-assignment-player-${HOST_ROOM_PARTICIPANT_ID}`);
  await card.getByRole("button", { name: "Increase alice host's additional matches", exact: true }).click();
  await expect(card.getByText("Use default (2)", { exact: true })).toBeVisible();
  await card.getByRole("button", { name: "Use default count for Alice Host", exact: true }).click();
  await card.getByRole("button", { expanded: false }).first().click();
  await card.getByRole("checkbox", { name: "Fulham versus Newcastle United", exact: true }).click();
  await expect(page.getByTestId("EditGameSave")).toBeDisabled();
  await card.getByRole("checkbox", { name: "Preston North End versus Southampton", exact: true }).click();
});

Then("saving preserves the edited running selections", async ({ page }) => {
  await page.getByTestId("EditGameSave").click();
  await enterStartedGame(page);
  const { committed, snapshot, generationCount } = editableAssignmentState();
  expect(committed.filter(a => a.participantId === HOST_ROOM_PARTICIPANT_ID)).toEqual(["three", "four"].map(matchId => ({ participantId: HOST_ROOM_PARTICIPANT_ID, matchId })));
  expect(generationCount).toBe(1);
  expect(snapshot.sessionId).toBe(HOST_ROOM_SESSION_ID);
});
