import React from "react";
import {
  ScrollView,
  StyleSheet,
  View,
  type ModalProps,
  type ScrollViewProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { YStack, type GetProps } from "tamagui";

import { isWebPlatform } from "../../platform/environment";
import { MotionModal } from "../../platform/animation/MotionModal";

interface ModalFrameProps extends Pick<
  ModalProps,
  "animationType" | "visible" | "onRequestClose" | "onDismiss" | "onShow"
> {
  title: string;
  overlayStyle: StyleProp<ViewStyle>;
  onBackdropPress?: () => void;
  panel?: Omit<GetProps<typeof YStack>, "children">;
  children: React.ReactNode;
}

/** React Native Web's Modal supplies the dialog role, focus trap, Escape, and opener restoration. */
export function ModalFrame({
  title,
  overlayStyle,
  onBackdropPress,
  panel,
  children,
  ...modal
}: ModalFrameProps): React.JSX.Element {
  return (
    <MotionModal {...modal} transparent {...(isWebPlatform ? { "aria-label": title } : {})}>
      <View style={overlayStyle}>
        {onBackdropPress ? (
          <View
            style={StyleSheet.absoluteFill}
            onStartShouldSetResponder={() => true}
            onResponderRelease={onBackdropPress}
          />
        ) : null}
        <YStack backgroundColor="$surface" {...panel} {...(isWebPlatform ? {} : { accessibilityViewIsModal: true })}>
          {children}
        </YStack>
      </View>
    </MotionModal>
  );
}

export function ModalScrollRegion({
  label,
  style,
  ...props
}: ScrollViewProps & { label?: string }): React.JSX.Element {
  const webLabel = isWebPlatform ? label : undefined;
  return (
    <ScrollView
      {...props}
      role={webLabel ? "region" : undefined}
      accessibilityLabel={webLabel}
      tabIndex={webLabel ? 0 : undefined}
      style={[{ flexShrink: 1 }, style]}
    />
  );
}
