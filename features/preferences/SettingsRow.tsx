import { Ionicons } from "@expo/vector-icons";
import type { ComponentProps, ReactNode } from "react";
import { Text, XStack, styled } from "tamagui";

import { useColors } from "../../styles/theme";
import { typography } from "../../styles/typeAndSpacing";

const StyledSettingsRow = styled(XStack, {
  minHeight: 52,
  paddingVertical: "$3",
  alignItems: "center",
  gap: "$3",
  borderWidth: 0,
  borderBottomWidth: 1,
  borderBottomColor: "$borderColorSubtle",
  variants: {
    last: { true: { borderBottomWidth: 0 } },
    interactive: {
      true: {
        cursor: "pointer",
        focusVisibleStyle: {
          outlineWidth: 2,
          outlineStyle: "solid",
          outlineColor: "$focus",
        },
      },
    },
  } as const,
});

export function SettingsRowFrame(props: ComponentProps<typeof StyledSettingsRow>) {
  return <StyledSettingsRow {...props} />;
}

export function SettingsRowContent({
  icon,
  label,
  danger = false,
  children,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  danger?: boolean;
  children?: ReactNode;
}) {
  const colors = useColors();
  return (
    <>
      <Ionicons
        aria-hidden
        accessible={false}
        name={icon}
        size={22}
        color={danger ? colors.dangerForeground : colors.textMuted}
      />
      <Text {...typography.body} flex={1} minWidth={0} color={danger ? "$dangerForeground" : "$color"}>
        {label}
      </Text>
      <XStack alignItems="center" gap="$2" flexShrink={0}>
        {children}
      </XStack>
    </>
  );
}
