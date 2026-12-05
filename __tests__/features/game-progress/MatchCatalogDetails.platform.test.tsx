import React from "react";
import { Text } from "react-native";
import { Path } from "react-native-svg";
import { actCreate } from "../../../test-utils/render";
import { StatisticsSection } from "../../../features/game-progress/MatchQuickActionsModal/StatisticsSection";
import { createStyles } from "../../../features/game-progress/MatchQuickActionsModal/styles";
import { GoalScorersSection } from "../../../features/game-progress/MatchQuickActionsModal/GoalScorersSection";
import MatchesHeader from "../../../features/game-progress/MatchesGrid/MatchesHeader";
import { colors } from "../../../styles/palette";

jest.mock("@expo/vector-icons", () => ({ Ionicons: () => null }));

const unavailableStats = {
  shotsOnGoal: null,
  shotAttempts: null,
  fouls: null,
  yellowCards: null,
  redCards: null,
  cornerKicks: null,
  possession: null,
};

// Pure rendering of nullable contracts; no authored device interaction or journey.
describe("saved match detail uncertainty", () => {
  it("keeps a healthy header quiet and shows a nonblocking source notice only when supplied", () => {
    const props = { sortField: "homeTeam" as const, sortDirection: "asc" as const, useGridLayout: false, setSortModalVisible: jest.fn(), toggleLayoutMode: jest.fn() };
    const healthy = actCreate(<MatchesHeader {...props} />);
    expect(healthy.root.findAllByType(Text).map(text => text.props.children)).toEqual(["Matches"]);
    const message = "Live scores are delayed. Saved scores are shown.";
    const stale = actCreate(<MatchesHeader {...props} sourceStatusMessage={message} />);
    expect(stale.root.findAllByType(Text).map(text => text.props.children)).toEqual(["Matches", message]);
    expect(stale.root.findByProps({ accessibilityLiveRegion: "polite" })).toBeDefined();
  });
  it("preserves zero counts without drawing possession shares when a side is missing", () => {
    const renderer = actCreate(
      <StatisticsSection homeTeam="Liverpool" awayTeam="Everton"
        homeStats={unavailableStats} awayStats={{ ...unavailableStats, fouls: 0, possession: 56 }}
        styles={createStyles(colors)} />,
    );
    const values = renderer.root.findAllByType(Text).map(text => text.props.children);
    expect(values).toContain("Unavailable");
    expect(values).toContain("0");
    expect(values).toContain("56%");
    expect(values).not.toContain("0%");
    expect(renderer.root.findAllByType(Path)).toHaveLength(1);
  });
  it("shows a single message when a statistics payload has no values", () => {
    const renderer = actCreate(
      <StatisticsSection homeTeam="Liverpool" awayTeam="Everton"
        homeStats={unavailableStats} awayStats={unavailableStats} styles={createStyles(colors)} />,
    );
    expect(renderer.root.findAllByType(Text).map(text => text.props.children))
      .toEqual(["Match statistics are unavailable."]);
  });
  it("distinguishes missing goal details from a complete empty list", () => {
    const missing = actCreate(<GoalScorersSection homeTeamScorers={[]} awayTeamScorers={[]} availability="unavailable" styles={{} as never} />);
    expect(missing.root.findAllByType(Text).map(text => text.props.children)).toContain("Goal details unavailable");
    const complete = actCreate(<GoalScorersSection homeTeamScorers={[]} awayTeamScorers={[]} availability="available" styles={{} as never} />);
    expect(complete.root.findAllByType(Text)).toHaveLength(0);
  });
});
