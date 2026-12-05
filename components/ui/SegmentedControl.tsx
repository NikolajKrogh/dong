import { forwardRef, type ComponentRef } from "react";
import { TouchableOpacity, type TouchableOpacityProps } from "react-native";
import { Text, XStack, styled } from "tamagui";

export const SegmentTrack = styled(XStack, {
  backgroundColor: "$backgroundSubtle",
  borderRadius: "$4",
  padding: "$1",
  gap: "$1",
});

const segmentStyles = {
  flex: 1,
  minWidth: 0,
  minHeight: "$11",
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "center",
  gap: "$1.5",
  paddingHorizontal: "$1",
  paddingVertical: "$2",
  borderRadius: "$3",
  borderWidth: 0,
  cursor: "pointer",
  focusVisibleStyle: {
    outlineWidth: 2,
    outlineStyle: "solid",
    outlineColor: "$primaryFocus",
    outlineOffset: 1,
  },
  variants: {
    active: {
      true: { backgroundColor: "$primaryLight" },
      false: { backgroundColor: "transparent" },
    },
  },
} as const;

export const SegmentButton = styled(XStack, {
  ...segmentStyles,
  pressStyle: { opacity: 0.8 },
});

type SegmentPressableProps = Omit<TouchableOpacityProps, "onPress"> & {
  onActivate: NonNullable<TouchableOpacityProps["onPress"]>;
  "data-testid"?: string;
};

// Keep React Native's responder and keyboard activation on the actual touchable.
const SegmentPressable = forwardRef<ComponentRef<typeof TouchableOpacity>, SegmentPressableProps>(
  function SegmentPressable({ onActivate, testID, "data-testid": webTestID, ...props }, ref) {
    return <TouchableOpacity {...props} ref={ref} testID={testID ?? webTestID} onPress={onActivate} />;
  },
);

export const TouchableSegment = styled(SegmentPressable, segmentStyles);

export const SegmentLabel = styled(Text, {
  color: "$colorMuted",
  fontSize: 14,
  fontWeight: "600",
  flexShrink: 1,
  textAlign: "center",
  variants: {
    active: {
      true: { color: "$primaryDark", fontWeight: "700" },
    },
  } as const,
});
