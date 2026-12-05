import type { ComponentProps } from "react";
import { Switch } from "react-native";

import { useColors } from "../../styles/theme";
import { SettingsRowContent, SettingsRowFrame } from "./SettingsRow";

export default function SettingsSwitchRow({
  icon,
  label,
  last,
  testID,
  value,
  onValueChange,
}: Pick<ComponentProps<typeof SettingsRowContent>, "icon" | "label"> & {
  last?: boolean;
  testID: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) {
  const colors = useColors();
  return (
    <SettingsRowFrame last={last}>
      <SettingsRowContent icon={icon} label={label}>
        <Switch
          accessibilityLabel={label}
          testID={testID}
          value={value}
          onValueChange={onValueChange}
          trackColor={{ false: colors.switchTrackOff, true: colors.switchTrackOn }}
          thumbColor={value ? colors.thumbOn : colors.thumbOff}
          ios_backgroundColor={colors.switchTrackOff}
        />
      </SettingsRowContent>
    </SettingsRowFrame>
  );
}
