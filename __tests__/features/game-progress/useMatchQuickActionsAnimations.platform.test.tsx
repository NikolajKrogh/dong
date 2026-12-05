import React from "react";
import { Animated } from "react-native";
import { act } from "react-test-renderer";

import { useMatchQuickActionsAnimations } from "../../../features/game-progress/useMatchQuickActionsAnimations";
import { actCreate } from "../../../test-utils/render";

let mockReduceMotion = false;
jest.mock("../../../platform/animation/useReducedMotion", () => ({
  useReducedMotion: () => mockReduceMotion,
}));

function Probe({ goals }: { goals: number }) {
  const values = useMatchQuickActionsAnimations({
    isVisible: true,
    match: { id: "m1", homeTeam: "Arsenal", awayTeam: "Chelsea", homeGoals: goals, awayGoals: 0 },
    liveMatchData: undefined,
    isApiControlledMatch: false,
  });
  return React.createElement("MotionProbe", values);
}

afterEach(() => jest.restoreAllMocks());

it("skips score and button pulses in reduced motion without replaying missed scores", () => {
  const timing = jest.spyOn(Animated, "timing");
  mockReduceMotion = true;
  const renderer = actCreate(<Probe goals={0} />);
  const probe = () => renderer.root.findByType("MotionProbe" as React.ElementType).props;
  act(() => renderer.update(<Probe goals={1} />));
  act(() => probe().animateButtonPress(probe().incrementAnimHome));
  expect(timing).not.toHaveBeenCalled();

  mockReduceMotion = false;
  act(() => renderer.update(<Probe goals={1} />));
  expect(timing.mock.calls.some(([value]) => value === probe().goalValueAnimHome)).toBe(false);
  act(() => renderer.update(<Probe goals={2} />));
  expect(timing).toHaveBeenCalledWith(probe().goalValueAnimHome, expect.objectContaining({ toValue: 1.3 }));
  act(() => probe().animateButtonPress(probe().incrementAnimHome));
  expect(timing).toHaveBeenCalledWith(probe().incrementAnimHome, expect.objectContaining({ toValue: 0.9 }));
  act(() => renderer.unmount());
});
