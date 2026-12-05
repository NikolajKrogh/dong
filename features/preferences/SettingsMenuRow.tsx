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
  const accessibilityLabel = value ? `${label} ${value}` : label;
  const role = href === undefined ? "button" : "link";
  const renderWebRow: ComponentProps<typeof SettingsRowFrame>["render"] = Platform.OS === "web"
    ? ({ children, ...props }) => href === undefined
      ? <button {...props} type="button">{children}</button>
      : <a {...props} href={Link.resolveHref(href)} style={{ ...props.style, textDecoration: "none" }}>{children}</a>
    : undefined;
  const row = (
    <SettingsRowFrame
      testID={testID}
      last={last}
      interactive
      {...(renderWebRow ? {} : { accessibilityRole: role, accessibilityLabel })}
      render={renderWebRow}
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
