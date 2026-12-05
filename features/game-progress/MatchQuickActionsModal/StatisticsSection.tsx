import React from "react";
import { Text, View } from "react-native";
import type { MatchStatistics } from "../../../types/matchScores";
import { PossessionCircle } from "./PossessionCircle";
import { StatProgressBar } from "./StatProgressBar";
import type { createStyles } from "./styles";

type ModalStyles = ReturnType<typeof createStyles>;

interface StatisticsSectionProps {
  homeStats: MatchStatistics;
  awayStats: MatchStatistics;
  homeTeam: string;
  awayTeam: string;
  styles: ModalStyles;
}

const metrics = [
  { key: "possession", label: "Possession" },
  { key: "shotsOnGoal", label: "Shots on Goal" },
  { key: "shotAttempts", label: "Shot Attempts" },
  { key: "fouls", label: "Fouls" },
  { key: "yellowCards", label: "Yellow Cards" },
  { key: "redCards", label: "Red Cards" },
  { key: "cornerKicks", label: "Corner Kicks" },
] as const;

export function StatisticsUnavailable({ styles }: { styles: ModalStyles }) {
  return <Text style={styles.statisticsUnavailable}>Match statistics are unavailable.</Text>;
}

function formatValue(value: number | null, percentage: boolean) {
  if (value === null) return "Unavailable";
  return percentage ? `${value}%` : String(value);
}

export function StatisticsSection({ homeStats, awayStats, homeTeam, awayTeam, styles }: StatisticsSectionProps) {
  if (metrics.every(({ key }) => homeStats[key] === null && awayStats[key] === null)) {
    return <StatisticsUnavailable styles={styles} />;
  }

  return (
    <View style={styles.statisticsContainer}>
      {metrics.map(({ key, label }) => {
        const homeValue = homeStats[key];
        const awayValue = awayStats[key];
        const possession = key === "possession";

        return (
          <View key={key} style={styles.statComparison}>
            <Text accessibilityRole="header" style={styles.statLabel}>{label}</Text>
            <View style={styles.statTeams}>
              <Text style={styles.statTeam}>
                {homeTeam}{"\n"}
                <Text style={homeValue === null ? styles.statUnavailableValue : styles.statValue}>
                  {formatValue(homeValue, possession)}
                </Text>
              </Text>
              <Text style={[styles.statTeam, styles.statAwayTeam]}>
                {awayTeam}{"\n"}
                <Text style={awayValue === null ? styles.statUnavailableValue : styles.statValue}>
                  {formatValue(awayValue, possession)}
                </Text>
              </Text>
            </View>
            {possession
              ? <PossessionCircle homeValue={homeValue} awayValue={awayValue} />
              : <StatProgressBar homeValue={homeValue} awayValue={awayValue} styles={styles} />}
          </View>
        );
      })}
    </View>
  );
}
