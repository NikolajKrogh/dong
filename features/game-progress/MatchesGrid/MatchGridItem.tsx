import { teamLogoDetails } from "../../football-matches/teamLogoDetails";
import React, { useId, useMemo } from "react";
import { Platform, Text, TouchableOpacity, View } from "react-native";
import AppIcon from "../../../components/ui/AppIcon";
import { useColors } from "../../../styles/theme";
import { formatMatchScore, getMatchPresentation } from "../../football-matches/matchPresentation";
import { TeamCrest } from "../../football-matches/TeamBadge";
import { createGameProgressStyles } from "../gameProgressStyles";
import { MatchItemProps } from "./types";

const MatchGridItem: React.FC<MatchItemProps> = ({
  match,
  commonMatchId,
  assignedPlayers,
  liveMatch,
  openQuickActions,
}) => {
  const colors = useColors();
  const descriptionId = useId();
  const styles = useMemo(() => createGameProgressStyles(colors), [colors]);
  const { homeScore, awayScore, displayStatus, showStatus } = getMatchPresentation(match, liveMatch);
  const homeTeam = teamLogoDetails(match.catalogSnapshot?.homeTeam, match.homeTeamDetails);
  const awayTeam = teamLogoDetails(match.catalogSnapshot?.awayTeam, match.awayTeamDetails);
  const homeLabel = homeTeam?.shortName?.trim() || match.homeTeam;
  const awayLabel = awayTeam?.shortName?.trim() || match.awayTeam;
  const homeScoreText = formatMatchScore(homeScore);
  const awayScoreText = formatMatchScore(awayScore);
  const needsFullNames = homeLabel !== match.homeTeam || awayLabel !== match.awayTeam;
  const fixtureLabel = `Open quick actions for ${match.homeTeam} versus ${match.awayTeam}, ${homeScoreText} to ${awayScoreText}`;

  /**
   * Build compact player badge list.
   * @description Memoized renderer that converts assigned players into a horizontal list of first‑name badges.
   * Shows: muted 0 when empty; as many badges as fit within a simple character budget; a +N overflow badge when
   * some players are hidden. Optimised for very small footprint in the grid card.
   * @returns {React.ReactNode} Badge container element.
   */
  const playerDisplayText = useMemo(() => {
    if (!assignedPlayers || assignedPlayers.length === 0) {
      return <Text style={styles.emptyPlayerCount}>0</Text>;
    }
    // Show as many as reasonably fit with truncation

    // Calculate how many badges we can show based on character count
    const firstNames = assignedPlayers.map((p) => p.name.split(" ")[0]);
    const MAX_CHARS = 6;

    let charCount = 0;
    let namesCount = 0;

    for (const name of firstNames) {
      // Approximate space needed for each badge
      if (charCount + name.length <= MAX_CHARS) {
        charCount += name.length;
        namesCount++;
      } else {
        break;
      }
    }

    // Show visible badges + count badge if needed
    const visiblePlayers = assignedPlayers.slice(0, namesCount);
    const remaining = assignedPlayers.length - namesCount;

    return (
      <View style={styles.playerBadgeContainer}>
        {visiblePlayers.map((player) => (
          <View key={player.id} style={styles.playerBadge}>
            <Text style={styles.playerBadgeText}>
              {player.name.split(" ")[0]}
            </Text>
          </View>
        ))}

        {remaining > 0 && (
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>+{remaining}</Text>
          </View>
        )}
      </View>
    );
  }, [assignedPlayers, styles]);

  return (
    <TouchableOpacity
      testID={`GameProgressMatchCard-${match.id}`}
      style={[styles.gameplayMatchCard, styles.gridItem]}
      onPress={() => openQuickActions(match.id)}
      activeOpacity={0.7}
      accessibilityRole="button"
      {...(Platform.OS === "web"
        ? { "aria-describedby": descriptionId }
        : { accessibilityLabel: showStatus ? `${fixtureLabel}, ${displayStatus}` : fixtureLabel })}
    >
      {Platform.OS === "web" ? (
        <>
          <Text nativeID={descriptionId} style={{ display: "none" }}>
            {showStatus ? `${fixtureLabel}, ${displayStatus}` : fixtureLabel}
          </Text>
          {needsFullNames ? (
            <Text style={{ position: "absolute", width: 1, height: 1, overflow: "hidden" }}>
              {`${match.homeTeam} versus ${match.awayTeam}`}
            </Text>
          ) : null}
        </>
      ) : null}
      {/* Common indicator */}
      {match.id === commonMatchId && <View style={styles.commonIndicator} />}

      <View style={styles.teamsContainer}>
        <View style={styles.gridCrestRow}>
          <View style={styles.teamLogoContainer}>
            <TeamCrest
              teamName={match.homeTeam}
              team={homeTeam}
              size={32}
            />
          </View>

          <View style={styles.gridScoreLine}>
            <Text style={styles.gridScoreValue}>{homeScoreText}</Text>
            <Text style={styles.gridScoreDivider}>–</Text>
            <Text style={styles.gridScoreValue}>{awayScoreText}</Text>
          </View>

          <View style={styles.teamLogoContainer}>
            <TeamCrest
              teamName={match.awayTeam}
              team={awayTeam}
              size={32}
            />
          </View>
        </View>

        <View style={styles.gridClubNames}>
          <Text style={styles.gridClubName} numberOfLines={2}>{homeLabel}</Text>
          <Text style={styles.gridClubName} numberOfLines={2}>{awayLabel}</Text>
        </View>
        <Text style={styles.gridMatchStatus} numberOfLines={1}>
          {showStatus ? displayStatus : null}
        </Text>

        <View style={styles.statsRow}>
          <View style={styles.statItem}>
            <AppIcon name="people-outline" size={13} color={colors.textMuted} />
            <Text style={styles.statValue}>{playerDisplayText}</Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

export default React.memo(MatchGridItem);
