import { Text } from "react-native";
import { act } from "react-test-renderer";
import { Tabs } from "tamagui";
import { ModalTabBar } from "../../../../features/game-progress/MatchQuickActionsModal/ModalTabBar";
import { createStyles } from "../../../../features/game-progress/MatchQuickActionsModal/styles";
import { getCurrentColors } from "../../../../styles/theme";
import { actCreate } from "../../../../test-utils/render";
import { TamaguiTestProvider } from "../../../../test-utils/tamagui";

const styles = createStyles(getCurrentColors(), 390, 844, false, 1);

function renderTabs(hasStatistics: boolean) {
  return (
    <TamaguiTestProvider>
      <ModalTabBar
        overview={<Text>Score</Text>}
        statistics={hasStatistics ? <Text>Shots on Goal</Text> : null}
        styles={styles}
      />
    </TamaguiTestProvider>
  );
}

it("keeps Overview available when statistics disappear and selects it when tabs return", () => {
  const renderer = actCreate(renderTabs(true));
  const findTabs = () => renderer.root.findByType(Tabs);
  expect(findTabs().props.value).toBe("overview");
  act(() => findTabs().props.onValueChange("statistics"));
  expect(findTabs().props.value).toBe("statistics");

  act(() => renderer.update(renderTabs(false)));
  expect(renderer.root.findAllByType(Tabs)).toHaveLength(0);
  expect(renderer.root.findAllByType(Text).map(({ props }) => props.children)).toEqual([
    "Overview",
    "Score",
  ]);

  act(() => renderer.update(renderTabs(true)));
  expect(findTabs().props.value).toBe("overview");
});
