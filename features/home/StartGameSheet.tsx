import React, { useRef } from "react";
import { Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import AppIcon, { type AppIconName } from "../../components/ui/AppIcon";
import { ModalFrame, ModalScrollRegion } from "../../components/ui/ModalFrame";
import createStyles from "./homeStyles";
import { useColors } from "../../styles/theme";

interface StartGameSheetProps {
  visible: boolean;
  busy: boolean;
  error: string | null;
  signedIn: boolean;
  onClose: () => void;
  onDismiss: () => void;
  onLocal: () => void;
  onHost: () => void;
  onJoin: () => void;
}

export function StartGameSheet({ visible, busy, error, signedIn, onClose, onDismiss, onLocal, onHost, onJoin }: StartGameSheetProps): React.ReactElement {
  const colors = useColors();
  const styles = createStyles(colors);
  const insets = useSafeAreaInsets();
  const closeButton = useRef<View>(null);
  const title = "Start New Game";
  const options: { label: string; description: string; icon: AppIconName; testID: string; onPress: () => void }[] = [
    { label: "Play on this device", description: "Everyone plays together on one device", icon: "people", testID: "home-play-local", onPress: onLocal },
    { label: busy ? "Creating Room…" : "Host a room", description: signedIn ? "Invite others to play on their phones" : "Sign in to invite others to play", icon: "git-network", testID: "home-create-room-button", onPress: onHost },
    { label: "Join a room", description: "Enter a room code", icon: "exit-outline", testID: signedIn ? "home-join-registered-button" : "home-join-room-button", onPress: onJoin },
  ];

  return (
    <ModalFrame
      title={title}
      visible={visible}
      animationType="slide"
      onRequestClose={busy ? undefined : onClose}
      onDismiss={onDismiss}
      onShow={() => closeButton.current?.focus()}
      overlayStyle={styles.sheetOverlay}
      onBackdropPress={busy ? undefined : onClose}
      panel={{
        width: "100%",
        maxWidth: 560,
        maxHeight: "90%",
        paddingHorizontal: "$4",
        paddingBottom: Math.max(insets.bottom, 16),
        borderTopLeftRadius: "$8",
        borderTopRightRadius: "$8",
        testID: "home-start-game-sheet",
      }}
    >
      <View style={styles.sheetHandle} />
      <View style={styles.sheetHeader}>
        <Text accessibilityRole="header" style={styles.sessionTitle}>{title}</Text>
        <Pressable ref={closeButton} accessibilityRole="button" accessibilityLabel="Close game choices" disabled={busy}
          onPress={onClose} style={styles.sheetClose}>
          <AppIcon name="close" size={24} color={colors.textMuted} />
        </Pressable>
      </View>
      <ModalScrollRegion showsVerticalScrollIndicator={false} contentContainerStyle={styles.gameChoices}>
        {options.map(option => (
          <Pressable key={option.testID} testID={option.testID} accessibilityRole="button"
            accessibilityLabel={option.label} accessibilityHint={option.description}
            accessibilityState={{ disabled: busy, busy }} disabled={busy} onPress={option.onPress}
            style={({ pressed }) => [styles.gameChoice, pressed && { opacity: 0.75 }]}>
            <AppIcon name={option.icon} size={26} color={colors.primary} />
            <View style={styles.gameChoiceCopy}>
              <Text style={styles.gameChoiceTitle}>{option.label}</Text>
              <Text style={styles.gameChoiceDescription}>{option.description}</Text>
            </View>
            <AppIcon name="chevron-forward" size={22} color={colors.primary} />
          </Pressable>
        ))}
        {error ? <Text accessibilityRole="alert" style={styles.createRoomError}>{error}</Text> : null}
      </ModalScrollRegion>
    </ModalFrame>
  );
}
