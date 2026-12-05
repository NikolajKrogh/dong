import React from "react";
import { View, useWindowDimensions } from "react-native";
import { IconButton, Text } from "react-native-paper";
import { ModalFrame, ModalScrollRegion } from "../../components/ui/ModalFrame";
import { useColors } from "../../styles/theme";
import { PickerTheme } from "./PickerTheme";

export function PickerDialog({
  title,
  onDismiss,
  children,
  calendar = false,
  testID,
}: {
  title: string;
  onDismiss: () => void;
  children: React.ReactNode;
  calendar?: boolean;
  testID?: string;
}) {
  const colors = useColors();
  const { height } = useWindowDimensions();
  return (
    <PickerTheme>
      <ModalFrame
        title={title}
        animationType="fade"
        onRequestClose={onDismiss}
        overlayStyle={{
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          padding: 16,
          backgroundColor: colors.backgroundModalOverlay,
        }}
        onBackdropPress={onDismiss}
        panel={{
          testID,
          width: "100%",
          maxWidth: calendar ? 400 : 640,
          maxHeight: "100%",
          height: calendar ? Math.max(0, Math.min(520, height - 48)) : undefined,
          borderRadius: 28,
          overflow: "hidden",
          paddingBottom: 16,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            paddingLeft: 24,
          }}
        >
          <Text accessibilityRole="header" variant="titleMedium" style={{ flex: 1 }}>
            {title}
          </Text>
          <IconButton
            icon="close"
            accessibilityLabel="Close"
            onPress={onDismiss}
          />
        </View>
        {calendar ? children : <ModalScrollRegion>{children}</ModalScrollRegion>}
      </ModalFrame>
    </PickerTheme>
  );
}
