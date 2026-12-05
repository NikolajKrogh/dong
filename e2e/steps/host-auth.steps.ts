import { expect, type Page } from "@playwright/test";
import { createBdd } from "playwright-bdd";

import {
  HOST_ROOM_DISPLAY_NAME,
  HOST_ROOM_USER_EMAIL,
  MOCK_AUTH_AUTH_STORAGE_KEY,
  waitForBrowserFlowReady,
} from "./browser-flow.helpers";
import {
  expectNoUnexpectedAuthRequests,
  isAuthApiRequest,
  mockAuthJourney,
  NEW_PASSWORD,
  RECOVERY_CODE,
  SIGN_IN_PASSWORD,
  SIGNUP_CODE,
  SIGNUP_USERNAME,
} from "./host-auth.helpers";

const { Given, When, Then, After } = createBdd();
const SETTINGS = "/userPreferences";
const resetRedirects = new WeakMap<Page, URL>();

const action = (page: Page, name: string | RegExp) =>
  page.getByRole("button", { name, exact: true });

async function openSettingsSignIn(page: Page) {
  await page.goto(SETTINGS);
  await action(page, "Sign in or create account").click();
  await expect(page).toHaveURL(url => url.pathname === "/auth" && url.searchParams.get("returnTo") === SETTINGS);
}

async function submitSignIn(page: Page, password = SIGN_IN_PASSWORD) {
  await page.getByPlaceholder("you@example.com").fill(HOST_ROOM_USER_EMAIL);
  await page.getByPlaceholder("Enter your password").fill(password);
  await action(page, /^Sign in\s+→$/).click();
}

async function expectSettingsAccount(page: Page, username: string) {
  await expect(page).toHaveURL(url => url.pathname === SETTINGS);
  await expect(page.getByText(username, { exact: true })).toBeVisible();
  await expect(action(page, "Sign out")).toBeVisible();
}

const expectSignedOut = async (page: Page) => {
  await expect.poll(() => page.evaluate(key => localStorage.getItem(key), MOCK_AUTH_AUTH_STORAGE_KEY)).toBeNull();
};

Given("the account auth flow is available", async ({ page, baseURL, $testInfo }) => {
  $testInfo.setTimeout(90_000);
  await mockAuthJourney(page, new URL(baseURL ?? "http://localhost:8093"));
});

After({ tags: "@isolated-auth" }, async ({ page }) => {
  expectNoUnexpectedAuthRequests(page);
});

When("a new user signs up", async ({ page }) => {
  await openSettingsSignIn(page);
  await action(page, "Create account").click();
  await page.getByPlaceholder("Your name").fill(SIGNUP_USERNAME);
  await page.getByPlaceholder("you@example.com").fill(HOST_ROOM_USER_EMAIL);
  await page.getByPlaceholder("Create a password").fill(SIGN_IN_PASSWORD);
  await page.getByPlaceholder("Re-enter password").fill(SIGN_IN_PASSWORD);
  const [signup] = await Promise.all([
    page.waitForRequest(request => isAuthApiRequest(request, "/auth/v1/signup", "POST")),
    action(page, /^Create account\s+→$/).click(),
  ]);
  const redirect = new URL(new URL(signup.url()).searchParams.get("redirect_to") ?? "");
  expect(redirect.origin).toBe(new URL(page.url()).origin);
  expect(redirect.pathname).toBe("/auth");
  expect(redirect.searchParams.get("returnTo")).toBe(SETTINGS);
});

Then("the confirmation form should be visible", async ({ page }) => {
  await expect(page.getByText("Check your inbox", { exact: true })).toBeVisible();
  await expect(page.getByText(HOST_ROOM_USER_EMAIL, { exact: true })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Verification code" })).toBeVisible();
  await expect(action(page, /^Confirm account\s+→$/)).toBeDisabled();
  await expectSignedOut(page);
});

When("the user confirms their account with the verification code", async ({ page }) => {
  await page.getByRole("textbox", { name: "Verification code" }).fill(SIGNUP_CODE);
  await action(page, /^Confirm account\s+→$/).click();
});

Then("the user should be routed to display-name onboarding", async ({ page }) => {
  await expect(page).toHaveURL(url => url.pathname === "/auth/onboarding" && url.searchParams.get("returnTo") === SETTINGS);
  await expect(page.getByText("Choose your username", { exact: true })).toBeVisible();
  await expect(page.getByPlaceholder("Your name")).toHaveValue(SIGNUP_USERNAME);
});

When("the user saves their username", async ({ page }) => {
  await action(page, "Save username").click();
});

Then("the new account should be visible in settings", async ({ page }) => {
  await expectSettingsAccount(page, SIGNUP_USERNAME);
});

When("a returning user signs in from settings", async ({ page }) => {
  await openSettingsSignIn(page);
  await submitSignIn(page);
});

Then("the account should be restored in settings", async ({ page }) => {
  await expectSettingsAccount(page, HOST_ROOM_DISPLAY_NAME);
  await page.reload();
  await expectSettingsAccount(page, HOST_ROOM_DISPLAY_NAME);
});

When("the returning user signs out", async ({ page }) => {
  const [response] = await Promise.all([
    page.waitForResponse(response => isAuthApiRequest(response.request(), "/auth/v1/logout", "POST")),
    action(page, "Sign out").click(),
  ]);
  expect(response.status()).toBe(204);
});

Then("settings should remain signed out after reload", async ({ page }) => {
  await expect(action(page, "Sign in or create account")).toBeVisible();
  await expectSignedOut(page);
  await page.reload();
  await expect(page).toHaveURL(url => url.pathname === SETTINGS);
  await expect(action(page, "Sign in or create account")).toBeVisible();
  await expect(action(page, "Sign out")).toHaveCount(0);
});

When("the user requests a password reset", async ({ page }) => {
  await openSettingsSignIn(page);
  await action(page, "Forgot yours?").click();
  await expect(page).toHaveURL(url => url.pathname === "/auth/reset-password" && url.searchParams.get("returnTo") === SETTINGS);
  await page.getByRole("textbox", { name: "you@example.com", exact: true }).fill(HOST_ROOM_USER_EMAIL);
  const [response] = await Promise.all([
    page.waitForResponse(response => isAuthApiRequest(response.request(), "/auth/v1/recover", "POST")),
    action(page, "Send recovery email").click(),
  ]);
  expect(response.ok()).toBe(true);
  const redirect = new URL(new URL(response.url()).searchParams.get("redirect_to") ?? "");
  expect(redirect.origin).toBe(new URL(page.url()).origin);
  expect(redirect.pathname).toBe("/auth/reset-password");
  expect(redirect.searchParams.get("returnTo")).toBe(SETTINGS);
  resetRedirects.set(page, redirect);
});

Then("the reset confirmation should be visible", async ({ page }) => {
  await expect(page.getByText(/^Check your email for the recovery link\./)).toBeVisible();
  await expectSignedOut(page);
});

When("the user opens a recovery link", async ({ page }) => {
  await expect(page.getByText(/^Check your email for the recovery link\./)).toBeVisible();
  const redirect = resetRedirects.get(page);
  if (!redirect) throw new Error("Missing the redirect from the mocked reset request");
  const recoveryLink = new URL(redirect);
  recoveryLink.searchParams.set("code", RECOVERY_CODE);
  await page.goto(recoveryLink.href);
  await expect(page.getByText("Set a new password", { exact: true })).toBeVisible();
});

When("the user submits a new password", async ({ page }) => {
  const passwords = page.getByPlaceholder("••••••••");
  await expect(passwords).toHaveCount(2);
  await passwords.nth(0).fill(NEW_PASSWORD);
  await passwords.nth(1).fill(SIGN_IN_PASSWORD);
  await action(page, "Update password").click();
  await expect(page.getByText("Passwords do not match.", { exact: true })).toBeVisible();
  await passwords.nth(1).fill(NEW_PASSWORD);
  const [update] = await Promise.all([
    page.waitForRequest(request => isAuthApiRequest(request, "/auth/v1/user", "PUT")),
    action(page, "Update password").click(),
  ]);
  expect(update.postDataJSON()).toMatchObject({ password: NEW_PASSWORD });
  await expect(page.getByText(/^Your password has been updated\./)).toBeVisible();
  await expectSignedOut(page);
});

Then("the user should return to sign in and use their new password", async ({ page }) => {
  await page.getByText("Return to sign in", { exact: true }).click();
  await expect(page).toHaveURL(url => url.pathname === "/auth" && url.searchParams.get("returnTo") === SETTINGS);
  await submitSignIn(page, NEW_PASSWORD);
  await expectSettingsAccount(page, HOST_ROOM_DISPLAY_NAME);
});

When("a signed-out user opens the owner gate", async ({ page }) => {
  await page.goto("/");
  await waitForBrowserFlowReady(page);
  await page.getByTestId("home-start-game-button").click();
  await action(page, "Host a room").click();
  await expect(page).toHaveURL(url => url.pathname === "/auth" && url.searchParams.get("returnTo") === "/");
});

When("the user submits their sign-in credentials", async ({ page }) => {
  await submitSignIn(page);
});

Then("the app should return to the signed-in Home screen", async ({ page }) => {
  await expect(page).toHaveURL(url => url.pathname === "/");
  await expect(page.getByTestId("home-start-game-button")).toBeVisible();
  await expect.poll(() => page.evaluate(key => {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored).user?.email : null;
  }, MOCK_AUTH_AUTH_STORAGE_KEY)).toBe(HOST_ROOM_USER_EMAIL);
});
