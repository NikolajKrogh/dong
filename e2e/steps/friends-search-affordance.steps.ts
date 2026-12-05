import { expect, type Page } from "@playwright/test";
import { createBdd } from "playwright-bdd";
import {
  buildHostRoomSettingsRow, mockHostRoomServices, seedHostRoomAuthSession,
} from "./browser-flow.helpers";

const { Given, When, Then } = createBdd();
const searchEndpoint = "**/rest/v1/rpc/search_accounts_by_username_prefix";

function waitForUsernameSearch(page: Page, prefix: string) {
  return page.waitForResponse(response => response.url().endsWith("/search_accounts_by_username_prefix")
    && response.request().method() === "POST"
    && response.request().postDataJSON().prefix === prefix
    && response.ok());
}

Given("the Friends Requests tab is open for a signed-in account in {word} mode", async ({ page }, theme: string) => {
  await mockHostRoomServices(page);
  await seedHostRoomAuthSession(page);
  await page.route("**/rest/v1/settings**", route => route.fulfill({
    json: { ...buildHostRoomSettingsRow(), settings_data: { theme } },
  }));
  await page.route("**/rest/v1/rpc/list_social_relationships", route => route.fulfill({
    json: { items: [], next_cursor: null },
  }));
  await page.route(searchEndpoint, route => {
    const { prefix } = route.request().postDataJSON() as { prefix: string };
    const username = { ali: "Alice", bri: "Brian" }[prefix];
    return route.fulfill({
      json: username ? [{
        account_id: "00000000-0000-4000-8000-000000000001",
        username, relationship: "none", request_id: null,
      }] : [],
    });
  });
  await page.goto("/friends?tab=requests");
});

When("the user follows Find friends with the keyboard", async ({ page }) => {
  const launcher = page.getByRole("link", { name: "Find friends", exact: true });
  await expect(page.getByRole("textbox", { name: "Username" })).toHaveCount(0);
  await expect(launcher).toHaveAttribute("href", "/friends/search?tab=requests");
  await page.getByRole("button", { name: "Back", exact: true }).focus();
  await page.keyboard.press("Tab");
  await expect(launcher).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/friends\/search\?tab=requests$/);
});

Then("the Friends search controls should fit the viewport in {word} mode", async ({ page }, theme: string) => {
  const input = page.getByRole("textbox", { name: "Username" });
  const label = page.locator("label").filter({ hasText: /^Username$/ });
  const submit = page.getByRole("button", { name: "Search", exact: true });
  await expect(label).toBeVisible();
  await expect(label).toHaveCSS("color", theme === "dark" ? "rgb(230, 237, 243)" : "rgb(33, 37, 41)");
  await expect(input).toBeInViewport({ ratio: 1 });
  await expect(submit).toBeInViewport({ ratio: 1 });
  await label.click();
  await expect(input).toBeFocused();
});

When("the user submits a username with the keyboard", async ({ page }) => {
  const input = page.getByRole("textbox", { name: "Username" });
  await input.fill("ali");
  await expect(page.getByText("Alice", { exact: true })).toBeVisible();
  const search = waitForUsernameSearch(page, "ali");
  await input.press("Enter");
  await search;
});

Then("the matching friend should be shown", async ({ page }) => {
  await expect(page.getByText("Alice", { exact: true })).toBeVisible();
});

When("the user clears and submits another username with the Search button", async ({ page }) => {
  const input = page.getByRole("textbox", { name: "Username" });
  const clear = page.getByRole("button", { name: "Clear search", exact: true });
  await input.focus();
  await page.keyboard.press("Tab");
  await expect(clear).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(input).toHaveValue("");
  await expect(input).toBeFocused();
  await expect(clear).toHaveCount(0);
  await expect(page.getByText("Enter at least 3 characters to find friends.")).toBeVisible();
  await input.fill("bri");
  await expect(page.getByText("Brian", { exact: true })).toBeVisible();
  const search = waitForUsernameSearch(page, "bri");
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await search;
});

Then("the other matching friend should be shown", async ({ page }) => {
  await expect(page.getByText("Brian", { exact: true })).toBeVisible();
});

Then("Friends should return to the Requests tab", async ({ page }) => {
  await expect(page).toHaveURL(/\/friends\?tab=requests$/);
  await expect(page.getByRole("tab", { name: "Requests", selected: true })).toBeVisible();
});
