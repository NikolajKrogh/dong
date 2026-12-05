import { expect, type Locator } from "@playwright/test";
import { createBdd } from "playwright-bdd";

import {
  CONFIGURE_START_GAME_MATCH_DISCOVERY_FIXTURES,
  HOST_ROOM_PARTICIPANT_ID,
  SECOND_MEMBER_ID,
  getMockAssignments,
  getMockHostPicks,
  mockConfigureStartGameServices,
  setHostRoomSnapshotParticipants,
  setMockParticipantPicks,
} from "./browser-flow.helpers";

const { Given, When, Then } = createBdd();

Given(
  "the room configuration and start-game services are mocked",
  async ({ page }) => {
    await mockConfigureStartGameServices(page);
  },
);

// The room's pre-start setup is the single-player wizard, so every step here
// navigates by tapping a step in its indicator. There is no separate
// match-configuration route any more.
const STEP_KEYS: Record<string, string> = {
  Room: "room",
  Matches: "matches",
  Common: "common",
  Assign: "assign",
};

When("the host opens the {word} step", async ({ page }, stepName: string) => {
  const key = STEP_KEYS[stepName];
  if (!key) {
    throw new Error(`Unknown wizard step "${stepName}"`);
  }
  const stepButton = page.getByRole("button", { name: new RegExp(`^${stepName}, step `) });
  await expect(stepButton).toBeVisible({ timeout: 10_000 });
  await stepButton.click();
});

/**
 * React Native Web renders a disabled Pressable as a `div` carrying
 * `aria-disabled="true"` — not a form control with the `disabled` attribute —
 * so Playwright's `toBeDisabled()` reports it as enabled. Assert the attribute
 * the app actually emits.
 */
const expectAriaDisabled = async (locator: Locator) => {
  await expect(locator).toHaveAttribute("aria-disabled", "true", {
    timeout: 10_000,
  });
};

Then("the host cannot advance past the Matches step", async ({ page }) => {
  // With an empty pool the Common step is unreachable, and with it every
  // control that could start the game.
  await expectAriaDisabled(page.getByRole("button", { name: "Next", exact: true }));
  await expect(page.getByTestId("lobby-start-game")).toHaveCount(0);
});

When("the host adds the first two catalog matches", async ({ page }) => {
  // Add Matches lives inside the Match Schedule card's expanded content, which
  // starts collapsed — so it has to be opened first. Without this the step
  // waited out its timeout on a control that was never in the tree, which is
  // what had every scenario in this feature failing.
  const scheduleToggle = page.getByTestId("SetupMatchScheduleToggle").filter({ visible: true });
  await scheduleToggle.scrollIntoViewIfNeeded();
  await scheduleToggle.click();

  // The mocked catalogue holds exactly the two fixtures, both kicking off today,
  // so the wizard's bulk add takes precisely them.
  const addAll = page.getByTestId("SetupAddAllFilteredMatchesButton");
  await addAll.scrollIntoViewIfNeeded();
  await expect(addAll).toBeEnabled({ timeout: 10_000 });
  await addAll.click();

  for (const fixture of CONFIGURE_START_GAME_MATCH_DISCOVERY_FIXTURES) {
    await expect(
      page.getByText(fixture.homeTeam, { exact: false }).first(),
    ).toBeVisible({ timeout: 10_000 });
  }
});

When(
  "the host designates the first added match as the Common Match",
  async ({ page }) => {
    // The Common step is the wizard's own card grid, the same one single player
    // uses, rather than a per-row "Make Common Match" button in a pool list.
    await page.getByRole("button", { name: /^Common, step / }).click();
    const commonCard = page.getByTestId("common-match-option-match-1").filter({ visible: true });
    await expect(commonCard).toBeVisible({ timeout: 10_000 });
    await commonCard.click();
  },
);

When("the host taps the Start Game button", async ({ page }) => {
  const startButton = page.getByRole("button", { name: "Start Game", exact: true });
  await expect(startButton).toBeVisible({ timeout: 10_000 });
  await startButton.click();
});

When(
  "the host raises the matches-per-player count to {int}",
  async ({ page }, target: number) => {
    const increment = page.getByTestId("lobby-matches-per-player-increment").filter({ visible: true });
    const value = page.getByTestId("lobby-matches-per-player-value").filter({ visible: true });
    await expect(increment).toBeVisible({ timeout: 10_000 });

    const current = Number((await value.textContent()) ?? "0");
    for (let step = current; step < target; step += 1) {
      await increment.click();
      // Each click round-trips through the mocked set_room_assignment_settings
      // RPC and the next get_room_snapshot poll before the displayed value updates.
      await expect(value).toHaveText(String(step + 1), { timeout: 10_000 });
    }
  },
);

When(
  "the host switches the assignment mode to {word}",
  async ({ page }, mode: string) => {
    const button = page.getByTestId(`lobby-assignment-mode-${mode}`).filter({ visible: true });
    await expect(button).toBeVisible({ timeout: 10_000 });
    await button.click();
  },
);

When(
  "the host attempts to switch the assignment mode to {word}",
  async ({ page }, mode: string) => {
    const button = page.getByTestId(`lobby-assignment-mode-${mode}`).filter({ visible: true });
    await expect(button).toBeVisible({ timeout: 10_000 });
    await button.click();
  },
);

When(
  "the host allocates the second added match to themselves",
  async ({ page }) => {
    await page.getByTestId(`lobby-assignment-player-${HOST_ROOM_PARTICIPANT_ID}`).filter({ visible: true }).getByRole("button").click();
    const allocateButton = page.getByTestId(
      `lobby-allocate-${HOST_ROOM_PARTICIPANT_ID}-match-2`,
    ).filter({ visible: true });
    await expect(allocateButton).toBeVisible({ timeout: 10_000 });
    await allocateButton.click();
  },
);

When("the host declines the mode-switch confirmation", async ({ page }) => {
  await page
    .getByTestId("lobby-assignment-mode-confirm").filter({ visible: true })
    .getByText("Cancel")
    .click();
});

Then("the host sees a mode-switch confirmation dialog", async ({ page }) => {
  await expect(page.getByTestId("lobby-assignment-mode-confirm").filter({ visible: true })).toBeVisible({
    timeout: 10_000,
  });
});

Then("the assignment mode remains host-assigned", async ({ page }) => {
  await expect(page.getByTestId("lobby-assignment-mode-confirm").filter({ visible: true })).toHaveCount(
    0,
  );
  await expect(
    page.getByTestId("lobby-assignment-mode-host-assigned").filter({ visible: true }),
  ).toBeVisible({ timeout: 10_000 });
});

Then(
  "the host is redirected to the active gameplay dashboard",
  async ({ page }) => {
    await page.waitForURL(/\/gameProgress/, { timeout: 10_000 });
  },
);

Then(
  "the host sees a hard-floor shortfall warning and the Start Game button is disabled",
  async ({ page }) => {
    const warning = page.getByTestId("lobby-start-game-hard-floor-warning");
    await expect(warning).toBeVisible({ timeout: 10_000 });
    await expectAriaDisabled(page.getByTestId("lobby-start-game"));
  },
);

// ---------------------------------------------------------------------------
// Player-picked mode (#185). This suite runs one page per scenario and models
// other participants as mock state, so the "second picker" is injected into the
// polled snapshot rather than driven from a second browser context.
// ---------------------------------------------------------------------------

Given("the room has a second registered member", async () => {
  setHostRoomSnapshotParticipants([
    {
      id: SECOND_MEMBER_ID,
      displayName: "Second Picker",
      membershipType: "registered",
      sessionRole: "member",
    },
  ]);
});

Then("the host sees their own pick panel", async ({ page }) => {
  const panel = page.getByTestId("lobby-player-pick-panel").filter({ visible: true });
  await panel.scrollIntoViewIfNeeded();
  await expect(panel).toBeVisible({ timeout: 10_000 });
});

Then(
  `the host's pick progress reads {string}`,
  async ({ page }, expected: string) => {
    await expect(page.getByTestId("lobby-player-pick-panel-count").filter({ visible: true })).toHaveText(
      expected,
      { timeout: 10_000 },
    );
  },
);

When(
  "the host picks the second added match for themselves",
  async ({ page }) => {
    const option = page.getByTestId("lobby-player-pick-panel-option-match-2").filter({ visible: true });
    await option.scrollIntoViewIfNeeded();
    await option.click();
  },
);

Then(
  "the second member's pick progress is visible in the roster",
  async ({ page }) => {
    // Another participant's progress arrives on the next snapshot poll, which is
    // exactly what FR-042 promises -- and why the assertion waits rather than
    // expecting it synchronously.
    setMockParticipantPicks(SECOND_MEMBER_ID, ["match-2"]);

    const progress = page.getByTestId(
      `lobby-pick-progress-${SECOND_MEMBER_ID}`,
    ).filter({ visible: true });
    await progress.scrollIntoViewIfNeeded();
    // Asserted on the count rather than the full label, so the separator glyph
    // is not part of the contract.
    await expect(progress).toContainText("1/1 picked", { timeout: 10_000 });
  },
);

Then("the settled assignments include the host's own pick", async () => {
  const picked = getMockHostPicks();
  const settled = getMockAssignments()
    .filter(
      (assignment) => assignment.participantId === HOST_ROOM_PARTICIPANT_ID,
    )
    .map((assignment) => assignment.matchId);

  expect(picked.length).toBeGreaterThan(0);
  picked.forEach((matchId) => expect(settled).toContain(matchId));
});
