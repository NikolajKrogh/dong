import React from "react";
import { Text, XStack, YStack } from "tamagui";

import type { RoomParticipantSummary } from "../../types/room";
import { ParticipantList } from "./ParticipantList";
import { RoomFriendInvitePicker } from "./RoomFriendInvitePicker";
import { useFriends } from "../friends";

interface RoomIdentityPanelProps {
  /** Null for a member — useRoomLobby only exposes it to the owner. */
  joinCode: string | null;
  participants: RoomParticipantSummary[];
  lobbySessionId?: string;
  onFriendRequest?: () => Promise<void>;
  /** Per-participant pick counts; only set in player-picked mode (FR-042). */
  pickProgress?: Record<string, { picked: number; total: number }>;
}

export const RoomIdentityPanel: React.FC<RoomIdentityPanelProps> = ({
  joinCode,
  participants,
  pickProgress,
  lobbySessionId,
  onFriendRequest,
}) => (
  <>
    {joinCode ? (
      <XStack flexWrap="wrap" alignItems="center" justifyContent="space-between" gap="$3">
        <YStack gap="$2">
          <Text color="$colorMuted" fontSize={14} fontWeight="600">
            Join code
          </Text>
          <Text
            testID="lobby-join-code"
            color="$primary"
            fontSize={48}
            fontWeight="800"
            letterSpacing={6}
          >
            {joinCode}
          </Text>
        </YStack>
        {lobbySessionId ? <RoomFriendInvitePicker sessionId={lobbySessionId} participants={participants} /> : null}
      </XStack>
    ) : null}

    {onFriendRequest && participants.some(player => player.friendProfile)
      ? <SocialLobbyRoster participants={participants} pickProgress={pickProgress} onFriendRequest={onFriendRequest} />
      : <ParticipantList participants={participants} pickProgress={pickProgress} />}
  </>
);

// Friendship writes still use the same command and refresh behavior as Friends.
function SocialLobbyRoster({ participants, pickProgress, onFriendRequest }: Pick<RoomIdentityPanelProps, "participants" | "pickProgress" | "onFriendRequest">) {
  const friends = useFriends("friends");
  return (
    <YStack gap="$2">
      <ParticipantList participants={participants} pickProgress={pickProgress}
        friendRequestBusy={friends.busy !== null}
        onAddFriend={friends.enabled ? async participant => {
          if (!participant.accountId || participant.friendProfile?.relationship !== "none") return;
          await friends.act("send", {
            account_id: participant.accountId,
            username: participant.friendProfile.username,
            relationship: "none",
            request_id: null,
          });
          await onFriendRequest?.();
        } : undefined} />
      {friends.actionError ? <Text color="$danger" accessibilityRole="alert">{friends.actionError}</Text> : null}
    </YStack>
  );
}
