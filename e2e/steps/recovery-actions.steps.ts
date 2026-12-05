import { expect } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import { PERSISTED_STORE_KEY } from "./browser-flow.helpers";

const { Given, When, Then } = createBdd();

Given("the goal alert service is temporarily unavailable", async ({ page }) => {
  await page.evaluate(key => {
    const stored = JSON.parse(localStorage.getItem(key) ?? "{}");
    const grant = {
      grantToken: "A".repeat(43), selectionVersion: 1, isReplay: false,
      catalogMatchIds: ["123"], expiresAt: "2099-01-01T00:00:00Z", state: "active",
    };
    stored.state = { ...stored.state, soloTracking: { grant, pending: null } };
    localStorage.setItem(key, JSON.stringify(stored));
  }, PERSISTED_STORE_KEY);
  let firstRequest = true;
  await page.route("**/functions/v1/goal-notifications", async route => {
    const temporarilyUnavailable = firstRequest;
    firstRequest = false;
    await route.fulfill(temporarilyUnavailable
      ? { status: 503, json: { ok: false, code: "unavailable" } }
      : { json: { ok: true, status: "unavailable" } });
  });
});

When("the user opens recovery route {string}", async ({ page }, path: string) => {
  await page.goto(new URL(path, page.url()).toString());
});

When("the user follows the Sign in link", async ({ page }) => {
  await page.getByRole("link", { name: "Sign in", exact: true }).click();
});

Then("sign-in should preserve the recovery destination {string}", async ({ page }, path: string) => {
  await expect(page).toHaveURL(url => url.pathname === "/auth" && url.searchParams.get("returnTo") === path);
});

Then("recovery should return the user Home", async ({ page }) => {
  await expect(page).toHaveURL(url => url.pathname === "/");
  await expect(page.getByRole("button", { name: "Start New Game" })).toBeVisible();
});

Then("the goal alert should report that its game is unavailable", async ({ page }) => {
  await expect(page.getByRole("status")).toHaveText("This alert’s game is no longer available.");
});
