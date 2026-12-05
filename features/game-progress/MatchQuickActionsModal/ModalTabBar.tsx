import { type ReactNode, useState } from "react";
import { Text, View } from "react-native";
import { Tabs } from "tamagui";
import type { createStyles } from "./styles";

type ModalStyles = ReturnType<typeof createStyles>;

interface ModalTabBarProps {
  overview: ReactNode;
  statistics: ReactNode;
  styles: ModalStyles;
}

const tabs = [
  { value: "overview", label: "Overview" },
  { value: "statistics", label: "Statistics" },
] as const;

function MatchTabs({ overview, statistics, styles }: ModalTabBarProps) {
  const [activeTab, setActiveTab] = useState("overview");
  const panels = { overview, statistics };

  return (
    <Tabs value={activeTab} onValueChange={setActiveTab} activationMode="automatic">
      <Tabs.List
        aria-label="Match quick actions"
        unstyled
        tabIndex={-1}
        style={styles.tabContainer}
      >
        {tabs.map(({ value, label }) => {
          const selected = value === activeTab;
          return (
            <Tabs.Tab
              key={value}
              value={value}
              unstyled
              aria-label={label}
              tabIndex={selected ? 0 : -1}
              style={[styles.tabButton, selected && styles.activeTab]}
              focusVisibleStyle={{
                outlineColor: "$primaryFocus",
                outlineStyle: "solid",
                outlineWidth: 2,
                outlineOffset: 2,
              }}
            >
              <Text style={[styles.tabText, selected && styles.activeTabText]}>{label}</Text>
            </Tabs.Tab>
          );
        })}
      </Tabs.List>
      <View style={styles.divider} />
      {/* Keep both panel IDs available to aria-controls while showing only the selected panel. */}
      {tabs.map(({ value }) => {
        const selected = value === activeTab;
        return (
          <Tabs.Content
            key={value}
            value={value}
            forceMount
            display={selected ? "flex" : "none"}
            tabIndex={selected ? 0 : -1}
          >
            {selected ? panels[value] : null}
          </Tabs.Content>
        );
      })}
    </Tabs>
  );
}

export function ModalTabBar({ overview, statistics, styles }: ModalTabBarProps) {
  if (statistics != null) {
    return <MatchTabs overview={overview} statistics={statistics} styles={styles} />;
  }

  return (
    <>
      <View style={styles.tabContainer}>
        <Text accessibilityRole="header" style={styles.tabText}>Overview</Text>
      </View>
      <View style={styles.divider} />
      {overview}
    </>
  );
}
