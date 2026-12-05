import { Animated, Text, View } from "react-native";
import type { ReactElement } from "react";
import { CounterControl } from "../../../components/ui/CounterControl";
import { formatMatchScore } from "../../football-matches/matchPresentation";
import { createStyles } from "./styles";

interface ScoreControlsProps {
  matchId: string;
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

/**
 * Score display for the Overview tab: read-only for API-controlled matches,
 * or editable increment/decrement controls for manually-tracked matches.
 */
export const ScoreControls = ({
  matchId,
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
    { side: "home", goals: homeGoals, valueAnim: goalValueAnimHome, incrementAnim: incrementAnimHome, decrementAnim: decrementAnimHome },
    { side: "away", goals: awayGoals, valueAnim: goalValueAnimAway, incrementAnim: incrementAnimAway, decrementAnim: decrementAnimAway },
  ] as const;

  function wrapAnimatedButton(animation: Animated.Value) {
    return function wrapButton(button: ReactElement) {
      return <Animated.View style={{ transform: [{ scale: animation }] }}>{button}</Animated.View>;
    };
  }

  return (
    <View style={styles.goalActions}>
      {teams.map(({ side, goals, valueAnim, incrementAnim, decrementAnim }) => (
        <View key={side} style={styles.teamGoalControls}>
          <CounterControl
            decrement={{
              testID: `ManualScoreDecrement-${matchId}-${side}`,
              accessibilityLabel: `Decrease ${side} score`,
              disabled,
              wrap: wrapAnimatedButton(decrementAnim),
              onPress: () => {
                if (disabled) return;
                handleGoalDecrement(matchId, side);
                animateButtonPress(decrementAnim);
              },
            }}
            increment={{
              testID: `ManualScoreIncrement-${matchId}-${side}`,
              accessibilityLabel: `Increase ${side} score`,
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
              <Text style={styles.goalValue}>{goals ?? 0}</Text>
            </Animated.View>
          </CounterControl>
        </View>
      ))}
    </View>
  );
};
