import { useEffect, useRef, useState } from "react";
import { Animated } from "react-native";

import { useReducedMotion } from "../../platform/animation/useReducedMotion";
import type { Match } from "../../store/gameStore";
import type { MatchWithScore } from "../../types/matchScores";

interface UseMatchQuickActionsAnimationsParams {
  isVisible: boolean;
  match: Match | null | undefined;
  liveMatchData: MatchWithScore | undefined;
  isApiControlledMatch: boolean;
}

function pulseScale(value: Animated.Value, peak: number, pressMs: number, releaseMs: number) {
  Animated.sequence([
    Animated.timing(value, { toValue: peak, duration: pressMs, useNativeDriver: true }),
    Animated.timing(value, { toValue: 1, duration: releaseMs, useNativeDriver: true }),
  ]).start();
}

function useScorePulse(score: number, initialScore: number, reduceMotion: boolean) {
  const [scale] = useState(() => new Animated.Value(1));
  const previousScore = useRef(initialScore);

  useEffect(() => {
    const changed = previousScore.current !== score;
    previousScore.current = score;
    if (reduceMotion) scale.setValue(1);
    else if (changed) pulseScale(scale, 1.3, 200, 200);
  }, [score, scale, reduceMotion]);

  return scale;
}

export function useMatchQuickActionsAnimations({
  isVisible,
  match,
  liveMatchData,
  isApiControlledMatch,
}: UseMatchQuickActionsAnimationsParams) {
  const reduceMotion = useReducedMotion();
  const homeGoals = match?.homeGoals ?? 0;
  const awayGoals = match?.awayGoals ?? 0;
  const goalValueAnimHome = useScorePulse(
    isApiControlledMatch ? liveMatchData?.homeScore ?? 0 : homeGoals,
    homeGoals,
    reduceMotion,
  );
  const goalValueAnimAway = useScorePulse(
    isApiControlledMatch ? liveMatchData?.awayScore ?? 0 : awayGoals,
    awayGoals,
    reduceMotion,
  );
  const [modalContentAnim] = useState(() => new Animated.Value(reduceMotion ? 1 : 0));
  const [closeButtonAnim] = useState(() => new Animated.Value(1));
  const [incrementAnimHome] = useState(() => new Animated.Value(1));
  const [decrementAnimHome] = useState(() => new Animated.Value(1));
  const [incrementAnimAway] = useState(() => new Animated.Value(1));
  const [decrementAnimAway] = useState(() => new Animated.Value(1));
  const isMatchOpen = isVisible && Boolean(match);

  useEffect(() => {
    if (!isMatchOpen || reduceMotion) {
      modalContentAnim.setValue(reduceMotion ? 1 : 0);
      return;
    }
    const entry = Animated.timing(modalContentAnim, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    });
    entry.start();
    return () => entry.stop();
  }, [isMatchOpen, modalContentAnim, reduceMotion]);

  useEffect(() => {
    if (!reduceMotion) return;
    for (const scale of [closeButtonAnim, incrementAnimHome, decrementAnimHome, incrementAnimAway, decrementAnimAway]) {
      scale.setValue(1);
    }
  }, [reduceMotion, closeButtonAnim, incrementAnimHome, decrementAnimHome, incrementAnimAway, decrementAnimAway]);

  return {
    closeButtonAnim,
    goalValueAnimHome,
    goalValueAnimAway,
    modalContentAnim,
    incrementAnimHome,
    decrementAnimHome,
    incrementAnimAway,
    decrementAnimAway,
    animateButtonPress: (value: Animated.Value) => {
      if (!reduceMotion) pulseScale(value, 0.9, 100, 150);
    },
  };
}
