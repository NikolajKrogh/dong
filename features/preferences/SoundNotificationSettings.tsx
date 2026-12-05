import { ShellCard, ShellSection } from "../../components/ui";
import SettingsSwitchRow from "./SettingsSwitchRow";

interface SoundNotificationSettingsProps {
  showSectionTitle?: boolean;
  soundEnabled: boolean;
  setSoundEnabled: (value: boolean) => void;
  commonMatchNotificationsEnabled: boolean;
  setCommonMatchNotificationsEnabled: (value: boolean) => void;
}

export default function SoundNotificationSettings({
  showSectionTitle = true,
  soundEnabled,
  setSoundEnabled,
  commonMatchNotificationsEnabled,
  setCommonMatchNotificationsEnabled,
}: SoundNotificationSettingsProps) {
  return (
    <ShellSection title={showSectionTitle ? "Sound & Notifications" : undefined} marginBottom="$3">
      <ShellCard compact>
        <SettingsSwitchRow
          label="Enable Sound"
          icon="volume-high-outline"
          testID="SoundSettingSwitch"
          value={soundEnabled}
          onValueChange={setSoundEnabled}
        />
        <SettingsSwitchRow
          label="Common Match Notifications"
          icon="football-outline"
          testID="CommonMatchNotificationsSwitch"
          value={commonMatchNotificationsEnabled}
          onValueChange={setCommonMatchNotificationsEnabled}
          last
        />
      </ShellCard>
    </ShellSection>
  );
}
