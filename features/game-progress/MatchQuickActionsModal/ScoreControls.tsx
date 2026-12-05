import { AccessibilityInfo, Animated, Platform, StyleSheet, Text, View } from "react-native";
import { type ReactElement, useEffect, useRef } from "react";
import { CounterControl } from "../../../components/ui/CounterControl";
import { formatMatchScore } from "../../football-matches/matchPresentation";
import { createStyles } from "./styles";

interface ScoreControlsProps {
  matchId: string;
  homeTeam: string;
  awayTeam: string;
  homeGoals: number;
  awayGoals: number;
  isApiControlledMatch: boolean;
  liveHomeScore: number | null;
  liveAwayScore: number | null;
  goalValueAnimHome: Animated.Value;
  goalValueAnimAway: Animated.Value;
  incrementAnimHome: Animated.Value;
  decrementAnimHome: Animated.Value;
  incrementAnimAway: Animated.Value;
  decrementAnimAway: Animated.Value;
  animateButtonPress: (buttonAnim: Animated.Value) => void;
  handleGoalIncrement: (matchId: string, team: "home" | "away") => void;
  handleGoalDecrement: (matchId: string, team: "home" | "away") => void;
  disabled?: boolean;
  styles: ReturnType<typeof createStyles>;
}

const feedbackStyles = StyleSheet.create({
  status: {
    position: "absolute",
    width: 1,
    height: 1,
    overflow: "hidden",
  },
});

function ManualScoreFeedback({ score }: { score: string }) {
  const previousScore = useRef(score);

  useEffect(() => {
    if (Platform.OS === "ios" && previousScore.current !== score) {
      AccessibilityInfo.announceForAccessibilityWithOptions(score, { queue: true });
    }
    previousScore.current = score;
  }, [score]);

  return (
    <Text
      role="status"
      {...(Platform.OS === "web"
        ? { "aria-live": "polite", "aria-atomic": true }
        : { accessibilityLiveRegion: "polite" })}
      style={feedbackStyles.status}
    >
      {score}
    </Text>
  );
}

/**
 * Score display for the Overview tab: read-only for API-controlled matches,
 * or editable increment/decrement controls for manually-tracked matches.
 */
export const ScoreControls = ({
  matchId,
  homeTeam,
  awayTeam,
  homeGoals,
  awayGoals,
  isApiControlledMatch,
  liveHomeScore,
  liveAwayScore,
  goalValueAnimHome,
  goalValueAnimAway,
  incrementAnimHome,
  decrementAnimHome,
  incrementAnimAway,
  decrementAnimAway,
  animateButtonPress,
  handleGoalIncrement,
  handleGoalDecrement,
  disabled = false,
  styles,
}: ScoreControlsProps) => {
  if (isApiControlledMatch) {
    // Read-only score display for API matches
    return (
      <View style={styles.scoreContainer}>
        {/* Home team score */}
        <Animated.View
          style={[styles.scoreValue, { transform: [{ scale: goalValueAnimHome }] }]}
        >
          <Text style={styles.scoreText}>{formatMatchScore(liveHomeScore)}</Text>
        </Animated.View>

        {/* Score separator */}
        <View style={styles.scoreSeparator}>
          <Text style={styles.scoreSeparatorText}>:</Text>
        </View>

        {/* Away team score */}
        <Animated.View
          style={[styles.scoreValue, { transform: [{ scale: goalValueAnimAway }] }]}
        >
          <Text style={styles.scoreText}>{formatMatchScore(liveAwayScore)}</Text>
        </Animated.View>
      </View>
    );
  }

  const teams = [
    { side: "home", name: homeTeam, goals: homeGoals, valueAnim: goalValueAnimHome, incrementAnim: incrementAnimHome, decrementAnim: decrementAnimHome },
    { side: "away", name: awayTeam, goals: awayGoals, valueAnim: goalValueAnimAway, incrementAnim: incrementAnimAway, decrementAnim: decrementAnimAway },
  ] as const;

  function wrapAnimatedButton(animation: Animated.Value) {
    return function wrapButton(button: ReactElement) {
      return <Animated.View style={{ transform: [{ scale: animation }] }}>{button}</Animated.View>;
    };
  }

  return (
    <View style={styles.goalActions}>
      {teams.map(({ side, name, goals, valueAnim, incrementAnim, decrementAnim }) => (
        <View key={side} style={styles.teamGoalControls}>
          <CounterControl
            decrement={{
              testID: `ManualScoreDecrement-${matchId}-${side}`,
              accessibilityLabel: `Decrease ${name} score`,
              disabled: disabled || goals <= 0,
              wrap: wrapAnimatedButton(decrementAnim),
              onPress: () => {
                if (disabled || goals <= 0) return;
                handleGoalDecrement(matchId, side);
                animateButtonPress(decrementAnim);
              },
            }}
            increment={{
              testID: `ManualScoreIncrement-${matchId}-${side}`,
              accessibilityLabel: `Increase ${name} score`,
              disabled,
              wrap: wrapAnimatedButton(incrementAnim),
              onPress: () => {
                if (disabled) return;
                handleGoalIncrement(matchId, side);
                animateButtonPress(incrementAnim);
              },
            }}
          >
            <Animated.View style={[styles.goalCounter, { transform: [{ scale: valueAnim }] }]}>
              <Text style={styles.goalValue}>{goals}</Text>
            </Animated.View>
          </CounterControl>
        </View>
      ))}
      <ManualScoreFeedback
        key={matchId}
        score={`${homeTeam} ${homeGoals}, ${awayTeam} ${awayGoals}`}
      />
    </View>
  );
};
