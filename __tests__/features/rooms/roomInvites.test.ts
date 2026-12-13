import { inviteRowState, parseRoomInvites, RoomInviteError } from "../../../features/rooms/roomInvitesRepository";

jest.mock("../../../lib/supabase", () => ({ getSupabaseClient: jest.fn() }));

const pending = {
  id: "invite-id",
  sessionId: "room-id",
  recipientId: "friend-id",
  direction: "outgoing" as const,
  senderUsername: "host",
  playerCount: 2,
};

describe("room invite projections", () => {
  it("accepts pending invites and rejects malformed rows", () => {
    expect(parseRoomInvites([pending, { ...pending, direction: "incoming" }])).toEqual([
      pending, { ...pending, direction: "incoming" },
    ]);
    expect(parseRoomInvites([])).toEqual([]);
    expect(() => parseRoomInvites([{ ...pending, playerCount: -1 }])).toThrow("Invalid room invite.");
    expect(() => parseRoomInvites([{ ...pending, direction: "unknown" }])).toThrow("Invalid room invite.");
  });

  it("prefers current membership over a pending invite during refresh", () => {
    expect(inviteRowState(true, pending)).toBe("In room");
    expect(inviteRowState(false, pending)).toBe("Invited");
    expect(inviteRowState(false, undefined)).toBe("Invite");
  });

  it("shows a clear message when an invite becomes unavailable", () => {
    expect(new RoomInviteError("room_invite_unavailable", true).message).toBe("This invite is no longer available.");
  });
});
