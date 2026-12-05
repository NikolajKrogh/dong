import React, { useId } from "react";
import { Platform } from "react-native";
import { Text, YStack } from "tamagui";

import type { ActiveGameRoomSync } from "../rooms/useActiveGameRoomSync";
import { TaskOverlay } from "../../platform/navigation/taskNavigation";
import { ShellActionButton } from "../../components/ui";
import { ModalFrame, ModalScrollRegion } from "../../components/ui/ModalFrame";
import { useColors } from "../../styles/theme";
import { spacing } from "../../styles/typeAndSpacing";

interface RoomStatusModalProps {
  visible: boolean;
  onClose: () => void;
  onHome?: () => void;
  activeGame: ActiveGameRoomSync;
}

export default function RoomStatusModal({ visible, onClose, onHome, activeGame }: RoomStatusModalProps): React.ReactElement {
  const colors = useColors();
  const closeButtonId = useId();
  const permitted = activeGame.status === "ready" || activeGame.status === "refreshing";
  const snapshot = permitted ? activeGame.snapshot : null;
  let message: string;
  switch (activeGame.status) {
    case "hydrating":
      message = "Loading your room status...";
      break;
    case "ended":
      message = "This room has ended. Return Home to start or join another game.";
      break;
    case "access_lost":
      message = "Your room access has expired. Return Home to join again.";
      break;
    default:
      message = snapshot
        ? "Room status is read-only here. The host manages configuration."
        : "Room status is unavailable. Close this view and retry when connected.";
  }

  return (
    <TaskOverlay
      open={visible}
      onClose={onClose}
      fallbackHref="/gameProgress"
      returnFocusId="GameProgressMenuButton"
    >
      {({ open, dismiss, runAfterDismiss }) => (
        <ModalFrame
          title="Room status"
          visible={open}
          animationType="fade"
          onRequestClose={dismiss}
          onShow={Platform.OS === "web" ? () => {
            // Game Actions may still have its scheduled opener restoration.
            requestAnimationFrame(() => document.getElementById(closeButtonId)?.focus());
          } : undefined}
          overlayStyle={{
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
            backgroundColor: colors.backgroundModalOverlay,
            padding: spacing[4],
          }}
          panel={{
            backgroundColor: "$background",
            borderRadius: "$6",
            padding: "$5",
            maxWidth: 480,
            width: "100%",
            maxHeight: "90%",
          }}
        >
          <ModalScrollRegion>
            <YStack gap="$3" testID="GameRoomStatus">
              <Text
                color="$color"
                fontSize="$5"
                fontWeight="700"
                {...(Platform.OS === "web" ? { role: "heading", "aria-level": 1 } : { accessibilityRole: "header" })}
              >
                Room status
              </Text>
              <Text color="$color">{message}</Text>
              {snapshot ? <>
                <Text color="$color">Game: {snapshot.state.replaceAll("_", " ")}</Text>
                <Text color="$color">{snapshot.participants.length} players / {snapshot.matches.length} matches</Text>
              </> : null}
              <ShellActionButton id={closeButtonId} label="Close room status" onPress={dismiss} />
              {onHome ? <ShellActionButton label="Home" variant="surface" onPress={() => runAfterDismiss(onHome)} /> : null}
            </YStack>
          </ModalScrollRegion>
        </ModalFrame>
      )}
    </TaskOverlay>
  );
}
