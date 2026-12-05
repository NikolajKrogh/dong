import React from "react";
import { Ionicons } from "@expo/vector-icons";
import TestRenderer from "react-test-renderer";

import { actCreate as createRenderer } from "../../../test-utils/render";
import { TamaguiTestProvider } from "../../../test-utils/tamagui";
import FooterButtons from "../../../features/game-progress/FooterButtons";

function actCreate(element: React.ReactElement): TestRenderer.ReactTestRenderer {
  return createRenderer(React.createElement(TamaguiTestProvider, null, element));
}

jest.mock("../../../platform/navigation/taskNavigation", () => ({
  TaskOverlay: ({ open, onClose, children }: any) => children({
    open, dismiss: onClose, runAfterDismiss: (action: () => void) => { onClose(); action(); },
  }),
}));

const mockPush = jest.fn();
let mockGameActionsSheetProps: Record<string, any> = {};

jest.mock("expo-router", () => ({
  useRouter: () => ({ push: mockPush, dismissTo: mockPush }),
}));

jest.mock("@expo/vector-icons", () => ({
  Ionicons: () => null,
}));

jest.mock("../../../styles/theme", () => ({
  ...jest.requireActual("../../../styles/theme"),
  useColors: () => ({
    backgroundModalOverlay: "rgba(0,0,0,.5)",
    surface: "#fff",
    textMuted: "#666",
    danger: "#c00",
    white: "#fff",
    black: "#000",
    primary: "#08f",
  }),
}));

jest.mock("../../../features/game-progress/GameActionsSheet", () => {
  const ReactModule = jest.requireActual("react") as typeof React;

  return (props: Record<string, any>) => {
    mockGameActionsSheetProps = props;

    return props.open
      ? ReactModule.createElement(
          "View",
          { testID: "GameActionsSheetMock" },
          ReactModule.createElement("View", {
            testID: "GameActionsSheetFrame",
          }),
          props.floatingToggle,
        )
      : null;
  };
});

describe("FooterButtons", () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockGameActionsSheetProps = {};
  });

  it("opens and closes the extracted game-actions sheet", () => {
    const renderer = actCreate(
      React.createElement(FooterButtons, {
        onBackToSetup: jest.fn(),
        onEndGame: jest.fn(),
      }),
    );

    expect(mockGameActionsSheetProps.open).toBe(false);
    expect(mockGameActionsSheetProps.position).toBe(0);
    const opener = renderer.root.findByProps({ testID: "GameProgressMenuButton" });
    expect(opener.findByType(Ionicons).props.name).toBe("menu");
    expect(opener.props.width).toBeGreaterThanOrEqual(44);
    expect(opener.props.height).toBeGreaterThanOrEqual(44);

    TestRenderer.act(() => {
      renderer.root.findByProps({ testID: "GameProgressMenuButton" }).props.onPress();
    });
    expect(mockGameActionsSheetProps.open).toBe(true);
    expect(mockGameActionsSheetProps.position).toBe(0);
    expect(renderer.root.findByProps({ testID: "GameActionsSheetFrame" })).toBeDefined();
    expect(renderer.root.findByProps({ testID: "GameProgressMenuButton" }).props.disabled).toBe(true);
    const closer = renderer.root.findByProps({ testID: "GameProgressSheetMenuButton" });
    expect(closer.props.disabled).toBe(false);
    expect(closer.findByType(Ionicons).props.name).toBe("close");

    TestRenderer.act(() => {
      renderer.root.findByProps({ testID: "GameProgressSheetMenuButton" }).props.onPress();
    });
    expect(mockGameActionsSheetProps.open).toBe(false);
    expect(renderer.root.findAllByProps({ testID: "GameActionsSheetFrame" })).toHaveLength(0);

    TestRenderer.act(() => {
      renderer.root.findByProps({ testID: "GameProgressMenuButton" }).props.onPress();
      mockGameActionsSheetProps.onOpenChange(false);
    });
    expect(mockGameActionsSheetProps.open).toBe(false);
  });

  it("dismisses the overlay and invokes the end-game callback", () => {
    const onEndGame = jest.fn();
    const renderer = actCreate(
      React.createElement(FooterButtons, {
        onBackToSetup: jest.fn(),
        onEndGame,
      }),
    );

    TestRenderer.act(() => {
      renderer.root.findByProps({ testID: "GameProgressMenuButton" }).props.onPress();
    });

    TestRenderer.act(() => {
      mockGameActionsSheetProps.onEndGame();
    });

    expect(onEndGame).toHaveBeenCalledTimes(1);
    expect(mockGameActionsSheetProps.open).toBe(false);
  });

  it("dismisses the overlay and invokes the leave callback", () => {
    const onLeaveGame = jest.fn();
    const renderer = actCreate(React.createElement(FooterButtons, {
      onBackToSetup: jest.fn(), onEndGame: jest.fn(), onLeaveGame, showLeaveGame: true,
    }));
    TestRenderer.act(() => {
      renderer.root.findByProps({ testID: "GameProgressMenuButton" }).props.onPress();
      mockGameActionsSheetProps.onLeaveGame();
    });
    expect(onLeaveGame).toHaveBeenCalledTimes(1);
    expect(mockGameActionsSheetProps.open).toBe(false);
  });
});
