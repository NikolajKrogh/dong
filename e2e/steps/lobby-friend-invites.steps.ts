import { expect, type Page } from "@playwright/test";
import { createBdd } from "playwright-bdd";

import {
  buildHostRoomAccountRow, buildHostRoomAuthSession, buildHostRoomSnapshot,
  HOST_ROOM_MY_ACTIVE_RPC_PATH, HOST_ROOM_SESSION_ID, HOST_ROOM_SNAPSHOT_RPC_PATH,
  mockHostRoomServices, MOCK_AUTH_AUTH_STORAGE_KEY, waitForBrowserFlowReady,
} from "./browser-flow.helpers";

const { When, Then } = createBdd();
const friendId = "33333333-3333-4333-8333-333333333333";
const friendParticipantId = "invited-friend";
const inviteId = "lobby-invite";
const otherRoomId = "other-active-room";
const friendName = "Maja";

const friendParticipant = {
  id: friendParticipantId,
  displayName: friendName,
  membershipType: "registered" as const,
  sessionRole: "member" as const,
  accountId: friendId,
  friendProfile: { username: friendName, relationship: "friends" as const },
};

function inviteView(direction: "incoming" | "outgoing") {
  return {
    id: inviteId, direction, sessionId: HOST_ROOM_SESSION_ID, recipientId: friendId,
    senderUsername: "Alice", playerCount: 1,
  };
}

type Journey = { pending: boolean; joined: boolean; hasOtherRoom: boolean };
const journeys = new WeakMap<Page, Journey>();

When("the host invites a friend who is already in another room", async ({ page }) => {
  const state = { pending: false, joined: false, hasOtherRoom: true };
  journeys.set(page, state);
  await page.route("**/rest/v1/rpc/list_social_relationships", route => route.fulfill({
    json: { items: [{ account_id: friendId, username: friendName, relationship: "friends", request_id: null }], next_cursor: null },
  }));
  await page.route("**/rest/v1/rpc/list_my_room_invites", route => route.fulfill({
    json: state.pending ? [inviteView("outgoing")] : [],
  }));
  await page.route("**/rest/v1/rpc/invite_friend_to_room", route => {
    expect(route.request().postDataJSON()).toMatchObject({
      session_id: HOST_ROOM_SESSION_ID, target_account_id: friendId, operation_id: expect.any(String),
    });
    state.pending = true;
    return route.fulfill({ json: { inviteId } });
  });
  await page.route(HOST_ROOM_SNAPSHOT_RPC_PATH, route => route.fulfill({
    json: buildHostRoomSnapshot(state.joined ? [friendParticipant] : []),
  }));

  await page.getByRole("button", { name: "+ Invite friends", exact: true }).click();
  await page.getByRole("button", { name: "Invite Maja", exact: true }).click();
  await expect(page.getByText("Invited", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel invite for Maja" })).toBeVisible();
  await page.getByRole("button", { name: "Done", exact: true }).click();
});

Then("the friend can stay, then leave and join from the Home invite", async ({ page, browser, baseURL }) => {
  const state = journeys.get(page)!;
  const context = await browser.newContext({ viewport: page.viewportSize() });
  try {
    const recipient = await context.newPage();
    await mockHostRoomServices(recipient, { resetParticipants: false });
    const auth = buildHostRoomAuthSession();
    const user = { ...auth.user, id: friendId, email: "maja@example.com" };
    await recipient.addInitScript(({ key, session }) => {
      localStorage.setItem("hasLaunched", "true");
      localStorage.setItem(key, JSON.stringify(session));
    }, { key: MOCK_AUTH_AUTH_STORAGE_KEY, session: { ...auth, user } });
    await recipient.route("**/auth/v1/user", route => route.fulfill({ json: user }));
    await recipient.route("**/rest/v1/rpc/bootstrap_account", route => route.fulfill({
      json: { ...buildHostRoomAccountRow(), id: friendId, username: friendName },
    }));
    await recipient.route("**/rest/v1/rpc/list_social_relationships", route => route.fulfill({
      json: { items: [], next_cursor: null },
    }));
    await recipient.route("**/rest/v1/rpc/list_my_room_invites", route => route.fulfill({
      json: state.pending ? [inviteView("incoming")] : [],
    }));
    await recipient.route(HOST_ROOM_MY_ACTIVE_RPC_PATH, route => route.fulfill({
      json: state.hasOtherRoom || state.joined ? {
        sessionId: state.hasOtherRoom ? otherRoomId : HOST_ROOM_SESSION_ID,
        participantId: friendParticipantId, role: "member", joinCode: null,
      } : null,
    }));
    await recipient.route(HOST_ROOM_SNAPSHOT_RPC_PATH, route => {
      const { session_id: sessionId } = route.request().postDataJSON();
      return route.fulfill({ json: {
        ...buildHostRoomSnapshot([friendParticipant]),
        sessionId,
      } });
    });
    await recipient.route("**/rest/v1/rpc/leave_room_as_member", route => {
      expect(route.request().postDataJSON()).toEqual({ session_id: otherRoomId });
      state.hasOtherRoom = false;
      return route.fulfill({ json: { status: "left", sessionId: otherRoomId } });
    });
    await recipient.route("**/rest/v1/rpc/respond_room_invite", route => {
      expect(route.request().postDataJSON()).toMatchObject({
        invite_id: inviteId, decision: "accept", operation_id: expect.any(String),
      });
      if (state.hasOtherRoom) {
        return route.fulfill({ status: 400, json: { code: "P0001", message: "already_in_active_room" } });
      }
      state.pending = false;
      state.joined = true;
      return route.fulfill({ json: { inviteId, sessionId: HOST_ROOM_SESSION_ID } });
    });

    await recipient.goto(baseURL!, { waitUntil: "commit" });
    await waitForBrowserFlowReady(recipient);
    await expect(recipient.getByText("Room invite from @Alice")).toBeVisible();
    const join = recipient.getByRole("button", { name: "Join Room", exact: true });
    await join.click();
    await expect(recipient.getByText("You're in another room")).toBeVisible();
    await recipient.getByText("Stay", { exact: true }).click();
    await expect(recipient.getByText("Room invite from @Alice")).toBeVisible();
    expect(state.hasOtherRoom).toBe(true);
    await join.click();
    await recipient.getByTestId("home-conflict-leave-and-switch").click();
    await expect(recipient).toHaveURL(new RegExp(`/lobby/${HOST_ROOM_SESSION_ID}`));
    await expect(recipient.getByTestId(`lobby-participant-${friendParticipantId}`)).toBeVisible();
    await expect(recipient.getByRole("button", { name: "+ Invite friends", exact: true })).toHaveCount(0);
  } finally {
    await context.close();
  }
});

Then("the host sees the friend in the room", async ({ page }) => {
  const row = page.getByTestId(`lobby-participant-${friendParticipantId}`);
  await expect(row.getByText("Friend", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "+ Invite friends", exact: true }).click();
  await expect(page.getByText("In room", { exact: true })).toBeVisible();
});
