import { Button, Text, XStack, YStack } from "tamagui";

import type { useHomeRoomActions } from "./useHomeRoomActions";

export function HomeRoomInvites({ actions }: { actions: ReturnType<typeof useHomeRoomActions> }) {
  const { invites, isJoiningRoom, pendingInviteId, joinRoomError } = actions;
  const incoming = invites.invites.filter(invite => invite.direction === "incoming");
  const disabled = isJoiningRoom || invites.busy || actions.exit.isExiting;
  return (
    <>
      {incoming.map(invite => (
        <YStack key={invite.id} gap="$2" padding="$4" borderRadius="$6"
          backgroundColor="$backgroundLight" borderWidth={1} borderColor="$borderColorLight">
          <Text fontSize={16} fontWeight="700">Room invite from @{invite.senderUsername}</Text>
          <Text color="$colorMuted">{invite.playerCount} {invite.playerCount === 1 ? "player" : "players"} in the lobby</Text>
          <XStack gap="$2" flexWrap="wrap">
            <Button disabled={disabled} onPress={() => { void actions.handleAcceptInvite(invite.id); }}>Join Room</Button>
            <Button disabled={disabled} onPress={() => { void invites.act({ kind: "decline", inviteId: invite.id }); }}>Decline</Button>
          </XStack>
        </YStack>
      ))}
      {invites.loadError ? (
        <XStack gap="$2" alignItems="center" flexWrap="wrap">
          <Text accessibilityRole="alert">Unable to load room invites.</Text>
          <Button size="$3" onPress={() => { void invites.refresh(); }}>Retry invites</Button>
        </XStack>
      ) : null}
      {invites.error || (pendingInviteId && joinRoomError) ? (
        <Text accessibilityRole="alert" color="$danger">{invites.error || joinRoomError}</Text>
      ) : null}
    </>
  );
}
