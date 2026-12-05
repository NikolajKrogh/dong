import React from "react";
import { Animated } from "react-native";

import { ShellActionButton } from "../../../components/ui/ShellActionButton";
import { TamaguiTestProvider } from "../../../test-utils/tamagui";
import { actCreate } from "../../../test-utils/render";
import { ScoreControls } from "../../../features/game-progress/MatchQuickActionsModal/ScoreControls";

jest.mock("@expo/vector-icons", () => ({
  Ionicons: () => null,
}));

describe("ScoreControls editability", () => {
  it("disables manual score handlers and button animations", () => {
    const increment = jest.fn();
    const decrement = jest.fn();
    const animate = jest.fn();
    const value = () => new Animated.Value(1);
    const renderer = actCreate(
      <TamaguiTestProvider>
        <ScoreControls
          matchId="match-1"
          homeGoals={0}
          awayGoals={0}
          isApiControlledMatch={false}
          liveHomeScore={0}
          liveAwayScore={0}
          goalValueAnimHome={value()}
          goalValueAnimAway={value()}
          incrementAnimHome={value()}
          decrementAnimHome={value()}
          incrementAnimAway={value()}
          decrementAnimAway={value()}
          animateButtonPress={animate}
          handleGoalIncrement={increment}
          handleGoalDecrement={decrement}
          disabled
          styles={{
            goalActions: {},
            teamGoalControls: {},
            goalCounter: {},
            goalValue: {},
          } as never}
        />
      </TamaguiTestProvider>,
    );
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
});
