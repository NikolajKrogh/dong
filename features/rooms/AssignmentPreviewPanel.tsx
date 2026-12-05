import React, { useState } from "react";
import { Platform } from "react-native";
import { Checkbox, Text, XStack, YStack, useTheme } from "tamagui";
import { ShellActionButton } from "../../components/ui";
import AppIcon from "../../components/ui/AppIcon";
import type { RoomParticipantSummary } from "../../types/room";
import type { SelectableMatch } from "../game-setup/SelectableMatchList";
import type { AssignmentPreview } from "./roomAssignments";

interface ReviewedAssignmentsProps {
  preview: AssignmentPreview;
  participants: RoomParticipantSummary[];
  matches: SelectableMatch[];
  isBusy: boolean;
  commitBusy: boolean;
  onCommit: (acceptRelaxedSharing: boolean) => void;
  actionLabel: string;
}

interface AssignmentPreviewPanelProps extends Omit<ReviewedAssignmentsProps, "preview"> {
  preview: AssignmentPreview | null;
  onReview: () => void;
  status?: React.ReactNode;
}

interface PairInspectionProps {
  participants: RoomParticipantSummary[];
  assignments: AssignmentPreview["assignments"];
}

export function AssignmentPreviewPanel({
  preview, participants, matches, isBusy, commitBusy, onReview, onCommit, actionLabel, status,
}: AssignmentPreviewPanelProps): React.JSX.Element {
  return (
    <YStack gap="$2" testID="assignment-preview-panel">
      <ShellActionButton variant="surface" label="Preview assignments" disabled={isBusy} onPress={onReview} />
      {status}
      {preview ? (
        <ReviewedAssignments
          key={JSON.stringify(preview)}
          preview={preview}
          participants={participants}
          matches={matches}
          isBusy={isBusy}
          commitBusy={commitBusy}
          onCommit={onCommit}
          actionLabel={actionLabel}
        />
      ) : null}
    </YStack>
  );
}

function ReviewedAssignments({
  preview, participants, matches, isBusy, commitBusy, onCommit, actionLabel,
}: ReviewedAssignmentsProps): React.JSX.Element {
  const [consent, setConsent] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const theme = useTheme();
  const matchNames = new Map(matches.flatMap(match => {
    const name = `${match.homeTeam} vs ${match.awayTeam}`;
    return [[match.id, name], [`new:${match.id}`, name]];
  }));
  const quality = preview.quality;
  let sharingDescription = "Sharing is a preference; each player's count stays fixed.";
  if (preview.sharingPolicy === "common_only") sharingDescription = "Common match only";
  else if (preview.sharingPolicy === "exact") sharingDescription = "Exact sharing";

  return (
    <YStack gap="$2">
      <Text fontWeight="700">Assignment preview · plus the common match</Text>
      <Text>{sharingDescription}</Text>
      {quality ? (
        <Text>
          {quality.quality === "optimal" ? "Optimal sharing" : "Best-effort sharing"}
          {quality.summaryComplete ? ` · total deviation ${quality.totalDeviation ?? 0}` : " · sharing summary incomplete"}
        </Text>
      ) : (
        <Text>Existing choices stay selected. Missing slots are filled when you continue.</Text>
      )}
      {participants.map(participant => {
        const selected = preview.assignments[participant.id] ?? [];
        const target = preview.targetsByParticipantId[participant.id] ?? 0;
        let status = "";
        if (target === 0) status = " · common match only";
        else if (selected.length < target) status = ` · ${target - selected.length} to fill`;
        const isExpanded = expanded === participant.id;

        return (
          <YStack key={participant.id} gap="$2">
            <ShellActionButton
              size="small"
              variant="surface"
              justifyContent="flex-start"
              style={{ backgroundColor: theme.backgroundSubtle.val }}
              label={`${participant.displayName}: ${selected.length}/${target} additional matches${status}`}
              icon={<AppIcon name={isExpanded ? "chevron-down" : "chevron-forward"} size={16} color={theme.color.val} />}
              accessibilityState={{ expanded: isExpanded }}
              onPress={() => setExpanded(value => value === participant.id ? null : participant.id)}
            />
            {isExpanded ? (
              <YStack paddingHorizontal="$3" gap="$1">
                {selected.length ? selected.map(id => <Text key={id}>{matchNames.get(id) ?? "Selected match"}</Text>) :
                  <Text>No additional matches selected.</Text>}
              </YStack>
            ) : null}
          </YStack>
        );
      })}
      {quality ? <PairInspection participants={participants} assignments={preview.assignments} /> : null}
      {preview.requiresSharingConsent ? (
        <RelaxedSharingConsent checked={consent} disabled={isBusy} onChange={setConsent} />
      ) : null}
      <ShellActionButton
        label={actionLabel}
        disabled={commitBusy || (preview.requiresSharingConsent && !consent)}
        onPress={() => onCommit(consent)}
      />
    </YStack>
  );
}

function RelaxedSharingConsent({ checked, disabled, onChange }: {
  checked: boolean;
  disabled: boolean;
  onChange: (checked: boolean) => void;
}): React.JSX.Element {
  const theme = useTheme();
  return (
    <YStack gap="$1">
      <Text>The pool is too small for exact sharing. Counts remain fixed.</Text>
      <Checkbox
        unstyled
        checked={checked}
        disabled={disabled}
        onCheckedChange={value => onChange(value === true)}
        {...Platform.select({
          web: { "aria-label": "Allow relaxed sharing" },
          default: { accessibilityLabel: "Allow relaxed sharing", accessibilityState: { checked, disabled } },
        })}
        flexDirection="row"
        alignItems="center"
        gap="$2"
        minHeight="$11"
        paddingHorizontal="$2"
        backgroundColor="transparent"
        borderWidth={0}
        borderRadius="$3"
        opacity={disabled ? 0.5 : 1}
        cursor="pointer"
        focusVisibleStyle={{ outlineWidth: 2, outlineStyle: "solid", outlineColor: "$primaryFocus" }}
      >
        <XStack
          aria-hidden
          width={20}
          height={20}
          flexShrink={0}
          borderWidth={1}
          borderRadius="$1"
          borderColor={checked ? "$primary" : "$colorMuted"}
          backgroundColor={checked ? "$primary" : "$surface"}
          alignItems="center"
          justifyContent="center"
        >
          <Checkbox.Indicator unstyled>
            <AppIcon name="checkmark" size={16} color={theme.textLight.val} />
          </Checkbox.Indicator>
        </XStack>
        <Text color="$color" flexShrink={1} fontWeight="600">Allow relaxed sharing</Text>
      </Checkbox>
    </YStack>
  );
}

function PairInspection({ participants, assignments }: PairInspectionProps): React.JSX.Element {
  const [pair, setPair] = useState<string[]>([]);
  const selectedIds = new Set(pair);
  const theme = useTheme();
  const names = new Map(participants.map(participant => [participant.id, participant.displayName]));
  let overlap: number | null = null;
  if (pair.length === 2) {
    const rightMatches = new Set(assignments[pair[1]] ?? []);
    overlap = (assignments[pair[0]] ?? []).filter(id => rightMatches.has(id)).length;
  }

  function togglePlayer(participantId: string): void {
    setPair(previous => {
      if (previous.includes(participantId)) return previous.filter(id => id !== participantId);
      return [...previous.slice(-1), participantId];
    });
  }

  return (
    <>
      <Text>Select two players to inspect their shared additional matches.</Text>
      <XStack flexWrap="wrap" gap="$2">
        {participants.map(participant => {
          const selected = selectedIds.has(participant.id);
          return (
            <ShellActionButton
              key={participant.id}
              label={participant.displayName}
              size="small"
              variant="surface"
              widthMode="fit"
              maxWidth="100%"
              borderRadius="$5"
              style={selected ? { backgroundColor: theme.primaryLight.val, borderColor: theme.primaryFocus.val } : undefined}
              icon={selected ? <AppIcon name="checkmark" size={16} color={theme.primaryDark.val} /> : undefined}
              aria-pressed={selected}
              accessibilityState={Platform.OS === "web" ? undefined : { selected }}
              onPress={() => togglePlayer(participant.id)}
            />
          );
        })}
      </XStack>
      {overlap !== null ? <Text>{names.get(pair[0])} and {names.get(pair[1])} share {overlap} additional matches.</Text> : null}
    </>
  );
}
