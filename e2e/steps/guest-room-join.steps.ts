import { expect } from "@playwright/test";
import type { Page, Route } from "@playwright/test";
import { createBdd } from "playwright-bdd";

import { createGuestRoomHostFixture } from "../fixtures";
import { roomSnapshotToGameState } from "../../features/rooms/roomSnapshotAdapter";
import {
  GUEST_ROOM_SESSION_GRANT_STORAGE_KEY,
  HOST_ROOM_PARTICIPANT_ID,
  HOST_ROOM_SESSION_ID,
  buildGuestRoomSessionGrantFromFixture,
  expireMockGuestGrant,
  expireMockRoomRosterParticipant,
  getLastMockGuestRoomSnapshot,
  getLastMockHostRoomSnapshot,
  getGuestRoomJoinRpcLastRequest,
  getMockGuestRoomSnapshotResponseCount,
  getMockHostRoomSnapshotResponseCount,
  getMockGuestRoomPicks,
  mockHostRoomServices,
  mockGuestRoomRpcServices,
  seedHostRoomAuthSession,
  setHostRoomSnapshotParticipants,
  transitionMockGuestRoomToState,
  waitForBrowserFlowReady,
} from "./browser-flow.helpers";

const { Given, When, Then } = createBdd();
const failedGuestCrest = "https://crests.example.test/guest-broken.png";

Given(/^a guest layout fixture at (\d+) pixels in "(light|dark)" theme(?: with (\d+) additional matches per player)?$/, async ({ page }, width: string, theme: string, target: string | null) => {
  await page.setViewportSize({ width: Number(width), height: 900 });
  await page.addInitScript((chosenTheme) => {
    localStorage.setItem("dong-storage", JSON.stringify({ state: { theme: chosenTheme }, version: 0 }));
  }, theme);
  const fixture = createGuestRoomHostFixture();
  await page.route(failedGuestCrest, (route) => route.abort());
  await mockGuestRoomRpcServices(page, createGuestRoomHostFixture({
    assignmentMode: "player_picked", matchesPerPlayer: target === null ? 4 : Number(target),
    participants: fixture.participants.map((participant) => ({ ...participant,
      displayName: `${participant.displayName} with a deliberately long display name` })),
    matches: [...fixture.matches, ...Array.from({ length: 12 }, (_, i) => ({
      ...fixture.matches[0], id: `layout-${i}`, sourceMatchId: `layout-${i}`,
      homeTeamName: i === 0 ? "Club Atlético Independiente" : "Wolverhampton Wanderers",
      awayTeamName: i === 0 ? "San Lorenzo de Almagro" : "Brighton & Hove Albion",
      ...(i === 0 ? { homeTeamDetails: {
        name: "Club Atlético Independiente", shortName: null, sourceTeamId: null, logoUrl: failedGuestCrest,
      } } : {}),
    }))],
  }));
});

Then("both guest tabs fit the viewport and support keyboard navigation", async ({ page, $testInfo }) => {
  await expect(page.getByLabel("Room Code", { exact: true })).toBeHidden();
  const matches = page.getByRole("tab", { name: "Matches", exact: true });
  const room = page.getByRole("tab", { name: /^Room/ });
  await expect(page.getByTestId("guest-player-pick-panel-option-layout-11")).toBeAttached();
  await expect(page.getByTestId("guest-player-pick-panel-option-match-1")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Common match" })).toBeVisible();
  await expect(page.getByRole("tabpanel", { name: "Matches" }).getByText("Arsenal vs Chelsea", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Additional matches, 0 of 4 additional matches" })).toBeVisible();
  const fallbackPick = page.getByTestId("guest-player-pick-panel-option-layout-0");
  await expect(fallbackPick).toHaveAccessibleName("Club Atlético Independiente versus San Lorenzo de Almagro");
  await expect(fallbackPick.getByText("Club Atlético Independiente", { exact: true })).toBeVisible();
  await expect(fallbackPick.getByText("San Lorenzo de Almagro", { exact: true })).toBeVisible();
  await expect(fallbackPick.getByTestId("team-crest-fallback")).toHaveText(["CA", "SL"]);
  const bundledPick = page.getByTestId("guest-player-pick-panel-option-layout-1");
  await expect.poll(() => bundledPick.locator("img").evaluateAll((images: HTMLImageElement[]) =>
    images.filter(image => image.naturalWidth > 0).length,
  )).toBe(2);
  for (const crest of await fallbackPick.getByTestId("team-crest").or(bundledPick.getByTestId("team-crest")).all()) {
    const bounds = await crest.boundingBox();
    expect(bounds?.width).toBe(30);
    expect(bounds?.height).toBe(30);
  }
  await fallbackPick.click();
  await expect(page.getByTestId("guest-player-pick-panel-count")).toHaveText("1/4");
  await expect(page.getByRole("status", { name: "1 of 4 additional matches", exact: true })).toBeVisible();
  await expect(page.getByText("3 additional matches left to choose.", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Clear picks" })).toBeEnabled();
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: $testInfo.outputPath("guest-matches.png") });
  await matches.focus();
  await page.keyboard.press("ArrowRight");
  await expect(room).toBeFocused();
  await expect(room).toHaveAttribute("aria-selected", "true");
  const roomPanel = page.getByRole("tabpanel", { name: /^Room/ });
  const commonMatch = roomPanel.getByRole("region", { name: "Common match" });
  const players = roomPanel.getByRole("region", { name: "Players" });
  await expect(commonMatch.getByText("Arsenal vs Chelsea", { exact: true })).toBeVisible();
  await expect(commonMatch.getByText("Common match counts separately.")).toBeVisible();
  await expect(players.getByText("Casey", { exact: true })).toBeVisible();
  await expect(players.getByText("Host Owner with a deliberately long display name", { exact: true })).toBeVisible();
  await expect(roomPanel.getByText("Guest access is temporary and only applies to this room on this device.")).toBeVisible();
  const countHeading = players.getByText("Additional matches", { exact: true });
  await expect(countHeading).toHaveCount(1);
  const counts = players.getByRole("status");
  await expect(counts).toHaveText(["0/4", "0/4", "1/4"]);
  const headingBounds = (await countHeading.boundingBox())!;
  for (const count of await counts.all()) {
    const bounds = (await count.boundingBox())!;
    expect(Math.abs(bounds.x + bounds.width - headingBounds.x - headingBounds.width)).toBeLessThan(1);
  }
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: $testInfo.outputPath("guest-room.png") });
  await page.keyboard.press("Home");
  await expect(matches).toHaveAttribute("aria-selected", "true");
  await expect(page.getByTestId("guest-player-pick-panel-count")).toHaveText("1/4");
  await page.getByRole("button", { name: "Home", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("button", { name: "Continue Game" })).toBeVisible();
  await page.getByRole("button", { name: "Continue Game" }).click();
  await expect(page).toHaveURL(/\/guestRoom/);
  await expect(page.getByTestId("guest-player-pick-panel-count")).toHaveText("1/4");
  for (const index of [1, 2, 3]) {
    await page.getByTestId(`guest-player-pick-panel-option-layout-${index}`).click();
  }
  await expect(page.getByRole("status", { name: "4 of 4 additional matches", exact: true })).toHaveText("4/4");
  await expect(page.getByText("All additional matches chosen. Select a pick to change it.")).toBeVisible();
});

Then("the guest sees the common match separately from the zero additional picks", async ({ page }) => {
  const count = page.getByTestId("guest-player-pick-panel-count");
  await expect(count).toHaveText("0/0");
  await expect(count).toHaveAttribute("aria-label", "0 of 0 additional matches");
  await expect(page.getByRole("heading", { name: "Common match" })).toBeVisible();
  await expect(page.getByRole("tabpanel", { name: "Matches" }).getByText("Arsenal vs Chelsea", { exact: true })).toBeVisible();
  await expect(page.getByText("No additional picks needed.", { exact: true })).toBeVisible();
  await expect(page.getByTestId("guest-player-pick-panel-option-layout-0")).toBeDisabled();
  await expect(page.getByRole("button", { name: "Clear picks", exact: true })).toHaveCount(0);
  await page.getByRole("tab", { name: "Matches", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: /^Room/ })).toBeFocused();
  await expect(page.getByRole("tabpanel", { name: /^Room/ }).getByText("Common match", { exact: true })).toBeVisible();
  const players = page.getByRole("region", { name: "Players" });
  const progress = players.getByTestId("guest-pick-progress-guest-mocked-participant");
  await expect(progress).toHaveText("0/0");
  await expect(progress).toHaveAttribute("aria-label", "0 of 0 additional matches");
  await expect(players.getByText("Additional matches", { exact: true })).toBeVisible();
});

Then(/^a delayed guest pick stays readable until it (succeeds|fails)$/, async ({ page, $testInfo }, outcome: string) => {
  const succeeds = outcome === "succeeds";
  const panel = page.getByTestId("guest-player-pick-panel");
  const count = panel.getByTestId("guest-player-pick-panel-count");
  const pending = panel.getByTestId(`guest-player-pick-panel-option-layout-${succeeds ? 0 : 1}`);
  const unrelated = panel.getByTestId("guest-player-pick-panel-option-layout-2");
  const saving = panel.getByText("Saving…", { exact: true });
  const endpoint = "**/functions/v1/guest-room-access";
  let releaseResponse = () => {};
  const responseGate = new Promise<void>(resolve => { releaseResponse = resolve; });
  const handlePick = async (route: Route) => {
    if (route.request().method() !== "POST" || route.request().postDataJSON().operation !== "set_my_room_picks_as_guest") {
      await route.fallback();
      return;
    }
    await responseGate;
    if (succeeds) await route.fallback();
    else await route.fulfill({ json: { ok: false, code: "unknown_error" } });
  };
  await page.route(endpoint, handlePick);
  try {
    await pending.scrollIntoViewIfNeeded();
    const box = (await pending.boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.width).toBeGreaterThanOrEqual(44);
    if (succeeds) {
      await pending.focus();
      await expect(pending).toBeFocused();
      await page.keyboard.press("Space");
    } else {
      const touch = await page.context().newCDPSession(page);
      try {
        await touch.send("Input.dispatchTouchEvent", {
          type: "touchStart", touchPoints: [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }],
        });
        await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      } finally {
        await touch.detach();
      }
    }
    await expect(saving).toBeVisible();
    await expect(count).toHaveText(succeeds ? "1/4" : "2/4");
    await expect(pending).toHaveAttribute("aria-busy", "true");
    await expect(unrelated).not.toHaveAttribute("aria-busy", "true");
    const pendingTeams = succeeds
      ? ["Club Atlético Independiente", "San Lorenzo de Almagro"]
      : ["Wolverhampton Wanderers", "Brighton & Hove Albion"];
    for (const [card, [home, away]] of [
      [pending, pendingTeams],
      [unrelated, ["Wolverhampton Wanderers", "Brighton & Hove Albion"]],
    ] as const) {
      await expect(card).toBeDisabled();
      await expect(card).toHaveCSS("opacity", "1");
      await expect(card).toHaveAccessibleName(`${home} versus ${away}`);
      await expect(card.getByText(home, { exact: true })).toBeVisible();
      await expect(card.getByText(away, { exact: true })).toBeVisible();
    }
    await expect(panel.getByRole("button", { name: "Clear picks" })).toBeDisabled();
    expect(Math.abs((await count.boundingBox())!.y - (await saving.boundingBox())!.y)).toBeLessThan(16);
    const screenshot = $testInfo.outputPath(`pending-pick-${outcome}.png`);
    await panel.screenshot({ path: screenshot });
    await $testInfo.attach(`pending-pick-${outcome}`, { path: screenshot, contentType: "image/png" });
  } finally {
    releaseResponse();
    await page.unroute(endpoint, handlePick);
  }
  await expect(saving).toBeHidden();
  await expect(pending).not.toHaveAttribute("aria-busy", "true");
  await expect(pending).toBeEnabled();
  await expect(count).toHaveText("1/4");
  if (succeeds) await expect(pending).toBeChecked();
  else {
    await expect(pending).not.toBeChecked();
    await expect(page.locator("#guest-join-error")).toBeVisible();
  }
  expect(getMockGuestRoomPicks()).toHaveLength(1);
});
const EXPIRED_GUEST_PARTICIPANT_ID = "expired-guest-participant";
let activeRosterHostPage: Page | null = null;

Given(
  "the guest room app is running on web",
  async ({ page, baseURL, $testInfo }) => {
    $testInfo.setTimeout(Math.max($testInfo.timeout, 90_000));

    await page.addInitScript(() => {
      globalThis.localStorage.setItem("hasLaunched", "true");
    });

    await page.goto(baseURL ?? "http://localhost:8081", {
      waitUntil: "commit",
      timeout: 60_000,
    });

    await waitForBrowserFlowReady(page, ["Start New Game", "Continue Game", "Matches", "Renewing guest access", "Departure pending"]);
  },
);

Given(
  "the guest room join screen is running on web",
  async ({ page, baseURL, $testInfo }) => {
    $testInfo.setTimeout(Math.max($testInfo.timeout, 90_000));

    await page.addInitScript(() => {
      globalThis.localStorage.setItem("hasLaunched", "true");
    });

    await page.goto(`${baseURL ?? "http://localhost:8081"}/joinRoom`, {
      waitUntil: "commit",
      timeout: 60_000,
    });
  },
);

Given("the guest room service is mocked", async ({ page }) => {
  activeRosterHostPage = null;
  await mockGuestRoomRpcServices(page);
});

Given(
  "the guest room service includes a retained expired guest",
  async ({ page }) => {
    activeRosterHostPage = null;
    await mockGuestRoomRpcServices(
      page,
      createGuestRoomHostFixture({
        sessionId: HOST_ROOM_SESSION_ID,
        participants: [
          {
            id: HOST_ROOM_PARTICIPANT_ID,
            displayName: "Alice Host",
            membershipType: "registered",
            sessionRole: "owner",
            currentDrinkTotal: 0,
          },
          {
            id: EXPIRED_GUEST_PARTICIPANT_ID,
            displayName: "Expired Guest",
            membershipType: "guest",
            sessionRole: "member",
            currentDrinkTotal: 0,
          },
        ],
      }),
    );
  },
);

When(
  "the host opens the same room in another browser tab",
  async ({ context, baseURL }) => {
    activeRosterHostPage = await context.newPage();
    await seedHostRoomAuthSession(activeRosterHostPage);
    await mockHostRoomServices(activeRosterHostPage, {
      activeMembership: { participantId: HOST_ROOM_PARTICIPANT_ID, role: "owner" },
    });
    setHostRoomSnapshotParticipants([
      {
        id: "guest-mocked-participant",
        displayName: "Casey",
        membershipType: "guest",
        sessionRole: "member",
      },
      {
        id: EXPIRED_GUEST_PARTICIPANT_ID,
        displayName: "Expired Guest",
        membershipType: "guest",
        sessionRole: "member",
      },
    ]);

    await activeRosterHostPage.goto(
      `${baseURL ?? "http://localhost:8081"}/lobby/${HOST_ROOM_SESSION_ID}?participantId=${HOST_ROOM_PARTICIPANT_ID}`,
      { waitUntil: "commit", timeout: 60_000 },
    );
    await expect(
      activeRosterHostPage.getByText("Expired Guest", { exact: true }),
    ).toBeVisible({ timeout: 15_000 });
  },
);

Then("both live rosters should list the expired guest", async ({ page }) => {
  await page.getByRole("tab", { name: /^Room/ }).click();
  if (!activeRosterHostPage) {
    throw new Error("The host roster page was not opened for this scenario.");
  }
  await expect(
    activeRosterHostPage.getByText("Expired Guest", { exact: true }),
  ).toBeVisible();
  await expect(page.getByText("Expired Guest", { exact: true })).toBeVisible();
});

When("the expired guest is removed from the active roster", async () => {
  expireMockRoomRosterParticipant(EXPIRED_GUEST_PARTICIPANT_ID);
});

Then(
  "both refreshed rosters hide the guest but keep its game projection",
  async ({ page }) => {
    if (!activeRosterHostPage) {
      throw new Error("The host roster page was not opened for this scenario.");
    }

    const previousGuestResponses = getMockGuestRoomSnapshotResponseCount();
    const previousHostResponses = getMockHostRoomSnapshotResponseCount();
    await expect
      .poll(() => getMockGuestRoomSnapshotResponseCount(), { timeout: 15_000 })
      .toBeGreaterThan(previousGuestResponses);
    await expect
      .poll(() => getMockHostRoomSnapshotResponseCount(), { timeout: 15_000 })
      .toBeGreaterThan(previousHostResponses);

    await expect(
      activeRosterHostPage.getByText("Expired Guest", { exact: true }),
    ).toHaveCount(0);
    await expect(page.getByText("Expired Guest", { exact: true })).toHaveCount(
      0,
    );

    const hostSnapshot = getLastMockHostRoomSnapshot();
    const guestSnapshot = getLastMockGuestRoomSnapshot();
    expect(
      hostSnapshot?.participants.some(
        (participant) => participant.id === EXPIRED_GUEST_PARTICIPANT_ID,
      ),
    ).toBe(true);
    expect(
      hostSnapshot?.activeRoster?.some(
        (participant) => participant.id === EXPIRED_GUEST_PARTICIPANT_ID,
      ),
    ).toBe(false);
    expect(
      guestSnapshot?.participants.some(
        (participant) => participant.id === EXPIRED_GUEST_PARTICIPANT_ID,
      ),
    ).toBe(true);
    expect(
      guestSnapshot?.activeRoster?.some(
        (participant) => participant.id === EXPIRED_GUEST_PARTICIPANT_ID,
      ),
    ).toBe(false);

    if (!hostSnapshot || !guestSnapshot) {
      throw new Error("Both refreshed room snapshots are required.");
    }
    expect(
      roomSnapshotToGameState(hostSnapshot).players.map(
        (player) => player.name,
      ),
    ).toContain("Expired Guest");
    expect(
      roomSnapshotToGameState(guestSnapshot).players.map(
        (player) => player.name,
      ),
    ).toContain("Expired Guest");
  },
);

Given(
  "the guest room service is mocked with a near-expiring grant",
  async ({ page }) => {
    await mockGuestRoomRpcServices(page, createGuestRoomHostFixture(), {
      grantExpiresAt: new Date(Date.now() + 5 * 60_000).toISOString(),
    });
  },
);

Given(
  "a guest room session grant is preloaded for the mocked room",
  async ({ page }) => {
    const fixture = createGuestRoomHostFixture();
    const sessionGrant = buildGuestRoomSessionGrantFromFixture({
      fixture,
      guestName: fixture.defaultGuestName,
      guestToken: "restored-guest-token",
    });

    await page.addInitScript(
      ({ storageKey, grant }) => {
        globalThis.localStorage.setItem(storageKey, JSON.stringify(grant));
      },
      {
        storageKey: GUEST_ROOM_SESSION_GRANT_STORAGE_KEY,
        grant: sessionGrant,
      },
    );
  },
);

Given(
  "a near-expiring protected guest grant is preloaded",
  async ({ page }) => {
    const fixture = createGuestRoomHostFixture();
    const grant = buildGuestRoomSessionGrantFromFixture({
      fixture,
      guestName: fixture.defaultGuestName,
      guestToken: "near-expiry-test-token",
    });
    await page.addInitScript(
      (record) => {
        globalThis.sessionStorage.setItem(
          "dong.guest-credential.v1",
          JSON.stringify(record),
        );
      },
      {
        kind: "joined",
        token: grant.guestToken,
        participantId: grant.participantId,
        sessionId: grant.sessionId,
        joinCode: grant.joinCode,
        displayName: grant.displayName,
        grantExpiresAt: new Date(Date.now() + 5 * 60_000).toISOString(),
      },
    );
  },
);

When("the user opens the guest join flow", async ({ page }) => {
  await page.getByTestId("home-start-game-button").click();
  await page.getByRole("button", { name: "Join a room", exact: true }).click();
});

When(
  "the guest joins the mocked room as {string}",
  async ({ page }, guestName: string) => {
    await page.getByLabel("Room Code", { exact: true }).fill("ROOM42");
    await page.getByLabel("Guest Name", { exact: true }).fill(guestName);
    await page.getByText("Join Room", { exact: true }).click();
  },
);

When("the mocked host starts gameplay", async ({ page: _page }) => {
  transitionMockGuestRoomToState("in_progress");
});

When("the guest attempts an unknown room", async ({ page }) => {
  await page.getByLabel("Room Code", { exact: true }).fill("NOCODE");
  await page.getByLabel("Guest Name", { exact: true }).fill("Casey");
  await page.getByText("Join Room", { exact: true }).click();
});

Then(
  "only generic room-unavailable feedback should be visible",
  async ({ page }) => {
    await expect(
      page.locator("#guest-join-error"),
    ).toBeVisible();
    const safe = await page.evaluate(() => {
      const visible = document.body.innerText;
      const raw = globalThis.sessionStorage.getItem("dong.guest-credential.v1");
      const token = raw
        ? (JSON.parse(raw) as { token?: string }).token
        : undefined;
      return (
        !visible.includes("NOCODE") && (!token || !visible.includes(token))
      );
    });
    expect(safe).toBe(true);
  },
);

Then(
  "the guest credential should not appear in the URL, local storage, or visible page",
  async ({ page }) => {
    await expect
      .poll(() =>
        page.evaluate(() => {
          const raw = globalThis.sessionStorage.getItem(
            "dong.guest-credential.v1",
          );
          if (!raw) return false;
          const token = (JSON.parse(raw) as { token?: string }).token;
          if (!token) return false;
          return (
            !globalThis.location.href.includes(token) &&
            !Object.keys(globalThis.localStorage).some((key) =>
              globalThis.localStorage.getItem(key)?.includes(token),
            ) &&
            !document.body.innerText.includes(token)
          );
        }),
      )
      .toBe(true);
  },
);

When("the mocked host completes the room", async ({ page: _page }) => {
  transitionMockGuestRoomToState("completed");
});

When("the mocked host closes the room", async ({ page: _page }) => {
  transitionMockGuestRoomToState("closed");
});

When("the guest grant expires on the server", async ({ page: _page }) => {
  expireMockGuestGrant();
});

When("the guest leaves the joined room", async ({ page }) => {
  await page.getByRole("button", { name: "Leave room", exact: true }).click();
  await page.getByRole("button", { name: "Leave room", exact: true }).last().click();
});

Then("a replacement guest credential should be confirmed", async ({ page }) => {
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const raw = globalThis.sessionStorage.getItem(
            "dong.guest-credential.v1",
          );
          if (!raw) return false;
          try {
            const record = JSON.parse(raw) as { kind?: string; token?: string };
            return (
              record.kind === "joined" &&
              record.token !== "near-expiry-test-token"
            );
          } catch {
            return false;
          }
        }),
      { timeout: 15_000 },
    )
    .toBe(true);
});

Then("confirmed guest departure should be visible", async ({ page }) => {
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("button", { name: "Start New Game", exact: true })).toBeVisible();
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          globalThis.sessionStorage.getItem("dong.guest-credential.v1") ===
          null,
      ),
    )
    .toBe(true);
});

Then("the guest should see final-only results", async ({ page }) => {
  await expect(
    page.getByText("Final results only.", { exact: false }),
  ).toBeVisible({ timeout: 10_000 });
});

Then("the guest should lose closed-room access", async ({ page }) => {
  await expect(
    page.locator("#guest-join-error"),
  ).toBeVisible({ timeout: 10_000 });
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          globalThis.sessionStorage.getItem("dong.guest-credential.v1") ===
          null,
      ),
    )
    .toBe(true);
});

Then(
  "the guest bearer should be stored only in the browser session",
  async ({ page }) => {
    await expect
      .poll(() =>
        page.evaluate(() => {
          const raw = globalThis.sessionStorage.getItem(
            "dong.guest-credential.v1",
          );
          if (!raw) return null;
          try {
            return (JSON.parse(raw) as { kind?: string }).kind ?? null;
          } catch {
            return "invalid";
          }
        }),
      )
      .toBe("joined");
    await expect
      .poll(() =>
        page.evaluate(
          () =>
            globalThis.localStorage.getItem("dong:guest-room-session-grant") ===
            null,
        ),
      )
      .toBe(true);
  },
);

Then("the legacy guest key should be removed", async ({ page }) => {
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          globalThis.localStorage.getItem("dong:guest-room-session-grant") ===
          null,
      ),
    )
    .toBe(true);
});

When("the guest reloads the same browser tab", async ({ page }) => {
  await page.reload({ waitUntil: "commit" });
  await waitForBrowserFlowReady(page, ["Start New Game", "Continue Game", "Matches", "Renewing guest access", "Departure pending"]);
});

Then(
  "a new browser tab should not inherit the guest bearer",
  async ({ context, page }) => {
    const secondTab = await context.newPage();
    try {
      await secondTab.goto(page.url(), { waitUntil: "commit" });
      await expect
        .poll(() =>
          secondTab.evaluate(
            () =>
              globalThis.sessionStorage.getItem("dong.guest-credential.v1") ===
              null,
          ),
        )
        .toBe(true);
    } finally {
      await secondTab.close();
    }
  },
);

Then("the guest lobby summary should be visible", async ({ page }) => {
  await expect(page).toHaveURL(/\/guestRoom/);
  await expect(page.getByRole("tab", { name: "Matches", exact: true })).toBeVisible();
  await expect(page.getByRole("tab", { name: /^Room/ })).toBeVisible();
});

Then(
  "the guest room join request should include the room code {string}",
  async ({ page: _page }, joinCode: string) => {
    expect(getGuestRoomJoinRpcLastRequest()?.join_code).toBe(joinCode);
  },
);

Then(
  "the guest room join request should include the guest token",
  async ({ page: _page }) => {
    expect(getGuestRoomJoinRpcLastRequest()?.guest_token).toMatch(/\S+/);
  },
);

Then(
  "the guest lobby should list the guest participant {string}",
  async ({ page }, guestName: string) => {
    await page.getByRole("tab", { name: /^Room/ }).click();
    await expect(page.getByText(guestName, { exact: true })).toBeVisible();
    await page.getByRole("tab", { name: "Matches", exact: true }).click();
  },
);

Then(
  "the guest lobby should explain the temporary guest access for room {string}",
  async ({ page }, roomCode: string) => {
    await expect(page.getByRole("heading", { name: `Room ${roomCode}` })).toBeVisible();
    await page.getByRole("tab", { name: /^Room/ }).click();
    await expect(page.getByText("Guest access is temporary and only applies to this room on this device.")).toBeVisible();
    await page.getByRole("tab", { name: "Matches", exact: true }).click();
  },
);

Then(
  "the guest lobby should show the room state {string}",
  async ({ page }, roomState: string) => {
    await expect(
      page.getByText(`Current state: ${roomState}`, { exact: true }),
    ).toBeVisible({ timeout: 10_000 });
  },
);

Then("the guest is taken into the active game", async ({ page }) => {
  // FR-012 applies to guests too. This used to assert the guest simply *saw*
  // the started state and stayed put — which was the bug, not the contract.
  await page.waitForURL(/\/gameProgress/, { timeout: 15_000 });
  // The guest card must not be left painted over the game behind it.
  await expect(page.getByText("Guest Room", { exact: true })).toHaveCount(0);
});

// ---------------------------------------------------------------------------
// Player-picked mode on the guest surface (#185). Before this feature a guest's
// room view was read-only, so these are its first interactive steps.
// ---------------------------------------------------------------------------

/** match-1 stays the Common Match, so the pickable pool is match-2..match-4. */
const PICKABLE_MATCH_IDS = ["match-2", "match-3", "match-4"] as const;

Given(
  "the guest room service is mocked in player-picked mode",
  async ({ page }) => {
    const baseFixture = createGuestRoomHostFixture();

    await mockGuestRoomRpcServices(
      page,
      createGuestRoomHostFixture({
        assignmentMode: "player_picked",
        matchesPerPlayer: 2,
        matches: [
          ...baseFixture.matches,
          ...PICKABLE_MATCH_IDS.map((id, index) => ({
            id,
            sourceProvider: "espn",
            sourceMatchId: `espn-${id}`,
            homeTeamName: ["Liverpool", "Leeds", "Brighton"][index],
            awayTeamName: ["Everton", "Villa", "Wolves"][index],
            kickoffAt: "2026-05-15T18:00:00.000Z",
            homeScore: 0,
            awayScore: 0,
          })),
        ],
      }),
    );
  },
);

Then("the guest should see their own pick panel", async ({ page }) => {
  const panel = page.getByTestId("guest-player-pick-panel");
  await panel.scrollIntoViewIfNeeded();
  await expect(panel).toBeVisible({ timeout: 10_000 });
});

Then("the guest should not see a pick panel", async ({ page }) => {
  await expect(page.getByTestId("guest-player-pick-panel")).toHaveCount(0);
});

Then(
  `the guest's pick progress should read {string}`,
  async ({ page }, expected: string) => {
    await expect(page.getByTestId("guest-player-pick-panel-count")).toHaveText(
      expected,
      { timeout: 10_000 },
    );
  },
);

const tapGuestPick = async (
  page: import("@playwright/test").Page,
  matchId: string,
) => {
  const option = page.getByTestId(`guest-player-pick-panel-option-${matchId}`);
  await option.scrollIntoViewIfNeeded();
  await option.click();
};

When("the guest picks the first match in the pool", async ({ page }) => {
  await tapGuestPick(page, PICKABLE_MATCH_IDS[0]);
});

When("the guest picks the second match in the pool", async ({ page }) => {
  await tapGuestPick(page, PICKABLE_MATCH_IDS[1]);
});

When("the guest releases their first pick", async ({ page }) => {
  // Releasing is the same tap: picks are replace-all, so the panel resubmits its
  // set without this match (FR-040).
  await tapGuestPick(page, PICKABLE_MATCH_IDS[0]);
});

Then(
  "the remaining matches in the pool should be unpickable",
  async ({ page }) => {
    // At the cap the unpicked options go inert while the picked ones stay
    // tappable, so a guest can always release one to make room.
    //
    // Asserted via aria-disabled rather than toBeDisabled(): these options render
    // as plain views on web, and Playwright's disabled check only applies to
    // native form controls and ARIA-roled elements.
    await expect(
      page.getByTestId(
        `guest-player-pick-panel-option-${PICKABLE_MATCH_IDS[2]}`,
      ),
    ).toHaveAttribute("aria-disabled", "true");

    // The picked ones must NOT be inert, or a guest at the cap would be stuck.
    await expect(
      page.getByTestId(
        `guest-player-pick-panel-option-${PICKABLE_MATCH_IDS[0]}`,
      ),
    ).not.toHaveAttribute("aria-disabled", "true");
  },
);

Then(
  "the stored guest picks should contain exactly one match",
  async ({ page: _page }) => {
    expect(getMockGuestRoomPicks()).toHaveLength(1);
  },
);

When("the guest opens the Room tab", async ({ page }) => {
  await page.getByRole("tab", { name: /^Room/ }).click();
  await expect(page).toHaveURL(/tab=room/);
});
Then("the Room tab shows the guest pick progress", async ({ page }) => {
  await expect(page.getByRole("tabpanel", { name: /^Room/ }).getByText("Common match", { exact: true })).toBeVisible();
  const players = page.getByRole("region", { name: "Players" });
  await expect(players.getByText("Casey", { exact: true })).toBeVisible();
  const progress = players.getByTestId("guest-pick-progress-guest-mocked-participant");
  await expect(progress).toHaveText("1/2");
  await expect(players.getByText("Additional matches", { exact: true })).toBeVisible();
});
When("the guest returns to the Matches tab", async ({ page }) => {
  await page.getByRole("tab", { name: "Matches", exact: true }).click();
  await expect(page).toHaveURL(/tab=matches/);
});
When("the guest clears all picks", async ({ page }) => {
  await page.getByRole("button", { name: "Clear picks", exact: true }).click();
  await expect(page.getByTestId("guest-player-pick-panel-count")).toHaveText("0/2");
  await expect.poll(() => getMockGuestRoomPicks().length).toBe(0);
  await expect(page.getByRole("button", { name: "Clear picks", exact: true })).toHaveCount(0);
});
