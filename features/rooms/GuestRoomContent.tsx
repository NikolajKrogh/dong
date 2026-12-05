import React, { useMemo } from "react";
import { Platform } from "react-native";
import { Text, XStack, YStack } from "tamagui";

import { ShellCard } from "../../components/ui/ShellCard";
import { ASSIGNMENT_MODE } from "../../types/room";
import type { GuestRoomSession } from "../../types/guestRoom";
import { AssignmentMatchCount } from "../game-setup/AssignmentMatchCount";
import { SelectableMatchList } from "../game-setup/SelectableMatchList";
import { ADDITIONAL_MATCHES_LABEL, COMMON_MATCH_COUNT_NOTE } from "../game-setup/assignmentCountCopy";
import { PlayerPickPanel } from "./PlayerPickPanel";
import { roomSnapshotHasAssignmentTargets, roomSnapshotToActiveRoster } from "./roomSnapshotAdapter";

interface GuestRoomContentProps {
  session: GuestRoomSession;
  onSetPicks?: (matchIds: string[]) => void | Promise<void>;
  isBusy?: boolean;
  tab?: "matches" | "room";
}

interface GuestMatchesProps extends Pick<GuestRoomContentProps, "session" | "onSetPicks" | "isBusy"> {
  showPickProgress: boolean;
}

function ignoreReadOnlyPress(): void {}

function GuestMatches({ session, onSetPicks, isBusy, showPickProgress }: GuestMatchesProps): React.JSX.Element {
  const { snapshot, grant } = session;
  const matches = useMemo(
    () => snapshot.matches
      .filter((match) => match.id !== snapshot.commonMatchId)
      .map((match) => ({
        id: match.id,
        homeTeam: match.homeTeamName,
        awayTeam: match.awayTeamName,
        startTime: match.kickoffAt ?? undefined,
        catalogSnapshot: match.catalogSnapshot ?? undefined,
        homeTeamDetails: match.homeTeamDetails,
        awayTeamDetails: match.awayTeamDetails,
      })),
    [snapshot.matches, snapshot.commonMatchId],
  );

  if (showPickProgress && onSetPicks) {
    const myPicks = (snapshot.picks ?? [])
      .filter((pick) => pick.participantId === grant.participantId)
      .map((pick) => pick.matchId);

    return (
      <PlayerPickPanel
        flat
        showSaveFeedback
        title={ADDITIONAL_MATCHES_LABEL}
        matches={matches}
        myPicks={myPicks}
        cap={snapshot.assignmentPlan.targetsByParticipantId?.[grant.participantId] ?? snapshot.assignmentPlan.matchesPerPlayer}
        onSetPicks={onSetPicks}
        isBusy={isBusy}
        testID="guest-player-pick-panel"
      />
    );
  }

  const assignsOnStart = snapshot.state === "joinable"
    && !snapshot.finalOnly
    && snapshot.assignmentMode === ASSIGNMENT_MODE.automatic;
  const assignedIds = new Set(
    snapshot.assignments
      .filter((assignment) => assignment.participantId === grant.participantId)
      .map((assignment) => assignment.matchId),
  );
  const assigned = matches.filter((match) => assignedIds.has(match.id));

  let content = <Text color="$colorMuted">Waiting for the host to assign your matches.</Text>;
  if (assignsOnStart) {
    content = <Text color="$colorMuted">Your matches will be assigned when the host starts the game.</Text>;
  } else if (assigned.length > 0) {
    content = (
      <SelectableMatchList
        matches={assigned}
        selectedMatchIds={[]}
        onToggleMatch={ignoreReadOnlyPress}
        readOnly
        testIDPrefix="guest-assigned-match"
      />
    );
  }

  return (
    <>
      <Text color="$color" fontSize={18} fontWeight="600">Your matches</Text>
      {content}
    </>
  );
}

export function GuestRoomContent({
  session,
  onSetPicks,
  isBusy = false,
  tab = "matches",
}: GuestRoomContentProps): React.JSX.Element {
  const { snapshot } = session;
  const common = snapshot.matches.find((match) => match.id === snapshot.commonMatchId);
  const showPickProgress = snapshot.state === "joinable"
    && !snapshot.finalOnly
    && snapshot.assignmentMode === ASSIGNMENT_MODE.playerPicked
    && Boolean(snapshot.assignmentPlan);
  if (!roomSnapshotHasAssignmentTargets(snapshot)) return <Text accessibilityRole="alert">Player counts are unavailable. Refresh the room before picking.</Text>;

  return (
    <>
      <YStack
        gap="$3"
        display={tab === "matches" ? "flex" : "none"}
        {...(Platform.OS === "web" ? {
          role: "tabpanel",
          id: "guest-panel-matches",
          "aria-labelledby": "guest-tab-matches",
        } : {})}
      >
        {common ? (
          <YStack gap="$1">
            <Text accessibilityRole="header" color="$color" fontSize={14} fontWeight="600">Common match</Text>
            <Text color="$colorMuted" fontSize={13}>{common.homeTeamName} vs {common.awayTeamName}</Text>
          </YStack>
        ) : null}
        <GuestMatches
          session={session}
          onSetPicks={onSetPicks}
          isBusy={isBusy}
          showPickProgress={showPickProgress}
        />
      </YStack>
      <YStack
        gap="$4"
        display={tab === "room" ? "flex" : "none"}
        {...(Platform.OS === "web" ? {
          role: "tabpanel",
          id: "guest-panel-room",
          "aria-labelledby": "guest-tab-room",
        } : {})}
      >
        <GuestRoomDetails session={session} common={common} showPickProgress={showPickProgress} />
      </YStack>
    </>
  );
}

interface GuestRoomDetailsProps {
  session: GuestRoomSession;
  common: GuestRoomSession["snapshot"]["matches"][number] | undefined;
  showPickProgress: boolean;
}

function GuestRoomDetails({ session, common, showPickProgress }: GuestRoomDetailsProps): React.JSX.Element {
  const { snapshot, grant } = session;
  const participants = roomSnapshotToActiveRoster(snapshot);
  const picks = snapshot.picks ?? [];
  const cap = snapshot.assignmentPlan?.matchesPerPlayer ?? 0;

  return (
    <>
      <ShellCard
        variant="outlined"
        compact
        gap="$2"
        {...(Platform.OS === "web" ? { role: "region", "aria-labelledby": "guest-room-common-heading" } : {})}
      >
        <Text nativeID="guest-room-common-heading" accessibilityRole="header" color="$color" fontSize={18} fontWeight="600">
          Common match
        </Text>
        {common ? (
          <Text color="$color">{common.homeTeamName} vs {common.awayTeamName}</Text>
        ) : (
          <Text color="$colorMuted">The host has not chosen a common match yet.</Text>
        )}
        <Text color="$colorMuted" fontSize={13}>{COMMON_MATCH_COUNT_NOTE}</Text>
      </ShellCard>
      <ShellCard
        variant="outlined"
        compact
        {...(Platform.OS === "web" ? { role: "region", "aria-labelledby": "guest-room-players-heading" } : {})}
      >
        <XStack alignItems="baseline" justifyContent="space-between" gap="$3" paddingBottom="$2" flexWrap="wrap">
          <Text nativeID="guest-room-players-heading" accessibilityRole="header" color="$color" fontSize={18} fontWeight="600">
            Players
          </Text>
          {showPickProgress ? <Text color="$colorMuted" fontSize={13}>{ADDITIONAL_MATCHES_LABEL}</Text> : null}
        </XStack>
        {participants.map((participant) => (
          <XStack
            key={participant.id}
            gap="$3"
            alignItems="flex-start"
            justifyContent="space-between"
            paddingVertical="$2"
            borderTopWidth={1}
            borderColor="$borderColorLight"
          >
            <YStack flex={1} minWidth={0} gap="$1">
              <Text color="$color" fontSize={16}>{participant.displayName}</Text>
              <Text color="$colorMuted" fontSize={13}>
                {participant.sessionRole === "owner" ? "Host" : "Player"}
                {participant.id === grant.participantId ? " · You" : ""}
              </Text>
            </YStack>
            {showPickProgress ? (
              <YStack flexShrink={0}>
                <AssignmentMatchCount
                  testID={`guest-pick-progress-${participant.id}`}
                  selected={picks.filter((pick) => pick.participantId === participant.id).length}
                  target={snapshot.assignmentPlan.targetsByParticipantId?.[participant.id] ?? cap}
                />
              </YStack>
            ) : null}
          </XStack>
        ))}
      </ShellCard>
      <Text color="$colorMuted" fontSize={13}>
        Guest access is temporary and only applies to this room on this device.
      </Text>
    </>
  );
}
