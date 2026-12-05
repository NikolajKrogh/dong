import React from "react";
import TestRenderer from "react-test-renderer";
import { actCreate } from "../../../test-utils/render";
import { TouchableOpacity, View } from "react-native";

const mockUseWindowDimensions = jest.fn(() => ({
  width: 390,
  height: 844,
  scale: 1,
  fontScale: 1,
}));

const mockPlatformSwipeTabs = jest.fn(
  ({ children }: { children: React.ReactNode }) => {
    const ReactLocal = require("react");
    return ReactLocal.createElement(View, null, children);
  },
);

jest.mock("../../../platform", () => ({
  PlatformSwipeTabs: mockPlatformSwipeTabs,
}));

jest.mock("react-native", () => ({
  Platform: { OS: "web", select: (o: Record<string, unknown>) => o.web ?? o.default },
  Text: "Text",
  TouchableOpacity: "TouchableOpacity",
  View: "View",
  useWindowDimensions: () => mockUseWindowDimensions(),
}));

jest.mock("tamagui", () => {
  const { Text, View } = require("react-native");
  return { Text, XStack: View, styled: (component: React.ElementType) => component };
});

jest.mock("../../../styles/theme", () => ({
  useColors: () => ({
    primary: "#123456",
    textMuted: "#666666",
  }),
}));

jest.mock("../../../features/game-progress/gameProgressStyles", () => ({
  createGameProgressStyles: () => ({
    tabNavContainer: {},
    tabBarContainer: {},
    tabBarContainerWide: { testStyle: "tabBarContainerWide" },
    tabNavContentContainer: {},
    tabPage: {},
  }),
}));

jest.mock("@expo/vector-icons", () => ({
  Ionicons: () => null,
}));

describe("TabNavigation platform adoption", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseWindowDimensions.mockReturnValue({
      width: 390,
      height: 844,
      scale: 1,
      fontScale: 1,
    });
  });

  it("keeps visible tab buttons available alongside the shared swipe adapter", () => {
    const setActiveTab = jest.fn();
    const GameProgressTabs =
      require("../../../features/game-progress/GameProgressTabs").default;

    const renderer = actCreate(
      React.createElement(
        GameProgressTabs,
        {
          activeTab: "matches",
          setActiveTab,
          matchesCount: 2,
          playersCount: 4,
        },
        React.createElement(View, { key: "matches" }),
        React.createElement(View, { key: "players" }),
      ),
    );

    expect(mockPlatformSwipeTabs).toHaveBeenCalledWith(
      expect.objectContaining({ activeIndex: 0 }),
      undefined,
    );

    const buttons = renderer.root.findAllByType(TouchableOpacity);

    TestRenderer.act(() => {
      buttons[1].props.onPress();
    });

    expect(setActiveTab).toHaveBeenCalledWith("players");
    TestRenderer.act(() => {
      renderer.unmount();
    });
  });

  it("adds explicit wide-layout treatment for desktop-width tabs", () => {
    mockUseWindowDimensions.mockReturnValue({
      width: 1280,
      height: 900,
      scale: 1,
      fontScale: 1,
    });

    const setActiveTab = jest.fn();
    const GameProgressTabs =
      require("../../../features/game-progress/GameProgressTabs").default;

    const renderer = actCreate(
      React.createElement(
        GameProgressTabs,
        {
          activeTab: "matches",
          setActiveTab,
          matchesCount: 2,
          playersCount: 4,
        },
        React.createElement(View, { key: "matches" }),
        React.createElement(View, { key: "players" }),
      ),
    );

    const tabBarContainer = renderer.root.findByProps({
      testID: "GameProgressTabBarContainer",
    });
    expect(tabBarContainer.props.style).toEqual([
      {},
      { testStyle: "tabBarContainerWide" },
    ]);
    const tabs = renderer.root.findAllByType(TouchableOpacity);
    expect(tabs.map((tab) => tab.props.active)).toEqual([true, false]);
    TestRenderer.act(() => {
      renderer.unmount();
    });
  });
});
