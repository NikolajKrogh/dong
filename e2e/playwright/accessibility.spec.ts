import { expect, test, type Page, type TestInfo } from "@playwright/test";
import axe from "axe-core";
import { normalizeEspnScoreboard } from "../../supabase/functions/_shared/football-matches/espnMatchNormalizer";
import { liveBoard } from "../../__tests__/fixtures/matchCatalog/scoreboards";
import { mockTeamDataCatalogue } from "../steps/browser-flow.helpers";

const routes = [
  ["/", "Start New Game"], ["/userPreferences", "Preferences"],
  ["/userPreferences/appearance", "Appearance"], ["/history", "History"],
  ["/setupGame", "Next"], ["/auth", "Sign in"],
] as const;

for (const theme of ["light", "dark"] as const) {
  test(`${theme} task page headers support keyboard Back`, async ({ page }) => {
    await page.addInitScript(theme => {
      localStorage.setItem("hasLaunched", "true");
      localStorage.setItem("dong-storage", JSON.stringify({ state: { theme }, version: 0 }));
    }, theme);
    await mockTeamDataCatalogue(page);

    await page.goto("/history");
    const back = page.getByRole("button", { name: "Back", exact: true });
    const historyGap = await expectTaskHeader(page, "History");
    await page.keyboard.press("Tab");
    await expect(back).toBeFocused();
    await expect(back).toHaveCSS("outline-width", "2px");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/$/);

    await page.getByRole("link", { name: "Settings", exact: true }).click();
    expect(await expectTaskHeader(page, "Settings")).toBeCloseTo(historyGap);
    await page.getByRole("button", { name: "Sign in or create account", exact: true }).click();
    expect(await expectTaskHeader(page, "Sign in or create account")).toBeCloseTo(historyGap);
    await expect(page.getByText("Sign in", { exact: true })).toBeVisible();
    await expect(page.getByText("Create account", { exact: true })).toBeVisible();

    if (page.viewportSize()!.width < 500) {
      await page.setViewportSize({ width: 280, height: 844 });
      await expectTaskHeader(page, "Sign in or create account");
      const heading = page.getByRole("heading", { level: 1, name: "Sign in or create account" });
      expect((await heading.boundingBox())!.height).toBeGreaterThan(24);
    }

    await back.press("Space");
    await expect(page).toHaveURL(/\/userPreferences$/);
    await back.press("Enter");
    await expect(page).toHaveURL(/\/$/);
  });
}

async function expectTaskHeader(page: Page, title: string) {
  const heading = page.getByRole("heading", { level: 1, name: title, exact: true });
  const back = page.getByRole("button", { name: "Back", exact: true });
  await expect(heading).toBeVisible();
  await expect(back).toBeVisible();
  const backBox = (await back.boundingBox())!;
  const headingBox = (await heading.boundingBox())!;
  expect(backBox.width).toBeGreaterThanOrEqual(44);
  expect(backBox.height).toBeGreaterThanOrEqual(44);
  expect(headingBox.x + headingBox.width).toBeLessThanOrEqual(page.viewportSize()!.width);
  const gap = headingBox.x - backBox.x - backBox.width;
  expect(gap).toBeGreaterThan(0);
  return gap;
}

for (const theme of ["light", "dark"] as const) {
  for (const [route, marker] of routes) {
    test(`${theme} ${route} has no WCAG A/AA violations`, async ({ page }, testInfo) => {
      await page.addInitScript(theme => {
        localStorage.setItem("hasLaunched", "true");
        localStorage.setItem("dong-storage", JSON.stringify({ state: { theme }, version: 0 }));
      }, theme);
      await mockTeamDataCatalogue(page);
      await page.goto(route);
      await expect(page.getByText(marker, { exact: true }).first()).toBeVisible();
      await auditAccessibility(page, testInfo);
    });
  }
}

async function auditAccessibility(page: Page, testInfo: TestInfo, selector = "body", name = "page") {
  await page.addScriptTag({ content: axe.source });
  const results = await page.evaluate(async selector => (window as unknown as Window & { axe: typeof axe }).axe.run(document.querySelector(selector)!, {
    runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] },
  }), selector);
  await testInfo.attach(`${name}-axe-results`, { body: JSON.stringify(results.violations), contentType: "application/json" });
  const screenshotPath = testInfo.outputPath(`${name}.png`);
  await page.screenshot({ path: screenshotPath, fullPage: true });
  await testInfo.attach(name, { path: screenshotPath, contentType: "image/png" });
  expect(results.violations.map(violation => ({ rule: violation.id, nodes: violation.nodes.map(node => ({ target: node.target, summary: node.failureSummary })) }))).toEqual([]);
}

for (const theme of ["light", "dark"] as const) {
  for (const width of [320, 1440]) {
    test(`${theme} History preview shows long names at ${width}px`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 900 });
      const homeTeam = "Manchester United";
      const awayTeam = "Wolverhampton Wanderers";
      const playerName = "Alexandria Johansdottir van der Westhuizen";
      const game = {
        id: "g1", date: "2026-10-29T10:00:00Z",
        matches: [{ id: "m1", homeTeam, awayTeam, homeGoals: 12, awayGoals: 3 }],
        players: [
          { id: "p1", name: playerName, drinksTaken: 1 },
          { id: "p2", name: "Morgan", drinksTaken: 2 },
        ],
        playerAssignments: { p1: ["m1"], p2: ["m1"] },
        commonMatchId: "m1", matchesPerPlayer: 1,
      };
      await page.addInitScript(state => {
        localStorage.setItem("hasLaunched", "true");
        localStorage.setItem("dong-storage", JSON.stringify({ state, version: 0 }));
      }, { theme, history: [game] });
      await mockTeamDataCatalogue(page);

      await page.goto("/history");
      const card = page.getByRole("button", { name: /View details/ });
      const preview = card.getByTestId("HistoryMatchCard-m1");
      await expect(preview).toBeVisible();
      for (const name of [homeTeam, awayTeam, playerName]) {
        await expect(card).toHaveAccessibleName(new RegExp(name, "i"));
        const label = card.getByText(name, { exact: true });
        const { lines, clipsText } = await label.evaluate(element => {
          const range = document.createRange();
          range.selectNodeContents(element);
          const cardBox = element.closest('[data-testid="HistoryGameItem-g1"]')!.getBoundingClientRect();
          return {
            lines: Array.from(range.getClientRects(), line => line.left >= cardBox.left && line.right <= cardBox.right),
            clipsText: getComputedStyle(element).overflow === "hidden",
          };
        });
        expect(lines.length).toBeGreaterThan(0);
        expect(!clipsText && lines.every(Boolean), `Full text fits for ${name}`).toBe(true);
        if (width === 320) expect(lines.length).toBeGreaterThan(1);
      }

      const score = preview.getByText("–", { exact: true });
      const [previewBox, scoreBox, homeScore, awayScore] = await Promise.all([
        preview.boundingBox(), score.boundingBox(),
        preview.getByText("12", { exact: true }).boundingBox(),
        preview.getByText("3", { exact: true }).boundingBox(),
      ]);
      expect(homeScore!.y).toBeCloseTo(awayScore!.y);
      expect(Math.abs(scoreBox!.x + scoreBox!.width / 2 - previewBox!.x - previewBox!.width / 2)).toBeLessThan(8);
      await auditAccessibility(page, testInfo, '[data-testid="HistoryGameItem-g1"]', "history-long-names");

      await preview.click();
      const details = page.getByRole("region", { name: "Game details", exact: true });
      await expect(details.getByText(homeTeam, { exact: true })).toBeVisible();
      await expect(details.getByText(awayTeam, { exact: true })).toBeVisible();
      await expect(details.getByText(playerName, { exact: true })).toBeVisible();
      await page.getByRole("button", { name: "Close game details" }).click();
      await expect(page).not.toHaveURL(/[?&]gameId=/);
      await expect(details).toBeHidden();
    });
  }
}

for (const theme of ["light", "dark"] as const) {
  for (const width of [320, 390]) {
    test(`${theme} History details scroll by keyboard at ${width}px`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 640 });
      const players = Array.from({ length: 5 }, (_, index) => ({
        id: `p${index}`, name: `Player ${index + 1}`, drinksTaken: index + 1,
      }));
      const matches = ["Arsenal", "Liverpool", "Everton", "Chelsea"].map((homeTeam, index) => ({
        id: `m${index}`, homeTeam, awayTeam: "Newcastle", homeGoals: 2, awayGoals: 1,
      }));
      const game = {
        id: "g1", date: "2026-10-29T10:00:00Z", matches, players,
        playerAssignments: { p0: ["m0"] }, commonMatchId: "m0", matchesPerPlayer: 1,
      };
      await page.addInitScript(state => {
        localStorage.setItem("hasLaunched", "true");
        localStorage.setItem("dong-storage", JSON.stringify({ state, version: 0 }));
      }, { theme, history: [game] });
      await mockTeamDataCatalogue(page);

      await page.goto("/history");
      const opener = page.getByRole("button", { name: /View details/ });
      await expect(opener).toBeVisible();
      await opener.press("Enter");
      await expect(page).toHaveURL(/[?&]gameId=g1/);
      await expect(page.getByRole("button", { name: "Close game details" })).toBeFocused();
      const bottomMatch = page.getByTestId("HistoryMatchCard-m3");
      await expect(bottomMatch).not.toBeInViewport();

      await page.addScriptTag({ content: axe.source });
      const violations = await page.getByTestId("GameDetailsModalView").evaluate(async element => {
        const { axe: browserAxe } = window as unknown as Window & { axe: typeof axe };
        const result = await browserAxe.run(element, { runOnly: ["scrollable-region-focusable"] });
        return result.violations;
      });
      await testInfo.attach("history-details-scroll-axe", {
        body: JSON.stringify(violations), contentType: "application/json",
      });
      expect(violations).toEqual([]);

      const scrollRegion = page.getByRole("region", { name: "Game details", exact: true });
      await page.keyboard.press("Tab");
      await expect(scrollRegion).toBeFocused();
      await page.keyboard.press("End");
      await expect(bottomMatch).toBeInViewport();
      expect(await scrollRegion.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
      await testInfo.attach("history-details-keyboard-scrolled", {
        body: await page.screenshot(), contentType: "image/png",
      });

      await page.keyboard.press("Escape");
      await expect(page).not.toHaveURL(/[?&]gameId=/);
      await expect(scrollRegion).toBeHidden();
      await expect(opener).toBeFocused();
    });
  }
}

for (const theme of ["light", "dark"] as const) {
  test(`${theme} seeded History card names its details action and supports keyboard activation`, async ({ page }, testInfo) => {
    const matches = [
      { id: "m1", homeTeam: "Arsenal", awayTeam: "Chelsea", homeGoals: 2, awayGoals: 1 },
      { id: "m2", homeTeam: "Liverpool", awayTeam: "Everton", homeGoals: 3, awayGoals: 2 },
    ];
    const game = {
      id: "g1",
      date: "2026-10-29T10:00:00Z",
      matches,
      players: [{ id: "p1", name: "Alex", drinksTaken: 4 }],
      playerAssignments: { p1: ["m1"] },
      commonMatchId: "m1",
      matchesPerPlayer: 1,
    };
    await page.addInitScript(state => {
      localStorage.setItem("hasLaunched", "true");
      localStorage.setItem("dong-storage", JSON.stringify({ state, version: 0 }));
    }, { theme, history: [game] });
    await mockTeamDataCatalogue(page);

    await page.goto("/history");
    const selector = '[data-testid="HistoryGameItem-g1"]';
    const card = page.getByTestId("HistoryGameItem-g1");
    await expect(card.getByText("View details · 1 more match", { exact: true })).toBeVisible();
    await auditAccessibility(page, testInfo, selector, "history-card");
    await expect(card).toHaveRole("button");
    await expect(card).toHaveAccessibleName(/View details · 1 more match/);
    await expect(card).toHaveAccessibleName(/Arsenal.*Chelsea.*Alex/i);
    await testInfo.attach("history-card-accessible-name", {
      body: await card.ariaSnapshot(),
      contentType: "text/plain",
    });

    await card.focus();
    await expect(card).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/[?&]gameId=g1/);
    await expect(page.getByTestId("GameDetailsSections").getByTestId("HistoryMatchCard-m1")).toBeVisible();
  });

  test(`${theme} corrected balances and captured status remain accessible`, async ({ page }, testInfo) => {
    const catalogSnapshot = {
      ...normalizeEspnScoreboard(liveBoard, "eng.1").matches[0], catalogMatchId: "123", observationVersion: "2",
      lifecycle: "abandoned", homeScore: 1, awayScore: null,
      freshness: { lastAttemptAt: null, lastSuccessfulCheckAt: null, observedAt: null, isStale: false, availabilityReason: null },
    };
    const match = { id: "m1", homeTeam: "Home", awayTeam: "Away", homeGoals: 1, awayGoals: 1, catalogSnapshot };
    const players = [{ id: "p1", name: "Alex", drinksTaken: 4 }];
    const playerAssignments = { p1: ["m1"] };
    await page.addInitScript(state => {
      localStorage.setItem("hasLaunched", "true");
      localStorage.setItem("dong-storage", JSON.stringify({ state, version: 0 }));
    }, { theme, matches: [match], players, playerAssignments, commonMatchId: "m1", history: [
      { id: "g1", date: "2026-10-29T10:00:00Z", matches: [match], players, playerAssignments, commonMatchId: "m1", matchesPerPlayer: 1 },
    ] });
    await mockTeamDataCatalogue(page);
    await page.goto("/gameProgress?gameTab=players");
    await expect(page.getByText("2.0 ahead", { exact: true })).toBeVisible();
    await auditAccessibility(page, testInfo, '[data-testid="GameProgressPlayerCard-p1"]', "ahead");
    await page.goto("/gameProgress");
    const card = page.getByTestId("GameProgressMatchCard-m1");
    await expect(card).toContainText("Abandoned");
    await expect(card).toHaveAccessibleName(/Home/);
    await expect(card).toHaveAccessibleName(/Away/);
    await expect(card).toContainText("—");
    await auditAccessibility(page, testInfo, '[data-testid="GameProgressMatchCard-m1"]', "status");
    await page.goto("/history?gameId=g1");
    await expect(page.getByTestId("GameDetailsSections").getByTestId("HistoryMatchCard-m1")).toContainText("Abandoned");
    await page.getByTestId("GameDetailsModalView").evaluate(async element => {
      const animations: Animation[] = [];
      for (let node: Element | null = element; node; node = node.parentElement) animations.push(...node.getAnimations());
      await Promise.all(animations.map(animation => animation.finished.catch(() => undefined)));
    });
    await auditAccessibility(page, testInfo, '[data-testid="GameDetailsSections"] [data-testid="HistoryMatchCard-m1"]', "frozen-status");
  });
}
