import { expect, type Page, type Request } from "@playwright/test";

import {
  buildHostRoomAccountRow,
  buildHostRoomAuthSession,
  buildHostRoomSettingsRow,
  HOST_ROOM_USER_EMAIL,
  MOCK_AUTH_SUPABASE_URL,
} from "./browser-flow.helpers";

export const SIGN_IN_PASSWORD = "synthetic-only-password";
export const NEW_PASSWORD = "synthetic-updated-password";
export const SIGNUP_CODE = "246810";
export const RECOVERY_CODE = "synthetic-recovery-code";
export const SIGNUP_USERNAME = "NewHost";

const unexpectedRequests = new WeakMap<Page, string[]>();

export function expectNoUnexpectedAuthRequests(page: Page) {
  expect(unexpectedRequests.get(page)).toEqual([]);
}

export function isAuthApiRequest(request: Request, path: string, method: string) {
  const url = new URL(request.url());
  return url.origin === MOCK_AUTH_SUPABASE_URL && url.pathname === path && request.method() === method;
}

export async function mockAuthJourney(page: Page, appUrl: URL) {
  expect(["localhost", "127.0.0.1", "[::1]"]).toContain(appUrl.hostname);
  const unexpected: string[] = [];
  unexpectedRequests.set(page, unexpected);
  const account: Omit<ReturnType<typeof buildHostRoomAccountRow>, "username"> & { username: string | null } =
    buildHostRoomAccountRow();
  const session = buildHostRoomAuthSession();
  const user = session.user;
  const settings = buildHostRoomSettingsRow();
  let password = SIGN_IN_PASSWORD;
  let signupPending = false;
  let recoveryRequested = false;
  const invalid = { status: 400, json: { msg: "Synthetic auth request rejected" } };

  await page.context().route("**/*", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const method = request.method();
    const endpoint = `${method} ${url.pathname}`;
    const isBackendPath = /^\/(?:auth|rest|functions|storage|realtime)\/v1(?:\/|$)/.test(url.pathname);
    if (url.origin === appUrl.origin && !isBackendPath && (method === "GET" || method === "HEAD")) {
      return route.continue();
    }

    if (url.origin === MOCK_AUTH_SUPABASE_URL) {
      switch (endpoint) {
        case "POST /auth/v1/signup": {
          const body = request.postDataJSON();
          if (body.email !== HOST_ROOM_USER_EMAIL || body.password !== password) return route.fulfill(invalid);
          signupPending = true;
          account.username = null;
          return route.fulfill({ json: user });
        }
        case "POST /auth/v1/verify": {
          const body = request.postDataJSON();
          if (!signupPending || body.email !== HOST_ROOM_USER_EMAIL || body.token !== SIGNUP_CODE || body.type !== "signup") {
            return route.fulfill(invalid);
          }
          signupPending = false;
          return route.fulfill({ json: session });
        }
        case "POST /auth/v1/recover":
          if (request.postDataJSON().email !== HOST_ROOM_USER_EMAIL) return route.fulfill(invalid);
          recoveryRequested = true;
          return route.fulfill({ json: {} });
        case "POST /auth/v1/token": {
          const body = request.postDataJSON();
          const grant = url.searchParams.get("grant_type");
          if (grant === "password" && !signupPending && body.email === HOST_ROOM_USER_EMAIL && body.password === password) {
            return route.fulfill({ json: session });
          }
          if (grant === "pkce" && recoveryRequested && body.auth_code === RECOVERY_CODE) {
            recoveryRequested = false;
            return route.fulfill({ json: session });
          }
          return route.fulfill(invalid);
        }
        case "GET /auth/v1/user":
          return route.fulfill({ json: user });
        case "PUT /auth/v1/user":
          password = request.postDataJSON().password;
          return route.fulfill({ json: user });
        case "POST /auth/v1/logout":
          return route.fulfill({ status: 204 });
        case "POST /rest/v1/rpc/bootstrap_account":
          return route.fulfill({ json: account });
        case "POST /rest/v1/rpc/set_account_username":
          account.username = request.postDataJSON().requested_username;
          return route.fulfill({ json: account });
        case "GET /rest/v1/settings":
          return route.fulfill({ json: [settings] });
        case "POST /rest/v1/rpc/get_my_active_room":
          return route.fulfill({ json: null });
        case "POST /rest/v1/rpc/list_my_room_invites":
          return route.fulfill({ json: [] });
        case "GET /rest/v1/completed_session_summaries":
        case "GET /rest/v1/early_leave_results":
          return route.fulfill({ json: [] });
      }
    }

    unexpected.push(`${url.origin} ${endpoint}`);
    return route.abort("blockedbyclient");
  });
  await page.addInitScript(() => localStorage.setItem("hasLaunched", "true"));
}
