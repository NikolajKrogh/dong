import { teamLogoDetails } from "../football-matches/teamLogoDetails";
import React, { useMemo } from "react";
import type { StyleProp, ViewStyle } from "react-native";
import { StyleSheet, Text, View } from "react-native";
import { useColors } from "../../styles/theme";
import { MATCH_LIFECYCLE_LABELS, formatMatchScore } from "../football-matches/matchPresentation";
import HistoryTeamBadge from "./HistoryTeamBadge";
import { TeamBadge } from "../football-matches/TeamBadge";
import { Match } from "./historyTypes";

interface MatchCardProps {
  match: Match;
  isCommon?: boolean;
  /** Compact typography and logo-aligned scores for history previews. */
  compact?: boolean;
  style?: StyleProp<ViewStyle>;
}

const TEAM_BADGE_SIZE = 30;

/** Compact, non-interactive score card used in game history and details. */
const MatchCard: React.FC<MatchCardProps> = ({
  match,
  isCommon,
  compact = false,
  style,
}) => {
  const colors = useColors();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        card: {
          minWidth: 0,
          padding: 10,
          borderRadius: 12,
          backgroundColor: colors.backgroundLight,
          borderWidth: 1,
          borderColor: colors.borderSubtle,
        },
        commonBadge: {
          alignSelf: "flex-start",
          marginBottom: 8,
          paddingHorizontal: 8,
          paddingVertical: 3,
          borderRadius: 10,
          backgroundColor: colors.primaryLight,
        },
        commonBadgeText: {
          color: colors.primaryDark,
          fontSize: 12,
          fontWeight: "700",
        },
        teams: {
          flexDirection: "row",
          alignItems: compact ? "flex-start" : "center",
          justifyContent: "space-between",
          minWidth: 0,
        },
        team: {
          flex: 1,
          minWidth: 0,
          alignItems: "center",
        },
        teamName: {
          width: "100%",
          marginTop: 4,
          color: colors.textSecondary,
          fontSize: compact ? 13 : 14,
          fontWeight: "600",
          textAlign: "center",
          lineHeight: compact ? 15 : 19,
        },
        score: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          minWidth: 52,
          minHeight: compact ? TEAM_BADGE_SIZE : undefined,
          marginHorizontal: 4,
        },
        scoreValue: {
          color: colors.textPrimary,
          fontSize: 15,
          fontWeight: "800",
          fontVariant: ["tabular-nums"],
        },
        scoreDivider: {
          marginHorizontal: 5,
          color: colors.textMuted,
          fontSize: 12,
          fontWeight: "600",
        },
      }),
    [colors, compact],
  );

  return (
    <View
      testID={`HistoryMatchCard-${match.id}`}
      style={[styles.card, isCommon && !compact && { backgroundColor: colors.primaryLight }, style]}
      accessible={false}
    >
      {isCommon && (
        <View style={styles.commonBadge}>
          <Text style={styles.commonBadgeText}>Common match</Text>
        </View>
      )}
      {match.catalogSnapshot ? <Text style={styles.teamName}>{MATCH_LIFECYCLE_LABELS[match.catalogSnapshot.lifecycle]}</Text> : null}
      <View style={styles.teams}>
        <View style={styles.team}>
          {(teamLogoDetails(match.catalogSnapshot?.homeTeam, match.homeTeamDetails))?.logoUrl ? (
            <TeamBadge teamName={match.homeTeam} team={teamLogoDetails(match.catalogSnapshot?.homeTeam, match.homeTeamDetails)} style={{ width: TEAM_BADGE_SIZE, height: TEAM_BADGE_SIZE }} />
          ) : <HistoryTeamBadge teamName={match.homeTeam} size={TEAM_BADGE_SIZE} /> }
          <Text style={styles.teamName}>
            {match.homeTeam}
          </Text>
        </View>
        <View style={styles.score}>
          <Text style={styles.scoreValue}>{formatMatchScore(match.catalogSnapshot ? match.catalogSnapshot.homeScore : match.homeGoals)}</Text>
          <Text style={styles.scoreDivider}>–</Text>
          <Text style={styles.scoreValue}>{formatMatchScore(match.catalogSnapshot ? match.catalogSnapshot.awayScore : match.awayGoals)}</Text>
        </View>
        <View style={styles.team}>
          {(teamLogoDetails(match.catalogSnapshot?.awayTeam, match.awayTeamDetails))?.logoUrl ? (
            <TeamBadge teamName={match.awayTeam} team={teamLogoDetails(match.catalogSnapshot?.awayTeam, match.awayTeamDetails)} style={{ width: TEAM_BADGE_SIZE, height: TEAM_BADGE_SIZE }} />
          ) : <HistoryTeamBadge teamName={match.awayTeam} size={TEAM_BADGE_SIZE} /> }
          <Text style={styles.teamName}>
            {match.awayTeam}
          </Text>
        </View>
      </View>
    </View>
  );
};

export default MatchCard;
