import { Ionicons } from "@expo/vector-icons";
import React, { useLayoutEffect, useRef, useState } from "react";
import { Platform, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Sheet, Button, Text, XStack, YStack } from "tamagui";

import { useReducedMotion } from "../../platform/animation/useReducedMotion";
import { useColors } from "../../styles/theme";
import { GoalNotificationSettings } from "./GoalNotificationSettings";
import type { useGoalNotifications } from "./useGoalNotifications";

interface GameActionsSheetProps {
  open: boolean;
  position: number;
  onPositionChange: (position: number) => void;
  onOpenChange: (open: boolean) => void;
  onHome: () => void;
  onBackToSetup: () => void;
  configurationLabel?: string;
  onEndGame: () => void;
  onLeaveGame?: () => void;
  showLeaveGame?: boolean;
  showEndGame: boolean;
  closeButton: React.ReactNode;
  goalNotifications?: ReturnType<typeof useGoalNotifications>;
}

interface ActionRowProps {
  testID: string;
  label: string;
  icon: "home-outline" | "settings-outline" | "flag-outline" | "exit-outline" | "notifications-outline";
  iconColor: string;
  accessory?: React.ReactNode;
  descriptionId?: string;
  buttonRef?: React.Ref<React.ComponentRef<typeof Button>>;
  danger?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

const ActionRow: React.FC<ActionRowProps> = ({
  testID,
  label,
  icon,
  iconColor,
  accessory,
  descriptionId,
  buttonRef,
  danger = false,
  disabled = false,
  onPress,
}) => (
  <Button
    {...(Platform.OS === "web" ? { "aria-label": label, "aria-describedby": descriptionId } : { accessibilityRole: "button", accessibilityLabel: label })}
    backgroundColor={danger ? "$dangerLight" : "$backgroundLight"}
    borderRadius="$4"
    borderWidth={0}
    disabled={disabled}
    minHeight="$12"
    onPress={disabled ? undefined : onPress}
    paddingHorizontal="$4"
    pressStyle={{ opacity: 0.82 }}
    ref={buttonRef}
    testID={testID}
    unstyled
    width="100%"
  >
    <XStack alignItems="center" flex={1} gap="$4">
      <Ionicons color={iconColor} name={icon} size={24} accessible={false} aria-hidden />
      <Text
        color={danger && !disabled ? "$dangerForeground" : "$color"}
        flex={1}
        fontSize="$4"
        fontWeight="600"
      >
        {label}
      </Text>
      {accessory}
    </XStack>
  </Button>
);

type GameActionRowsProps = Pick<GameActionsSheetProps,
  "configurationLabel" | "onBackToSetup" | "onEndGame" | "onHome" | "onLeaveGame" | "showEndGame" | "showLeaveGame"
> & { notificationAction: React.ReactNode };

function GameActionRows({
  configurationLabel = "Setup",
  notificationAction,
  onBackToSetup,
  onEndGame,
  onHome,
  onLeaveGame,
  showEndGame,
  showLeaveGame,
}: GameActionRowsProps) {
  const colors = useColors();
  return (
    <>
      <ActionRow
        icon="home-outline"
        iconColor={colors.textMuted}
        label="Home"
        onPress={onHome}
        testID="FooterHomeButton"
      />
      <ActionRow
        icon="settings-outline"
        iconColor={colors.textMuted}
        label={configurationLabel}
        onPress={onBackToSetup}
        testID="FooterSetupButton"
      />
      {notificationAction}
      {showLeaveGame && onLeaveGame ? (
        <ActionRow
          danger
          icon="exit-outline"
          iconColor={colors.dangerForeground}
          label="Leave Game"
          onPress={onLeaveGame}
          testID="FooterLeaveGameButton"
        />
      ) : null}
      <ActionRow
        danger
        disabled={!showEndGame}
        icon="flag-outline"
        iconColor={showEndGame ? colors.dangerForeground : colors.textMuted}
        label="End Game"
        onPress={onEndGame}
        testID="FooterEndGameButton"
      />
      {!showEndGame ? (
        <Text
          color="$color"
          fontSize="$2"
          opacity={0.7}
          testID="GameActionsEndGameHint"
        >
          Only the host of an active, synced game can end it.
        </Text>
      ) : null}
    </>
  );
}

function GameActionsSheetHeader({ backButtonRef, closeButton, notificationsOpen, onBack }: {
  backButtonRef: React.Ref<React.ComponentRef<typeof Button>>;
  closeButton: React.ReactNode;
  notificationsOpen: boolean;
  onBack: () => void;
}) {
  const colors = useColors();
  return (
    <XStack
      alignItems="center"
      alignSelf="center"
      flexShrink={0}
      gap="$2"
      maxWidth={560}
      paddingHorizontal="$4"
      paddingVertical="$2"
      testID="GameActionsSheetHeader"
      width="100%"
    >
      {notificationsOpen && (
        <Button
          ref={backButtonRef}
          aria-label="Back to game actions"
          alignItems="center"
          justifyContent="center"
          borderRadius="$3"
          focusVisibleStyle={{ outlineWidth: 2, outlineStyle: "solid", outlineColor: "$primaryFocus" }}
          height={44}
          onPress={onBack}
          pressStyle={{ opacity: 0.82 }}
          unstyled
          width={44}
        >
          <Ionicons color={colors.primaryDark} name="arrow-back" size={24} accessible={false} aria-hidden />
        </Button>
      )}
      <Text
        color="$color"
        flex={1}
        fontFamily="$body"
        fontSize="$5"
        fontWeight="700"
        {...(Platform.OS === "web" ? { role: "heading", "aria-level": 1 } : { accessibilityRole: "header" })}
        testID="GameActionsSheetTitle"
      >
        {notificationsOpen ? "Goal notifications" : "Game actions"}
      </Text>
      {closeButton}
    </XStack>
  );
}

const GameActionsSheet: React.FC<GameActionsSheetProps> = ({
  open,
  position,
  onPositionChange,
  onOpenChange,
  closeButton,
  goalNotifications,
  ...actionProps
}) => {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const reduceMotion = useReducedMotion();
  // Keep the viewport-relative header position independent of the active pane.
  const sheetHeight = Math.min(420, Math.floor((height - insets.top) * 0.8));
  const [showNotifications, setShowNotifications] = useState(false);
  const backButton = useRef<React.ComponentRef<typeof Button>>(null);
  const notificationRow = useRef<React.ComponentRef<typeof Button>>(null);
  const returnFocusToRow = useRef(false);
  const activeNotifications = showNotifications ? goalNotifications : undefined;
  const notificationsOpen = Boolean(activeNotifications);
  let notificationStatus: string | undefined;
  if (goalNotifications?.status === "registered") {
    notificationStatus = goalNotifications.isEnabledForCurrentGame ? "On" : "Off";
  }
  else if (goalNotifications?.status === "ready") notificationStatus = "Off";

  useLayoutEffect(() => {
    if (Platform.OS !== "web") return;
    if (notificationsOpen) {
      backButton.current?.focus();
    } else if (returnFocusToRow.current) {
      returnFocusToRow.current = false;
      notificationRow.current?.focus();
    }
  }, [notificationsOpen]);
  const bottomPadding =
    Math.max(insets.bottom, Platform.OS === "android" ? 24 : 0) + 16;

  return (
    <Sheet
      dismissOnOverlayPress
      dismissOnSnapToBottom
      modal
      onOpenChange={onOpenChange}
      onPositionChange={onPositionChange}
      open={open}
      position={position}
      snapPoints={[sheetHeight]}
      snapPointsMode="constant"
      transitionConfig={reduceMotion ? { type: "timing", duration: 0 } : undefined}
    >
      <Sheet.Overlay backgroundColor={colors.backgroundModalOverlay} />
      <Sheet.Frame
        alignItems="stretch"
        backgroundColor="$surface"
        borderTopLeftRadius="$6"
        borderTopRightRadius="$6"
        testID="GameActionsSheetFrame"
        width="100%"
      >
        <Sheet.Handle
          alignSelf="center"
          hitSlop={12}
          marginHorizontal={0}
          marginTop="$2"
          testID="GameActionsSheetHandle"
          width={48}
        />
        <GameActionsSheetHeader
          backButtonRef={backButton}
          closeButton={closeButton}
          notificationsOpen={notificationsOpen}
          onBack={() => {
            returnFocusToRow.current = true;
            setShowNotifications(false);
          }}
        />
        <Sheet.ScrollView key={notificationsOpen ? "notifications" : "actions"} flex={1} width="100%">
          <YStack
            alignSelf="center"
            gap="$2"
            maxWidth={560}
            paddingBottom={bottomPadding}
            paddingHorizontal="$4"
            paddingTop="$2"
            testID="GameActionsSheetContent"
            width="100%"
          >
            {activeNotifications ? (
              <GoalNotificationSettings controls={activeNotifications} />
            ) : (
              <GameActionRows
                {...actionProps}
                notificationAction={
                  goalNotifications && (
                    <ActionRow
                      accessory={
                        <XStack alignItems="center" gap="$2">
                          {notificationStatus && <Text id="game-notification-status" color="$textMuted" fontSize="$2">{notificationStatus}</Text>}
                          <Ionicons color={colors.textMuted} name="chevron-forward" size={18} accessible={false} aria-hidden />
                        </XStack>
                      }
                      buttonRef={notificationRow}
                      descriptionId={notificationStatus ? "game-notification-status" : undefined}
                      icon="notifications-outline"
                      iconColor={colors.textMuted}
                      label="Goal notifications"
                      onPress={() => {
                        goalNotifications.openSettings();
                        setShowNotifications(true);
                      }}
                      testID="FooterGoalNotificationsButton"
                    />
                  )
                }
              />
            )}
          </YStack>
        </Sheet.ScrollView>
      </Sheet.Frame>
    </Sheet>
  );
};

export default GameActionsSheet;
