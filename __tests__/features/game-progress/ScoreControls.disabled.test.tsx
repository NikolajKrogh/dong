import React, { type ComponentProps } from "react";
import { AccessibilityInfo, Animated, Platform, Text } from "react-native";
import { act } from "react-test-renderer";

import { ShellActionButton } from "../../../components/ui/ShellActionButton";
import { TamaguiTestProvider } from "../../../test-utils/tamagui";
import { actCreate } from "../../../test-utils/render";
import { ScoreControls } from "../../../features/game-progress/MatchQuickActionsModal/ScoreControls";
import { createStyles } from "../../../features/game-progress/MatchQuickActionsModal/styles";
import { getCurrentColors } from "../../../styles/theme";

jest.mock("@expo/vector-icons", () => ({
  Ionicons: () => null,
}));

function renderScoreControls(overrides: Partial<ComponentProps<typeof ScoreControls>> = {}) {
  const increment = jest.fn();
  const decrement = jest.fn();
  const animate = jest.fn();
  const value = () => new Animated.Value(1);
  const props: ComponentProps<typeof ScoreControls> = {
    matchId: "match-1",
    homeTeam: "Arsenal",
    awayTeam: "Chelsea",
    homeGoals: 0,
    awayGoals: 1,
    isApiControlledMatch: false,
    liveHomeScore: 2,
    liveAwayScore: 3,
    goalValueAnimHome: value(),
    goalValueAnimAway: value(),
    incrementAnimHome: value(),
    decrementAnimHome: value(),
    incrementAnimAway: value(),
    decrementAnimAway: value(),
    animateButtonPress: animate,
    handleGoalIncrement: increment,
    handleGoalDecrement: decrement,
    styles: createStyles(getCurrentColors(), 390, 844, false, 1),
    ...overrides,
  };
  const tree = (updates: Partial<typeof props> = {}) => (
    <TamaguiTestProvider>
      <ScoreControls {...props} {...updates} />
    </TamaguiTestProvider>
  );
  const renderer = actCreate(tree());
  return {
    renderer,
    increment,
    decrement,
    animate,
    rerender: (updates: Partial<typeof props>) => act(() => renderer.update(tree(updates))),
  };
}

describe("ScoreControls editability", () => {
  it("disables manual score handlers and button animations", () => {
    const { renderer, increment, decrement, animate } = renderScoreControls({ disabled: true });
    const buttons = renderer.root.findAllByType(ShellActionButton);
    expect(buttons).toHaveLength(4);
    expect(buttons.every((button) => button.props.disabled === true)).toBe(true);
    buttons.forEach((button) => {
      const target = button.find((node) => typeof node.type === "string" && node.props.accessibilityRole === "button");
      expect(target.props.accessibilityState.disabled).toBe(true);
      expect(target.props.onPress).toBeUndefined();
    });
    expect(increment).not.toHaveBeenCalled();
    expect(decrement).not.toHaveBeenCalled();
    expect(animate).not.toHaveBeenCalled();
  });

  it("names the team and operation and only permits decrements above zero", () => {
    const { renderer, increment, decrement, animate } = renderScoreControls();
    const buttons = renderer.root.findAllByType(ShellActionButton);
    expect(buttons.map(({ props }) => [props.accessibilityLabel, props.disabled])).toEqual([
      ["Decrease Arsenal score", true],
      ["Increase Arsenal score", false],
      ["Decrease Chelsea score", false],
      ["Increase Chelsea score", false],
    ]);

    buttons[0].props.onPress();
    expect(decrement).not.toHaveBeenCalled();
    expect(animate).not.toHaveBeenCalled();
    buttons[1].props.onPress();
    buttons[2].props.onPress();
    expect(increment).toHaveBeenCalledWith("match-1", "home");
    expect(decrement).toHaveBeenCalledWith("match-1", "away");
    expect(animate).toHaveBeenCalledTimes(2);
  });

  it("renders provider values without score actions or manual feedback", () => {
    const { renderer } = renderScoreControls({ isApiControlledMatch: true });
    expect(renderer.root.findAllByType(ShellActionButton)).toHaveLength(0);
    expect(renderer.root.findAllByProps({ accessibilityLiveRegion: "polite" })).toHaveLength(0);
    expect(renderer.root.findAllByType(Text).map(({ props }) => props.children)).toEqual(["2", ":", "3"]);
  });

  it("announces changed manual totals on iOS without announcing initial or repeated scores", () => {
    const platform = jest.replaceProperty(Platform, "OS", "ios");
    const announce = jest.spyOn(AccessibilityInfo, "announceForAccessibilityWithOptions")
      .mockImplementation(() => undefined);
    try {
      const { rerender } = renderScoreControls();
      expect(announce).not.toHaveBeenCalled();

      rerender({ homeGoals: 1 });
      expect(announce).toHaveBeenCalledWith("Arsenal 1, Chelsea 1", { queue: true });

      rerender({ homeGoals: 1, disabled: true });
      rerender({ matchId: "match-2", homeGoals: 2 });
      expect(announce).toHaveBeenCalledTimes(1);
    } finally {
      announce.mockRestore();
      platform.restore();
    }
  });
});
