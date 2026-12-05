import { teamLogoDetails } from "../football-matches/teamLogoDetails";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { FlatList, Platform, StyleSheet, Text, TouchableOpacity, View } from "react-native";

import createSetupGameStyles from "./setupGameStyles";
import { useColors } from "../../styles/theme";
import { formatMatchTime } from "../football-matches/matchTime";
import { TeamCrest } from "../football-matches/TeamBadge";
import type { SavedMatchTeam } from "../../types/footballMatch";
import AppIcon from "../../components/ui/AppIcon";

/**
 * The minimum a match needs to be rendered as selectable.
 *
 * Deliberately narrower than either the Zustand store's `Match` or the room
 * snapshot's `RoomMatchSummary`/`GuestRoomMatchSummary`, which do not unify
 * (`sourceProvider` is `string` in one and `string | null` in the other; likewise
 * the score fields). Every call site maps down to this shape, which is what lets
 * the solo setup flow and the multiplayer pick surfaces share one renderer.
 */
export interface SelectableMatch {
  catalogSnapshot?: import("../../types/footballMatch").SavedMatch;
  homeTeamDetails?: SavedMatchTeam;
  awayTeamDetails?: SavedMatchTeam;
  id: string;
  homeTeam: string;
  awayTeam: string;
  startTime?: string;
}

interface SelectableMatchListProps {
  /** Assignment density changes spacing, never the original card composition. */
  density?: "default" | "compact";
  matches: SelectableMatch[];
  selectedMatchIds: string[];
  onToggleMatch: (matchId: string) => void;
  /**
   * Matches that cannot be pressed. Used for the player-picked cap: at the
   * limit the *unpicked* matches disable while picked ones stay tappable, so a
   * participant can always release one to make room (FR-040).
   */
  disabledMatchIds?: string[];
  /** Keep disabled rows at full opacity during a save. */
  keepDisabledMatchesReadable?: boolean;
  pendingMatchId?: string;
  /** Grid or list presentation. Owned by the caller so one toggle can drive several lists. */
  useGridLayout?: boolean;
  /** Per-match testIDs are emitted as `{testIDPrefix}-{matchId}` when provided. */
  testIDPrefix?: string;
  readOnly?: boolean;
}

interface SelectableMatchRowProps {
  density?: "default" | "compact";
  match: SelectableMatch;
  index: number;
  selected: boolean;
  disabled: boolean;
  keepDisabledMatchesReadable: boolean;
  pending: boolean;
  testID?: string;
  compact: boolean;
  readOnly?: boolean;
  onToggleMatch: (matchId: string) => void;
}

interface SelectableMatchRowVisualProps extends Omit<SelectableMatchRowProps, "compact" | "keepDisabledMatchesReadable"> {
  density: "default" | "compact";
  colors: ReturnType<typeof useColors>;
  styles: ReturnType<typeof createSetupGameStyles>;
  buttonStyle: React.ComponentProps<typeof TouchableOpacity>["style"];
  accessibilityState: { selected: boolean; checked: boolean; disabled: boolean; busy?: boolean };
  handlePress: () => void;
  gradientColors: React.ComponentProps<typeof LinearGradient>["colors"];
  kickoff: string | null;
}

const disabledMatchStyle = { opacity: 0.4 };
const gradientStart = { x: 0, y: 0 };
const gradientEnd = { x: 0, y: 1 };

const SelectableMatchRow = React.memo(function SelectableMatchRow({
  match,
  index,
  selected,
  disabled,
  keepDisabledMatchesReadable,
  pending,
  testID,
  compact,
  density = "default",
  readOnly = false,
  onToggleMatch,
}: SelectableMatchRowProps) {
  const colors = useColors();
  const styles = React.useMemo(() => createSetupGameStyles(colors), [colors]);
  const handlePress = React.useCallback(
    () => onToggleMatch(match.id),
    [match.id, onToggleMatch],
  );
  const accessibilityState = React.useMemo(
    () => ({ selected, checked: selected, disabled: disabled || readOnly, busy: pending || undefined }),
    [disabled, pending, selected, readOnly],
  );
  const dimmed = disabled && !keepDisabledMatchesReadable;
  const buttonStyle = React.useMemo(
    () => compact
      ? [
          styles.compactMatchItem,
          selected && styles.selectedCompactMatchItem,
          dimmed && disabledMatchStyle,
        ]
      : [
          styles.matchCard,
          selected && styles.selectedMatchCard,
          styles.matchListItem,
          dimmed && disabledMatchStyle,
        ],
    [compact, dimmed, selected, styles],
  );
  const gradientColors = React.useMemo(
    () => [colors.primaryLighter, colors.surface] as const,
    [colors.primaryLighter, colors.surface],
  );
  const kickoff = React.useMemo(
    () => compact ? null : formatMatchTime(match.startTime),
    [compact, match.startTime],
  );

  const visualProps = {
    match, index, selected, disabled, pending, testID, density, readOnly, onToggleMatch,
    colors, styles, buttonStyle, accessibilityState,
    handlePress, gradientColors, kickoff,
  };
  return compact
    ? <CompactSelectableMatchRow {...visualProps} />
    : <DetailedSelectableMatchRow {...visualProps} />;
});

function CompactSelectableMatchRow({ match, index, selected, disabled, pending, testID, density, readOnly,
  colors, styles, buttonStyle, accessibilityState, handlePress,
  gradientColors }: SelectableMatchRowVisualProps): React.JSX.Element {
  return <TouchableOpacity testID={testID} accessibilityRole="checkbox" aria-checked={selected}
    accessibilityLabel={`${match.homeTeam} versus ${match.awayTeam}`} accessibilityState={accessibilityState} aria-busy={pending || undefined}
    {...getCheckboxKeyboardProps(accessibilityState.disabled, handlePress)}
    disabled={disabled || readOnly} style={buttonStyle} onPress={handlePress}>
    {density === "compact" && !selected ? <LinearGradient colors={gradientColors} start={gradientStart} end={gradientEnd} style={StyleSheet.absoluteFill} /> : null}
    <View style={styles.compactMatchNumberBadge}><Text style={styles.compactMatchNumberText}>{index + 1}</Text></View>
    {!readOnly ? <View style={[styles.selectionCheckmark, { top: 2, right: 2 }]}>
      <MatchPickIndicator selected={selected} pending={pending} size={14} colors={colors} />
    </View> : null}
    <View style={styles.compactTeamsContainer}>
      <CompactTeamColumn matchName={match.homeTeam} team={teamLogoDetails(match.catalogSnapshot?.homeTeam, match.homeTeamDetails)} styles={styles} />
      <Text style={styles.compactVsText}>vs</Text>
      <CompactTeamColumn matchName={match.awayTeam} team={teamLogoDetails(match.catalogSnapshot?.awayTeam, match.awayTeamDetails)} styles={styles} />
    </View>
  </TouchableOpacity>;
}

function CompactTeamColumn({ matchName, team, styles }: {
  matchName: string;
  team?: SavedMatchTeam;
  styles: ReturnType<typeof createSetupGameStyles>;
}): React.JSX.Element {
  return (
    <View style={styles.matchTeamColumn}>
      <TeamCrest teamName={matchName} team={team} size={24} />
      <Text style={styles.compactTeamName} numberOfLines={2}>{team?.shortName?.trim() || matchName}</Text>
    </View>
  );
}

function DetailedSelectableMatchRow({ match, index, selected, disabled, pending, testID, density, readOnly,
  colors, styles, buttonStyle, accessibilityState, handlePress, gradientColors,
  kickoff }: SelectableMatchRowVisualProps): React.JSX.Element {
  return <TouchableOpacity testID={testID} accessibilityRole="checkbox" aria-checked={selected}
    accessibilityState={accessibilityState} accessibilityLabel={`${match.homeTeam} versus ${match.awayTeam}`} aria-busy={pending || undefined}
    {...getCheckboxKeyboardProps(accessibilityState.disabled, handlePress)}
    disabled={disabled || readOnly} style={buttonStyle} onPress={handlePress}>
    <View style={styles.matchNumberBadge}><Text style={styles.matchNumberText}>{index + 1}</Text></View>
    <LinearGradient colors={gradientColors} start={gradientStart} end={gradientEnd}
      style={[styles.matchCardGradient, density === "compact" && styles.assignmentCardGradient]}>
      <View style={styles.matchTeamsContainer}>
        <DetailedTeamColumn matchName={match.homeTeam} team={teamLogoDetails(match.catalogSnapshot?.homeTeam, match.homeTeamDetails)} density={density} styles={styles} />
        <View style={styles.vsDividerHorizontal}><Text style={styles.vsText}>VS</Text></View>
        <DetailedTeamColumn matchName={match.awayTeam} team={teamLogoDetails(match.catalogSnapshot?.awayTeam, match.awayTeamDetails)} density={density} styles={styles} />
      </View>
      {kickoff ? <View style={[styles.matchTimeHeader, density === "compact" && styles.assignmentCardKickoff]}>
        <AppIcon name="time-outline" size={16} color={density === "compact" ? colors.primaryDark : colors.primary} />
        <Text style={[styles.matchTimeText, density === "compact" && styles.assignmentCardKickoffText]}>{kickoff}</Text>
      </View> : null}
      {!readOnly ? <View style={styles.selectionCheckmark}>
        <MatchPickIndicator selected={selected} pending={pending} size={24} colors={colors} />
      </View> : null}
    </LinearGradient>
  </TouchableOpacity>;
}

function getCheckboxKeyboardProps(disabled: boolean, onPress: () => void) {
  if (Platform.OS !== "web") return {};
  return {
    // React Native Web handles Enter here, but reserves Space for button roles.
    onKeyDownCapture: (event: React.KeyboardEvent) => {
      if (event.key !== " " || disabled) return;
      event.preventDefault();
      if (!event.repeat) onPress();
    },
  };
}

function MatchPickIndicator({ selected, pending, size, colors }: {
  selected: boolean;
  pending: boolean;
  size: number;
  colors: ReturnType<typeof useColors>;
}): React.JSX.Element {
  return pending
    ? <Ionicons name="time-outline" size={size} color={colors.primaryDark} />
    : <Ionicons name={selected ? "checkmark-circle" : "ellipse-outline"} size={size} color={selected ? colors.primary : colors.border} />;
}

function DetailedTeamColumn({ matchName, team, density, styles }: {
  matchName: string;
  team?: SavedMatchTeam;
  density: "default" | "compact";
  styles: ReturnType<typeof createSetupGameStyles>;
}): React.JSX.Element {
  return <View style={styles.matchTeamColumn}>
    <View style={[styles.logoContainer, density === "compact" && styles.assignmentCardLogo]}>
      <TeamCrest teamName={matchName} team={team} size={density === "compact" ? 30 : 36} />
    </View>
    <Text style={[styles.teamName, density === "compact" && styles.assignmentCardTeamName]}>{matchName}</Text>
  </View>;
}

const matchKeyExtractor = (match: SelectableMatch) => match.id;

/**
 * A tappable list of matches, in grid or list form.
 *
 * Extracted verbatim from `components/setupGame/AssignmentSection.tsx` so the
 * solo setup flow, the lobby, and the guest surface all present match selection
 * the same way (specs/022-player-picked-mode/research.md R15). Presentation only:
 * it owns no selection state and makes no decisions about what selection means.
 */
export const SelectableMatchList: React.FC<SelectableMatchListProps> = ({
  matches,
  selectedMatchIds,
  onToggleMatch,
  disabledMatchIds,
  keepDisabledMatchesReadable = false,
  pendingMatchId,
  useGridLayout = false,
  density = "default",
  testIDPrefix,
  readOnly = false,
}) => {
  const colors = useColors();
  const styles = React.useMemo(() => createSetupGameStyles(colors), [colors]);
  const selectedMatchSet = React.useMemo(() => new Set(selectedMatchIds), [selectedMatchIds]);
  const disabledMatchSet = React.useMemo(
    () => new Set(disabledMatchIds ?? []),
    [disabledMatchIds],
  );
  const getTestID = React.useCallback(
    (matchId: string) => testIDPrefix ? `${testIDPrefix}-${matchId}` : undefined,
    [testIDPrefix],
  );
  const renderMatchRow = React.useCallback((match: SelectableMatch, index: number, compact: boolean) => (
    <SelectableMatchRow
      key={match.id}
      match={match}
      index={index}
      selected={selectedMatchSet.has(match.id)}
      disabled={disabledMatchSet.has(match.id)}
      keepDisabledMatchesReadable={keepDisabledMatchesReadable}
      pending={match.id === pendingMatchId}
      testID={getTestID(match.id)}
      compact={compact}
      density={density}
      readOnly={readOnly}
      onToggleMatch={onToggleMatch}
    />
  ), [disabledMatchSet, getTestID, onToggleMatch, selectedMatchSet, readOnly, density, keepDisabledMatchesReadable, pendingMatchId]);
  const renderCompactMatchItem = React.useCallback((match: SelectableMatch, index: number) => (
    <View key={match.id} style={styles.gridItem}>
      {renderMatchRow(match, index, true)}
    </View>
  ), [renderMatchRow, styles.gridItem]);
  const renderMatch = React.useCallback(({ item, index }: { item: SelectableMatch; index: number }) =>
    renderMatchRow(item, index, false), [renderMatchRow]);

  if (useGridLayout) {
    return (
      <View style={styles.gridContainer}>
        {matches.map(renderCompactMatchItem)}
      </View>
    );
  }

  // Disabled web ScrollViews set touch-action:none and block the parent's swipe.
  if (Platform.OS === "web") {
    return <View>{matches.map((item, index) => renderMatch({ item, index }))}</View>;
  }

  return (
    <FlatList
      data={matches}
      keyExtractor={matchKeyExtractor}
      numColumns={1}
      renderItem={renderMatch}
      scrollEnabled={false}
    />
  );
};
