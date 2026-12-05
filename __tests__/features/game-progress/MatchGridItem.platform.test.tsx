import { Text, TouchableOpacity } from "react-native";
import MatchGridItem from "../../../features/game-progress/MatchesGrid/MatchGridItem";
import { actCreate } from "../../../test-utils/render";

jest.mock("@expo/vector-icons", () => ({ Ionicons: () => null }));
jest.mock("../../../features/football-matches/TeamBadge", () => ({ TeamBadge: () => null }));

it("shows a known short name and a full-name fallback while keeping the full fixture label", () => {
  const openQuickActions = jest.fn();
  const renderer = actCreate(
    <MatchGridItem
      match={{
        id: "m1",
        homeTeam: "Borussia Mönchengladbach",
        awayTeam: "Brighton & Hove Albion",
        homeGoals: 2,
        awayGoals: 1,
        homeTeamDetails: {
          name: "Borussia Mönchengladbach",
          shortName: "Gladbach",
          sourceTeamId: null,
        },
      }}
      assignedPlayers={[]}
      commonMatchId="m1"
      openQuickActions={openQuickActions}
      liveMatch={{
        id: "m1",
        homeTeam: "Borussia Mönchengladbach",
        awayTeam: "Brighton & Hove Albion",
        homeTeamId: "",
        awayTeamId: "",
        homeScore: 3,
        awayScore: 2,
        isLive: true,
        lifecycle: "live",
        status: "Live",
        minutesPlayed: "64′",
      }}
    />,
  );
  const card = renderer.root.findByType(TouchableOpacity);
  expect(card.props.accessibilityLabel).toBe(
    "Open quick actions for Borussia Mönchengladbach versus Brighton & Hove Albion, 3 to 2, 64′",
  );
  const text = renderer.root.findAllByType(Text).map(({ props }) => props.children);
  expect(text).toEqual(expect.arrayContaining(["Gladbach", "Brighton & Hove Albion", "3", "2", "64′"]));
  card.props.onPress();
  expect(openQuickActions).toHaveBeenCalledWith("m1");
});
