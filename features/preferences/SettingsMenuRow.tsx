import { Ionicons } from "@expo/vector-icons";
import { Link, type Href } from "expo-router";
import type { ComponentProps } from "react";
import { Platform } from "react-native";
import { Text } from "tamagui";

import { useColors } from "../../styles/theme";
import { SettingsRowContent, SettingsRowFrame } from "./SettingsRow";

type SettingsMenuRowProps = Pick<ComponentProps<typeof SettingsRowContent>, "icon" | "label" | "danger"> & {
  value?: string;
  last?: boolean;
  testID?: string;
} & (
  | { href: Href; onPress?: never }
  | { href?: never; onPress: () => void }
);

export default function SettingsMenuRow({
  label,
  icon,
  value,
  href,
  onPress,
  last,
  danger,
  testID,
}: SettingsMenuRowProps) {
  const colors = useColors();
  const accessibilityLabel = value ? `${label}, ${value}` : label;
  const role = href === undefined ? "button" : "link";
  const webElement = Platform.OS === "web"
    ? href === undefined
      ? <button type="button" aria-label={accessibilityLabel} />
      : <a href={Link.resolveHref(href)} aria-label={accessibilityLabel} style={{ textDecoration: "none" }} />
    : undefined;
  const row = (
    <SettingsRowFrame
      testID={testID}
      last={last}
      interactive
      {...(webElement ? {} : { accessibilityRole: role, accessibilityLabel })}
      render={webElement}
      backgroundColor="transparent"
      paddingHorizontal={0}
      onPress={onPress}
    >
      <SettingsRowContent icon={icon} label={label} danger={danger}>
        {value ? <Text color="$colorMuted" fontSize={14}>{value}</Text> : null}
        {href === undefined ? null : (
          <Ionicons aria-hidden accessible={false} name="chevron-forward" size={18} color={colors.textMuted} />
        )}
      </SettingsRowContent>
    </SettingsRowFrame>
  );
  return href === undefined ? row : <Link href={href} asChild push>{row}</Link>;
}
