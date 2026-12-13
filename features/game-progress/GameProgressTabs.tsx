import { isWideLayout as isWideViewport } from "../../styles/responsive";
import React, { ReactElement, ReactNode, useMemo, useState } from "react";
import {
  LayoutChangeEvent,
  RefreshControlProps,
  Text,
  useWindowDimensions,
  View,
} from "react-native";

import { createGameProgressStyles } from "./gameProgressStyles";
import { useColors } from "../../styles/theme";
import { PlatformSwipeTabs } from "../../platform";
import { Text as TamaguiText, XStack, styled } from "tamagui";
import { SegmentLabel, SegmentTrack, TouchableSegment } from "../../components/ui/SegmentedControl";
import AppIcon, { AppIconName } from "../../components/ui/AppIcon";
import { useTabKeyboard } from "../../components/ui/useTabKeyboard";

const tabs = ["matches", "players"] as const;

const CountBadge = styled(XStack, {
  minWidth: "$6",
  paddingHorizontal: "$1.5",
  paddingVertical: "$0.5",
  borderRadius: "$9",
  alignItems: "center",
  justifyContent: "center",
  backgroundColor: "$surface",
});

/**
 * Props for the GameProgressTabs component.
 * @interface
 */
interface GameProgressTabsProps {
  /** The currently active tab's identifier string. */
  activeTab: string;
  /** Setter invoked to change the active tab. */
  setActiveTab: (tab: string) => void;
  /** Array of React nodes, each representing a tab's content (order matters). */
  children: ReactNode[];
  /** Count of items for the 'matches' tab (displayed as a badge). */
  matchesCount: number;
  /** Count of items for the 'players' tab (displayed as a badge). */
  playersCount: number;
  /** Optional RefreshControl applied only to the first (matches) tab. */
  refreshControl?: ReactElement<RefreshControlProps>;
}

/**
 * Tab navigation with swipe gestures and animated transitions.
 * @component
 * @param {GameProgressTabsProps} props Component props.
 * @returns {React.ReactElement} Rendered tab navigation UI.
 * @description Renders a tab bar (matches / players) with counts and icons. Users can switch tabs by tapping or via horizontal swipe gestures handled with Reanimated + Gesture Handler. Horizontal gestures are suppressed when a predominantly vertical scroll is detected to avoid interference with list scrolling. Applies an optional RefreshControl only to the first tab's content.
 */
const GameProgressTabs: React.FC<GameProgressTabsProps> = ({
  activeTab,
  setActiveTab,
  children,
  matchesCount,
  playersCount,
  refreshControl,
}) => {
  const colors = useColors();
  const styles = useMemo(() => createGameProgressStyles(colors), [colors]);
  const { width } = useWindowDimensions();
  const isWideLayout = isWideViewport(width);
  const [containerWidth, setContainerWidth] = useState(0);
  const activeIndex = activeTab === "players" ? 1 : 0;
  const selectTab = (index: number) => setActiveTab(tabs[index] ?? tabs[0]);
  const { keyboardProps, tabProps, panelProps } = useTabKeyboard(activeIndex, selectTab);
  const pageWidth = containerWidth > 0 ? containerWidth : width;

  /** Returns the numeric badge count for a tab. */
  const getTabCount = (tab: string) => {
    return tab === "matches" ? matchesCount : playersCount;
  };

  /** Returns Ionicons name for a given tab. */
  const getTabIcon = (tab: string): AppIconName => {
    return tab === "matches" ? "football" : "people";
  };

  const handleLayout = (event: LayoutChangeEvent) => {
    const nextWidth = Math.round(event.nativeEvent.layout.width);

    if (nextWidth > 0 && nextWidth !== containerWidth) {
      setContainerWidth(nextWidth);
    }
  };

  return (
    <View style={styles.tabNavContainer} onLayout={handleLayout}>
      <View
        testID="GameProgressTabBarContainer"
        style={[
          styles.tabBarContainer,
          isWideLayout && styles.tabBarContainerWide,
        ]}
      >
        <SegmentTrack role="tablist" aria-label="Game progress views" {...keyboardProps}>
          {tabs.map((tab, index) => {
            const selected = activeIndex === index;
            return (
              <TouchableSegment
                testID="GameProgressTabButton"
                key={tab}
                {...tabProps(index)}
                active={selected}
                minHeight={isWideLayout ? 56 : undefined}
                onActivate={() => selectTab(index)}
              >
                <AppIcon
                  name={getTabIcon(tab)}
                  size={18}
                  color={selected ? colors.primaryDark : colors.textMuted}
                />
                <SegmentLabel active={selected}>
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </SegmentLabel>
                <CountBadge>
                  <TamaguiText
                    color={selected ? "$primaryDark" : "$colorMuted"}
                    fontSize={12}
                    fontWeight="600"
                  >
                    {getTabCount(tab)}
                  </TamaguiText>
                </CountBadge>
              </TouchableSegment>
            );
          })}
        </SegmentTrack>
      </View>

      <View style={styles.tabNavContentContainer}>
        <PlatformSwipeTabs
          activeIndex={activeIndex}
          onIndexChange={selectTab}
          pageWidth={pageWidth}
          pageStyle={styles.tabPage}
          containerStyle={{ flex: 1 }}
          refreshControl={refreshControl}
          getPageProps={panelProps}
        >
          {tabs.map((tab, index) => {
            const childNode = children[index];

            if (typeof childNode === "string") {
              return <Text key={tab}>{childNode}</Text>;
            }

            return <React.Fragment key={tab}>{childNode}</React.Fragment>;
          })}
        </PlatformSwipeTabs>
      </View>
    </View>
  );
};

export default GameProgressTabs;
