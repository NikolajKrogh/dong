import { useCallback, useState } from "react";

import type { MyActiveRoom, RegisteredJoinResponse } from "../../types/room";
import { ROOM_ERROR } from "../../types/room";
import { getRoomRpcClient } from "./roomRpcClient";
import { RoomInviteError } from "./roomInvitesRepository";
import { getAccountScope, isCurrentAccountScope } from "../../lib/queryClient";

export interface UseRegisteredRoomJoinResult {
  isJoining: boolean;
  error: string | null;
  /** Set when the join was blocked because the user is already in another active room. */
  conflictRoom: MyActiveRoom | null;
  joinRoom: (joinCode: string) => Promise<RegisteredJoinResponse | null>;
  joinInvite: (accept: () => Promise<{ sessionId: string } | null>) => Promise<{ sessionId: string } | null>;
  clearConflict: () => void;
}

const messageFor = (error: unknown): string => {
  const code = (error as { message?: string } | null)?.message ?? "";
  switch (code) {
    case ROOM_ERROR.roomNotFound:
      return "We couldn't find that room. Check the code and try again.";
    case ROOM_ERROR.roomNotJoinable:
      return "This room is no longer accepting players.";
    case ROOM_ERROR.notAuthenticated:
      return "Sign in to join a room as a member.";
    default:
      return "Unable to join the room right now.";
  }
};

export const useRegisteredRoomJoin = (): UseRegisteredRoomJoinResult => {
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conflictRoom, setConflictRoom] = useState<MyActiveRoom | null>(null);

  const clearConflict = useCallback(() => setConflictRoom(null), []);

  const runJoin = useCallback(async <T,>(join: () => Promise<T | null>) => {
    const scope = getAccountScope();
    setIsJoining(true);
    setError(null);
    setConflictRoom(null);
    try {
      const result = await join();
      return isCurrentAccountScope(scope) ? result : null;
    } catch (joinError) {
      if (!isCurrentAccountScope(scope)) return null;
      const code = (joinError as { message?: string } | null)?.message ?? "";
      if (code === ROOM_ERROR.alreadyInActiveRoom || (joinError instanceof RoomInviteError && joinError.reason === ROOM_ERROR.alreadyInActiveRoom)) {
        // Surface the conflicting room so the caller can run the easy-exit flow.
        const active = await getRoomRpcClient()
          .getMyActiveRoom()
          .catch(() => null);
        if (!isCurrentAccountScope(scope)) return null;
        setConflictRoom(active);
        setError(active ? null : "Unable to load your current room. Try again.");
        return null;
      }
      setError(messageFor(joinError));
      return null;
    } finally {
      setIsJoining(false);
    }
  }, []);

  const joinRoom = useCallback((joinCode: string) =>
    runJoin(() => getRoomRpcClient().joinRoomAsRegistered(joinCode.trim())), [runJoin]);

  return { isJoining, error, conflictRoom, joinRoom, joinInvite: runJoin, clearConflict };
};
