import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Platform } from "react-native";
import { Button, XStack, YStack } from "tamagui";
import { useColors } from "../../styles/theme";
import { androidElevationFallback, hexWithAlpha } from "../../styles/shadows";
import GameActionsSheet from "./GameActionsSheet";
import type { useGoalNotifications } from "./useGoalNotifications";
import { TaskOverlay } from "../../platform/navigation/taskNavigation";

/**
 * Props for FooterButtons.
 * @interface
 */
interface FooterButtonsProps {
  /** Invoked before navigating Home without ending participation. */
  onHome?: () => void;
  /** Invoked when user selects Back to Setup. */
  onBackToSetup: () => void;
  configurationLabel?: string;
  /** Invoked when user selects End Game. */
  onEndGame: () => void;
  onLeaveGame?: () => void;
  showLeaveGame?: boolean;
  /** Only the current multiplayer host can use this action. */
  showEndGame?: boolean;
  goalNotifications?: ReturnType<typeof useGoalNotifications>;
}

/**
 * Floating action menu providing navigation (Home, Setup) and End Game trigger.
 * @component
 * @param {FooterButtonsProps} props Component props.
 * @returns {React.ReactElement} Footer menu UI.
 * @description Renders the floating menu trigger and delegates action-sheet behavior to GameActionsSheet.
 */
const FooterButtons: React.FC<FooterButtonsProps> = ({
  onHome,
  onBackToSetup,
  configurationLabel = "Setup",
  onEndGame,
  onLeaveGame,
  showLeaveGame = false,
  showEndGame = true,
  goalNotifications,
}) => {
  const router = useRouter();
  const colors = useColors();
  const [menuVisible, setMenuVisible] = useState(false);
  const [sheetPosition, setSheetPosition] = useState(0);
  const openMenu = () => {
    setSheetPosition(0);
    setMenuVisible(true);
  };

  const closeMenu = () => {
    setMenuVisible(false);
  };

  const renderToggle = (inSheet: boolean, onPress: () => void) => (
    <Button
      unstyled
      testID={inSheet ? "GameProgressSheetMenuButton" : "GameProgressMenuButton"}
      width={50}
      height={50}
      borderRadius={32}
      backgroundColor={colors.primary}
      justifyContent="center"
      alignItems="center"
      boxShadow={`0px 2px 3px ${hexWithAlpha(colors.black, 0.2)}`}
      style={androidElevationFallback(3)}
      pressStyle={{ opacity: 0.2 }}
      focusVisibleStyle={{ outlineColor: "$primaryFocus", outlineWidth: 2, outlineStyle: "solid", outlineOffset: 2 }}
      onPress={onPress}
      {...(Platform.OS === "web"
        ? {
            "aria-label": inSheet ? "Close game actions" : "Open game actions",
            "aria-hidden": !inSheet && menuVisible,
          }
        : {
            accessibilityRole: "button",
            accessibilityLabel: inSheet ? "Close game actions" : "Open game actions",
            accessibilityElementsHidden: !inSheet && menuVisible,
            importantForAccessibility: !inSheet && menuVisible ? "no-hide-descendants" : "auto",
          })}
      disabled={!inSheet && menuVisible}
    >
      <Ionicons name={inSheet ? "close" : "menu"} size={24} color={colors.white} accessible={false} aria-hidden />
    </Button>
  );

  return (
    <YStack position="relative">
      <TaskOverlay open={menuVisible} onClose={closeMenu} fallbackHref="/gameProgress"
        returnFocusId="GameProgressMenuButton">
        {({ open, dismiss, runAfterDismiss }) => <GameActionsSheet
          onBackToSetup={() => runAfterDismiss(onBackToSetup)}
          configurationLabel={configurationLabel}
          onEndGame={() => runAfterDismiss(onEndGame)}
          onLeaveGame={onLeaveGame ? () => runAfterDismiss(onLeaveGame) : undefined}
          showLeaveGame={showLeaveGame}
          onHome={() => runAfterDismiss(() => {
            onHome?.();
            router.dismissTo("/");
          })}
          onOpenChange={(nextOpen: boolean) => { if (!nextOpen) dismiss(); }}
          onPositionChange={setSheetPosition}
          open={open}
          position={sheetPosition}
          showEndGame={showEndGame}
          goalNotifications={goalNotifications}
          floatingToggle={renderToggle(true, dismiss)}
        />}
      </TaskOverlay>

      <XStack paddingVertical={12} paddingHorizontal={24}>
        {renderToggle(false, openMenu)}
      </XStack>
    </YStack>
  );
};

export default FooterButtons;
