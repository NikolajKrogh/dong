import React, { useMemo, useState } from "react";
import { Text, View } from "react-native";
import { Text as AssignmentText } from "tamagui";
import { AssignmentPlayerCard, AssignmentLayoutToggle } from "../game-setup/AssignmentPlayerCard";
import { ADDITIONAL_MATCHES_LABEL, COMMON_MATCH_COUNT_NOTE } from "../game-setup/assignmentCountCopy";

import type { RoomParticipantSummary } from "../../types/room";
import createSetupGameStyles from "../game-setup/setupGameStyles";
import { useColors } from "../../styles/theme";

import {
  SelectableMatchList,
  type SelectableMatch,
} from "../game-setup/SelectableMatchList";

interface RoomAssignmentPlayersProps {
  participants: RoomParticipantSummary[];
  matches: SelectableMatch[];
  matchesPerPlayer: number;
  targetsByParticipantId?: Record<string, number>;
  onSetPlayerMatchCount?: (participantId: string, count: number | null) => void;
  selectedMatchIdsFor: (participantId: string) => string[];
  isBusy: boolean;
  onToggleAllocation?: (participantId: string, matchId: string) => void;
  pending?: boolean;
  pendingLabel?: string;
  ownPicks?: React.ReactNode;
  editable?: boolean;
}

export function RoomAssignmentPlayers({
  participants,
  matches,
  matchesPerPlayer,
  targetsByParticipantId,
  onSetPlayerMatchCount,
  selectedMatchIdsFor,
  isBusy,
  onToggleAllocation,
  pending = false,
  pendingLabel = "On start",
  ownPicks,
  editable = false,
}: RoomAssignmentPlayersProps): React.JSX.Element {
  const colors = useColors();
  const styles = useMemo(() => createSetupGameStyles(colors), [colors]);
  const [useGridLayout, setUseGridLayout] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  let title = "Players";
  if (onToggleAllocation) title = pending && editable ? "Review and adjust picks" : "Manual Assignment";
  const busyMatchIds = isBusy
    ? matches.map((match) => match.id)
    : undefined;

  function toggleExpanded(participantId: string): void {
    setExpanded((previous) => ({
      ...previous,
      [participantId]: !previous[participantId],
    }));
  }
  return (
    <View
      testID="lobby-assignment-players"
      style={[styles.assignmentSection, styles.compactAssignmentSection]}
    >
      <View style={styles.sectionHeader}>
        <Text accessibilityRole="header" style={[styles.sectionTitle, styles.compactAssignmentTitle]}>{title}</Text>
        {onToggleAllocation ? <AssignmentLayoutToggle grid={useGridLayout} onToggle={() => setUseGridLayout(value => !value)} /> : null}
      </View>
      <AssignmentText color="$color" fontSize={14} fontWeight="600">{ADDITIONAL_MATCHES_LABEL}</AssignmentText>
      <AssignmentText color="$colorMuted" fontSize={13} marginBottom="$2">{COMMON_MATCH_COUNT_NOTE}</AssignmentText>
      {ownPicks}
      {participants.map((participant) => {
        const selected = selectedMatchIdsFor(participant.id);
        const target = targetsByParticipantId?.[participant.id] ?? matchesPerPlayer;
        return (
          <AssignmentPlayerCard
            key={participant.id}
            compact
            target={target}
            defaultCount={matchesPerPlayer}
            disabled={isBusy}
            usesDefault={participant.additionalMatchCount == null}
            onSetCount={onSetPlayerMatchCount ? count => onSetPlayerMatchCount(participant.id, count) : undefined}
            title={participant.displayName}
            testID={`lobby-assignment-player-${participant.id}`}
            badgeTestID={`lobby-allocation-status-${participant.id}`}
            selectedCount={selected.length}
            totalCount={target}
            badgeLabel={pending && !editable ? `${target} · ${pendingLabel}` : undefined}
            collapsed={!expanded[participant.id]}
            onToggleCollapsed={
              onToggleAllocation || onSetPlayerMatchCount
                ? () => toggleExpanded(participant.id)
                : undefined
            }
          >
            {onToggleAllocation ?
            <SelectableMatchList
              density="compact"
              matches={matches}
              selectedMatchIds={selected}
              disabledMatchIds={busyMatchIds}
              useGridLayout={useGridLayout}
              testIDPrefix={`lobby-allocate-${participant.id}`}
              onToggleMatch={(id) => onToggleAllocation?.(participant.id, id)}
            /> : null}
          </AssignmentPlayerCard>
        );
      })}
    </View>
  );
}
