import React from "react";
import TestRenderer from "react-test-renderer";
import { Button } from "tamagui";

import { ParticipantList } from "../../../features/rooms/ParticipantList";
import { actCreate } from "../../../test-utils/render";
import { TamaguiTestProvider } from "../../../test-utils/tamagui";
import type { RoomParticipantSummary } from "../../../types/room";

const registered = (id: string, relationship?: NonNullable<RoomParticipantSummary["friendProfile"]>["relationship"]): RoomParticipantSummary => ({
  id,
  accountId: id,
  displayName: id,
  membershipType: "registered",
  sessionRole: "member",
  currentDrinkTotal: 0,
  friendProfile: relationship ? { username: id, relationship } : undefined,
});

it("offers Add friend only for eligible co-players and dispatches the selected participant", async () => {
  const newcomer = registered("Newcomer", "none");
  const addFriend = jest.fn().mockResolvedValue(undefined);
  const roster: RoomParticipantSummary[] = [
    newcomer,
    registered("Friend", "friends"),
    registered("Sent", "outgoing"),
    registered("Received", "incoming"),
    registered("Unavailable", "unavailable"),
    registered("Self"),
    { id: "guest", displayName: "Guest", membershipType: "guest", sessionRole: "member", currentDrinkTotal: 0 },
  ];
  const view = actCreate(
    <TamaguiTestProvider>
      <ParticipantList participants={roster} onAddFriend={addFriend} />
    </TamaguiTestProvider>,
  );

  const buttons = view.root.findAllByType(Button);
  expect(buttons).toHaveLength(1);
  expect(buttons[0].props.accessibilityLabel ?? buttons[0].props["aria-label"]).toBe("Add friend Newcomer");
  await TestRenderer.act(async () => { buttons[0].props.onPress(); });
  expect(addFriend).toHaveBeenCalledWith(newcomer);
});
