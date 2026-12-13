import type { Json } from "../../types/database.types";
import { getSupabaseClient } from "../../lib/supabase";

export interface RoomInvite {
  id: string;
  sessionId: string;
  recipientId: string;
  direction: "incoming" | "outgoing";
  senderUsername: string;
  playerCount: number;
}

export type RoomInviteAction =
  | { kind: "invite"; sessionId: string; recipientId: string }
  | { kind: "cancel" | "accept" | "decline"; inviteId: string };

export class RoomInviteError extends Error {
  constructor(public readonly reason: string, public readonly definitive: boolean) {
    super(
      reason === "room_not_joinable" ? "This room is no longer accepting players."
      : reason === "room_invite_unavailable" ? "This invite is no longer available."
      : reason === "already_in_room" ? "This friend is already in the room."
      : "Unable to complete the room invite action. Try again.",
    );
  }
}

export function parseRoomInvites(data: Json): RoomInvite[] {
  if (!Array.isArray(data)) throw new Error("Invalid room invites response.");
  return data.map(row => {
    if (!row || typeof row !== "object" || Array.isArray(row)
      || typeof row.id !== "string" || typeof row.sessionId !== "string"
      || typeof row.recipientId !== "string" || typeof row.senderUsername !== "string"
      || (row.direction !== "incoming" && row.direction !== "outgoing")
      || typeof row.playerCount !== "number" || !Number.isSafeInteger(row.playerCount) || row.playerCount < 0) {
      throw new Error("Invalid room invite.");
    }
    const { id, sessionId, recipientId, senderUsername, direction, playerCount } = row;
    return { id, sessionId, recipientId, senderUsername, direction, playerCount };
  });
}

export async function listRoomInvites(signal: AbortSignal) {
  const { data, error } = await getSupabaseClient().rpc("list_my_room_invites").abortSignal(signal);
  if (error) throw new Error("Unable to load room invites.");
  return parseRoomInvites(data);
}

export async function actOnRoomInvite(action: RoomInviteAction, operationId: string) {
  const client = getSupabaseClient();
  const request = action.kind === "invite"
    ? client.rpc("invite_friend_to_room", {
      session_id: action.sessionId, target_account_id: action.recipientId, operation_id: operationId,
    })
    : action.kind === "cancel"
      ? client.rpc("cancel_room_invite", { invite_id: action.inviteId, operation_id: operationId })
      : client.rpc("respond_room_invite", {
        invite_id: action.inviteId, decision: action.kind, operation_id: operationId,
      });
  const { data, error } = await request;
  if (error) throw new RoomInviteError(error.message, error.code === "P0001");
  if (!data || typeof data !== "object" || Array.isArray(data) || typeof data.inviteId !== "string") {
    throw new Error("Invalid room invite confirmation.");
  }
  return { inviteId: data.inviteId, sessionId: typeof data.sessionId === "string" ? data.sessionId : null };
}

export function inviteRowState(inRoom: boolean, pending: RoomInvite | undefined) {
  if (inRoom) return "In room";
  return pending ? "Invited" : "Invite";
}
