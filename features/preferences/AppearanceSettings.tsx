import { ShellCard, ShellSection } from "../../components/ui";
import { useGameStore } from "../../store/gameStore";
import SettingsSwitchRow from "./SettingsSwitchRow";

export default function AppearanceSettings({ showSectionTitle = true }: { showSectionTitle?: boolean }) {
  const { theme, setTheme } = useGameStore();
  return (
    <ShellSection title={showSectionTitle ? "Appearance" : undefined} marginBottom="$3">
      <ShellCard compact>
        <SettingsSwitchRow
          label="Dark Mode"
          icon="moon-outline"
          testID="ThemeSettingSwitch"
          value={theme === "dark"}
          onValueChange={(enabled) => setTheme(enabled ? "dark" : "light")}
          last
        />
      </ShellCard>
    </ShellSection>
  );
}
