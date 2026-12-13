import { useState } from "react";
import { Modal, Platform } from "react-native";
import { Button, ScrollView, Text, XStack, YStack } from "tamagui";

import type { RoomParticipantSummary } from "../../types/room";
import { useFriends } from "../friends";
import { inviteRowState } from "./roomInvitesRepository";
import { useRoomInvites } from "./useRoomInvites";

type Props = { sessionId: string; participants: RoomParticipantSummary[] };

export function RoomFriendInvitePicker(props: Props) {
  const [visible, setVisible] = useState(false);
  return (
    <>
      <Button onPress={() => setVisible(true)}>+ Invite friends</Button>
      <Modal visible={visible} transparent animationType="slide" onRequestClose={() => setVisible(false)}>
        {visible ? <InviteSheet {...props} onClose={() => setVisible(false)} /> : null}
      </Modal>
    </>
  );
}

function InviteSheet({ sessionId, participants, onClose }: Props & { onClose: () => void }) {
  const friends = useFriends("friends");
  const invites = useRoomInvites();
  const members = new Set(participants.filter(player => !player.leftAt).map(player => player.accountId));
  const outgoing = new Map(invites.invites.filter(invite => invite.direction === "outgoing"
    && invite.sessionId === sessionId).map(invite => [invite.recipientId, invite]));
  const loading = friends.list.isLoading || invites.loading;

  return (
    <YStack flex={1} justifyContent="flex-end" alignItems="center" backgroundColor="$backgroundModalOverlay">
      <YStack backgroundColor="$background" borderTopLeftRadius="$6" borderTopRightRadius="$6"
        width="100%" maxWidth={560} maxHeight="85%" padding="$4" gap="$3"
        {...(Platform.OS === "web" ? { role: "dialog", "aria-modal": true, "aria-label": "Invite friends to room" }
          : { accessibilityViewIsModal: true })}>
        <XStack alignItems="center" justifyContent="space-between" gap="$2">
          <Text flexShrink={1} fontSize={18} fontWeight="700">Invite friends to room</Text>
          <Button size="$3" onPress={onClose}>Done</Button>
        </XStack>
        <ScrollView>
          <YStack gap="$2">
            {loading ? <Text>Loading friends and invites…</Text> : null}
            {friends.list.isError || invites.loadError ? (
              <YStack gap="$2">
                <Text accessibilityRole="alert">Unable to load friends or invites.</Text>
                <Button onPress={() => { void friends.refresh(); void invites.refresh(); }}>Retry</Button>
              </YStack>
            ) : null}
            {!loading && !friends.list.isError && friends.items.length === 0 ? <Text>No friends to invite yet.</Text> : null}
            {friends.items.map(friend => {
              const pending = outgoing.get(friend.account_id);
              const label = inviteRowState(members.has(friend.account_id), pending);
              const actionLabel = pending ? `Cancel invite for ${friend.username}` : `Invite ${friend.username}`;
              return (
                <XStack key={friend.account_id} alignItems="center" gap="$2" flexWrap="wrap"
                  padding="$3" borderRadius="$4" backgroundColor="$backgroundLight">
                  <Text flex={1} minWidth={100} fontWeight="600">@{friend.username}</Text>
                  {label !== "Invite" ? <Text color="$primary">{label}</Text> : null}
                  {label !== "In room" ? (
                    <Button size="$3" disabled={loading || invites.busy || invites.loadError}
                      {...(Platform.OS === "web" ? { "aria-label": actionLabel } : { accessibilityLabel: actionLabel })}
                      onPress={() => {
                        void invites.act(pending ? { kind: "cancel", inviteId: pending.id }
                          : { kind: "invite", sessionId, recipientId: friend.account_id });
                      }}>{pending ? "Cancel" : "Invite"}</Button>
                  ) : null}
                </XStack>
              );
            })}
            {friends.list.hasNextPage ? <Button disabled={friends.list.isFetchingNextPage}
              onPress={() => { void friends.list.fetchNextPage(); }}>Load more friends</Button> : null}
          </YStack>
        </ScrollView>
        {invites.error ? <Text accessibilityRole="alert" color="$danger">{invites.error}</Text> : null}
      </YStack>
    </YStack>
  );
}
