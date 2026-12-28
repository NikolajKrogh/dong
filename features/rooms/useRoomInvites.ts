import { useQuery } from "@tanstack/react-query";
import { useFocusEffect } from "expo-router";
import { randomUUID } from "expo-crypto";
import { useCallback, useRef, useState } from "react";

import { getAccountScope, isCurrentAccountScope, queryClient } from "../../lib/queryClient";
import { useAppVisibility } from "../../platform/visibility";
import { useAccountAuth } from "../account";
import { actOnRoomInvite, listRoomInvites, RoomInviteError, type RoomInviteAction } from "./roomInvitesRepository";

const inviteKey = (accountId: string) => ["account", accountId, "room-invites"] as const;

export function useRoomInvites(active = true) {
  const { account, status } = useAccountAuth();
  const scope = getAccountScope();
  const id = account?.id ?? "";
  const available = !!id && status === "ready" && scope.accountId === id;
  const [focused, setFocused] = useState(false);
  useFocusEffect(useCallback(() => {
    setFocused(true);
    return () => setFocused(false);
  }, []));
  const { isInteractive } = useAppVisibility();
  const enabled = available && active && focused && isInteractive;
  const query = useQuery({
    queryKey: inviteKey(id),
    queryFn: ({ signal }) => listRoomInvites(signal),
    enabled,
    refetchInterval: enabled ? 4000 : false,
    staleTime: 0,
  });

  const mutation = useRoomInviteMutation(available ? id : null);
  const canLoad = available && active;
  return {
    invites: available ? query.data ?? [] : [],
    loading: canLoad && query.isLoading,
    loadError: canLoad && query.isError,
    refresh: query.refetch,
    ...mutation,
  };
}

function useRoomInviteMutation(id: string | null) {
  const { generation } = getAccountScope();
  const intentScope = useRef<{ generation: number; pending: boolean; ids: Map<string, string> } | null>(null);
  const [feedback, setFeedback] = useState<{ generation: number; busy: boolean; error?: string }>({
    generation: -1, busy: false,
  });
  const act = async (action: RoomInviteAction) => {
    const start = getAccountScope();
    if (!id || start.accountId !== id) return null;
    if (intentScope.current?.generation !== start.generation) {
      intentScope.current = { generation: start.generation, pending: false, ids: new Map() };
    }
    const intent = intentScope.current;
    if (intent.pending) return null;
    const key = JSON.stringify(action);
    const operationId = intent.ids.get(key) ?? randomUUID();
    intent.ids.set(key, operationId);
    intent.pending = true;
    setFeedback({ generation: start.generation, busy: true });
    try {
      const result = await actOnRoomInvite(action, operationId);
      if (!isCurrentAccountScope(start)) return null;
      intent.ids.delete(key);
      if (action.kind !== "invite") {
        await queryClient.cancelQueries({ queryKey: inviteKey(id) });
        if (!isCurrentAccountScope(start)) return null;
        queryClient.setQueryData<Awaited<ReturnType<typeof listRoomInvites>>>(inviteKey(id), rows =>
          rows?.filter(row => row.id !== result.inviteId));
      }
      await queryClient.invalidateQueries({ queryKey: inviteKey(id) });
      return isCurrentAccountScope(start) ? result : null;
    } catch (error) {
      if (!isCurrentAccountScope(start)) return null;
      if (error instanceof RoomInviteError && error.definitive) {
        intent.ids.delete(key);
        if (error.reason === "already_in_active_room") throw error;
        void queryClient.invalidateQueries({ queryKey: inviteKey(id) });
      }
      setFeedback({ generation: start.generation, busy: false,
        error: error instanceof Error ? error.message : "Unable to update the invite." });
      return null;
    } finally {
      intent.pending = false;
      setFeedback(previous => previous.generation === start.generation ? { ...previous, busy: false } : previous);
    }
  };

  const currentFeedback = feedback.generation === generation ? feedback : null;
  return {
    busy: currentFeedback?.busy ?? false,
    error: currentFeedback?.error,
    act,
  };
}
