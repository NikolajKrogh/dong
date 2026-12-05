import { pageMaxWidth } from "../../styles/responsive";
import React, { useCallback, useEffect, useMemo } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Text,
  View
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useHistory } from ".";
import { ShellActionButton, ShellScreen } from "../../components/ui";
import AppIcon from "../../components/ui/AppIcon";
import { SegmentLabel, SegmentTrack, TouchableSegment } from "../../components/ui/SegmentedControl";
import { useTabKeyboard } from "../../components/ui/useTabKeyboard";
import { TaskOverlay } from "../../platform/navigation/taskNavigation";
import { useColors } from "../../styles/theme";
import { useFriends, type Person } from "../friends";
import GameDetailsModal from "./GameDetailsModal";
import GameHistoryItem from "./GameHistoryItem";
import HistoryHeader from "./HistoryHeader";
import { type HistoryGameRow } from "./historyLayout";
import HistoryStatistics from "./HistoryStatistics";
import { createHistoryStyles } from "./historyStyles";
import { GameSession, PlayerStat } from "./historyTypes";
import PlayerStatsList from "./PlayerStatsList";
import SortHistoryModal, {
  HistorySortField,
  SortDirection,
} from "./SortHistoryModal";

const TABS = ["Games", "Players", "Stats"];

// History pushes a new route for each tab so browser Back can restore the previous view.
let pendingKeyboardTab: number | undefined;

const TAB_ICONS = ["calendar-outline", "people-outline", "stats-chart-outline"] as const;

const centeredContentProps = { alignSelf: "center" } as const;

const historyLayoutStyles = {
  cloudStatus: { padding: 16 },
  viewport: { flex: 1, minHeight: 0 },
  tabPanels: { flex: 1 },
  historyRow: { marginBottom: 16 },
  historyRowHeading: {
    fontSize: 22,
    fontWeight: "700",
    marginBottom: 16,
  },
  historyRowCards: {
    flexDirection: "row",
    gap: 16,
    alignItems: "stretch",
  },
  historyRowCard: { flex: 1, minWidth: 0 },
  historyRowFiller: { flex: 1 },
} as const;

export interface HistoryViewState {
  selectedGame: GameSession | null;
  isDetailVisible: boolean;
  activeTabIndex: number;
  sortField: HistorySortField;
  sortDirection: SortDirection;
  sortModalVisible: boolean;
}

export type HistoryScreenState = ReturnType<typeof useHistory>;

type HistoryStyles = ReturnType<typeof createHistoryStyles>;

type HistoryColors = ReturnType<typeof useColors>;

export interface HistoryContentData extends Pick<HistoryScreenState, "history" | "loading" | "error" | "refresh" | "accountId"> {
  playerStats: PlayerStat[];
  gameRows: HistoryGameRow[];
  socialPeople: Person[];
  onOpenShared: (accountId: string) => void;
  onAddFriend: (person: Person) => void;
  friendBusyAccountId: string | null;
  friendError: string | null;
  friendList: ReturnType<typeof useFriends>;
  statsTargetId: string;
  onSelectStatsTarget: (id: string) => void;
}

export interface HistoryLayout {
  width: number;
  availableWidth: number;
  wideLayout: boolean;
  shellWideLayout: boolean;
  columns: number;
  styles: HistoryStyles;
  colors: HistoryColors;
}

export interface HistoryActions {
  onBack: () => void;
  onOpenSort: () => void;
  onCloseSort: () => void;
  onSortChange: (field: HistorySortField) => void;
  onSwitchTab: (index: number) => void;
  onOpenGame: (game: GameSession) => void;
  onCloseDetails: () => void;
  onRetry: () => void;
  onMeasureViewport: (event: { nativeEvent: { layout: { width: number } } }) => void;
}

export function HistoryContentView({
  recovery,
  data,
  layout,
  state,
  actions,
  selectedResult,
  routeFocused,
}: {
  recovery?: React.ReactNode;
  data: HistoryContentData;
  layout: HistoryLayout;
  state: HistoryViewState;
  actions: HistoryActions;
  selectedResult: GameSession | undefined;
  routeFocused: boolean;
}) {
  const { activeTabIndex } = state;
  const { keyboardProps, tabProps, panelProps, focusTab } = useTabKeyboard(activeTabIndex, (index) => {
    pendingKeyboardTab = index;
    actions.onSwitchTab(index);
  });
  useEffect(() => {
    if (!routeFocused || pendingKeyboardTab !== activeTabIndex) return;
    pendingKeyboardTab = undefined;
    focusTab(activeTabIndex);
  }, [activeTabIndex, focusTab, routeFocused]);
  return (
    <SafeAreaView style={layout.styles.safeArea}>
      <ShellScreen
        padded={false}
        centerContent={layout.shellWideLayout}
        contentMaxWidth={layout.shellWideLayout ? pageMaxWidth.workspace : undefined}
        contentProps={centeredContentProps}
      >
        <HistoryHeader
          title="History"
          onBack={actions.onBack}
          showSortButton={activeTabIndex === 0 && data.history.length > 0}
          sortDirection={state.sortDirection}
          onOpenSortModal={actions.onOpenSort}
        />
        {recovery}
        <HistoryCloudStatus data={data} colors={layout.colors} onRetry={actions.onRetry} />
        <TaskOverlay open={state.sortModalVisible} onClose={actions.onCloseSort} fallbackHref="/history">
          {({ open, dismiss, runAfterDismiss }) => <SortHistoryModal
            visible={open}
            sortField={state.sortField}
            sortDirection={state.sortDirection}
            onClose={dismiss}
            onSortChange={field => runAfterDismiss(() => actions.onSortChange(field))}
          />}
        </TaskOverlay>
        <HistoryTabBar
          activeTabIndex={activeTabIndex}
          styles={layout.styles}
          colors={layout.colors}
          wideLayout={layout.wideLayout}
          onSwitchTab={actions.onSwitchTab}
          keyboardProps={keyboardProps}
          tabProps={tabProps}
        />
        <View testID="HistoryContentViewport" style={historyLayoutStyles.viewport} onLayout={actions.onMeasureViewport}>
          {TABS.map((tab, index) => {
            const selected = index === activeTabIndex;
            return (
              <View key={tab} {...panelProps(index)} style={selected ? historyLayoutStyles.tabPanels : { display: "none" }}>
                {selected && <HistoryTabContent
                  data={data}
                  layout={layout}
                  activeTabIndex={activeTabIndex}
                  sortField={state.sortField}
                  sortDirection={state.sortDirection}
                  onOpenGame={actions.onOpenGame}
                />}
              </View>
            );
          })}
        </View>
      </ShellScreen>
      {state.isDetailVisible && selectedResult && (
        <GameDetailsModal game={selectedResult} visible={state.isDetailVisible} onClose={actions.onCloseDetails}
          socialPeople={data.socialPeople} onOpenShared={data.onOpenShared} />
      )}
    </SafeAreaView>
  );
}

function HistoryCloudStatus({
  data,
  colors,
  onRetry,
}: {
  data: HistoryContentData;
  colors: HistoryColors;
  onRetry: () => void;
}) {
  if (!data.accountId || (!data.loading && !data.error)) return null;
  return (
    <View style={historyLayoutStyles.cloudStatus}>
      {data.loading && <ActivityIndicator accessibilityLabel="Loading cloud history" color={colors.primary} />}
      {data.error && <Text accessibilityRole="alert" style={{ color: colors.textPrimary }}>{data.error}</Text>}
      {data.error && (
        <ShellActionButton
          accessibilityRole="button"
          variant="surface"
          widthMode="fit"
          label="Retry cloud history"
          disabled={data.loading}
          onPress={onRetry}
        />
      )}
    </View>
  );
}

function HistoryTabBar({
  activeTabIndex,
  styles,
  colors,
  wideLayout,
  onSwitchTab,
  keyboardProps,
  tabProps,
}: {
  activeTabIndex: number;
  styles: HistoryStyles;
  colors: HistoryColors;
  wideLayout: boolean;
  onSwitchTab: (index: number) => void;
  keyboardProps: ReturnType<typeof useTabKeyboard>["keyboardProps"];
  tabProps: ReturnType<typeof useTabKeyboard>["tabProps"];
}) {
  return (
    <SegmentTrack
      {...(Platform.OS === "web"
        ? { role: "tablist" as const, "aria-label": "History views" }
        : { accessibilityRole: "tablist" as const, accessibilityLabel: "History views" })}
      style={[styles.tabsContainer, wideLayout && styles.tabsContainerWide]}
      {...keyboardProps}
    >
      {TABS.map((tabName, index) => (
        <HistoryTabButton
          key={tabName}
          index={index}
          label={tabName}
          icon={TAB_ICONS[index]}
          selected={activeTabIndex === index}
          color={activeTabIndex === index ? colors.primaryDark : colors.textMuted}
          onSwitchTab={onSwitchTab}
          semantics={tabProps(index)}
        />
      ))}
    </SegmentTrack>
  );
}

function HistoryTabButton({
  index,
  label,
  icon,
  selected,
  color,
  onSwitchTab,
  semantics,
}: {
  index: number;
  label: string;
  icon: typeof TAB_ICONS[number];
  selected: boolean;
  color: string;
  onSwitchTab: (index: number) => void;
  semantics: ReturnType<ReturnType<typeof useTabKeyboard>["tabProps"]>;
}) {
  const handlePress = useCallback(() => onSwitchTab(index), [index, onSwitchTab]);
  return (
    <TouchableSegment
      testID={`HistoryTab-${label}`}
      {...semantics}
      active={selected}
      onActivate={handlePress}
    >
      <AppIcon name={icon} size={18} color={color} />
      <SegmentLabel active={selected}>{label}</SegmentLabel>
    </TouchableSegment>
  );
}

function HistoryTabContent({
  data,
  layout,
  activeTabIndex,
  sortField,
  sortDirection,
  onOpenGame,
}: {
  data: HistoryContentData;
  layout: HistoryLayout;
  activeTabIndex: number;
  sortField: HistorySortField;
  sortDirection: SortDirection;
  onOpenGame: (game: GameSession) => void;
}) {
  if (activeTabIndex === 0) {
    if (data.history.length === 0) {
      return (
        <View style={layout.styles.emptyStateContainer}>
          <AppIcon name="calendar-outline" size={60} color={layout.colors.neutralGray} />
          <Text style={layout.styles.emptyStateText}>
            {getHistoryEmptyMessage(data.loading, data.error)}
          </Text>
        </View>
      );
    }
    return (
      <View style={layout.styles.tabContent}>
        <HistoryGameList
          rows={data.gameRows}
          columns={layout.columns}
          wideLayout={layout.wideLayout}
          sortField={sortField}
          sortDirection={sortDirection}
          styles={layout.styles}
          colors={layout.colors}
          onOpenGame={onOpenGame}
        />
      </View>
    );
  }
  if (activeTabIndex === 1) {
    return (
      <View style={layout.styles.tabContent}>
        {data.playerStats.length > 0 ? (
          <PlayerStatsList
            playerStats={data.playerStats}
            history={data.history}
            availableWidth={layout.availableWidth}
            socialPeople={data.socialPeople}
            onOpenShared={data.onOpenShared}
            onAddFriend={data.onAddFriend}
            friendBusyAccountId={data.friendBusyAccountId}
            friendError={data.friendError}
          />
        ) : (
          <View style={layout.styles.emptyTabContent}>
            <AppIcon name="people-outline" size={40} color={layout.colors.neutralGray} />
            <Text style={layout.styles.emptyStateText}>No player data yet.</Text>
          </View>
        )}
      </View>
    );
  }
  return (
    <View style={layout.styles.tabContent}>
      <HistoryStatistics
        history={data.history}
        friends={data.friendList}
        targetId={data.statsTargetId}
        onSelect={data.onSelectStatsTarget}
      />
    </View>
  );
}

function HistoryGameList({
  rows,
  columns,
  wideLayout,
  sortField,
  sortDirection,
  styles,
  colors,
  onOpenGame,
}: {
  rows: HistoryGameRow[];
  columns: number;
  wideLayout: boolean;
  sortField: HistorySortField;
  sortDirection: SortDirection;
  styles: HistoryStyles;
  colors: HistoryColors;
  onOpenGame: (game: GameSession) => void;
}) {
  const renderRow = useCallback(
    ({ item }: { item: HistoryGameRow }) => (
      <HistoryGameRowItem item={item} columns={columns} colors={colors} onOpenGame={onOpenGame} />
    ),
    [columns, colors, onOpenGame],
  );
  const contentContainerStyle = useMemo(
    () => [styles.listContent, wideLayout && styles.listContentWide],
    [styles.listContent, styles.listContentWide, wideLayout],
  );
  return (
    <FlatList
      data={rows}
      keyExtractor={historyRowKeyExtractor}
      renderItem={renderRow}
      contentContainerStyle={contentContainerStyle}
      key={`games-list-${columns}-${sortField}-${sortDirection}`}
    />
  );
}

function HistoryGameRowItem({
  item,
  columns,
  colors,
  onOpenGame,
}: {
  item: HistoryGameRow;
  columns: number;
  colors: HistoryColors;
  onOpenGame: (game: GameSession) => void;
}) {
  const headingStyle = useMemo(
    () => ({ ...historyLayoutStyles.historyRowHeading, color: colors.textPrimary }),
    [colors.textPrimary],
  );
  return (
    <View style={historyLayoutStyles.historyRow}>
      {item.heading && <Text accessibilityRole="header" style={headingStyle}>{item.heading}</Text>}
      <View style={historyLayoutStyles.historyRowCards}>
        {item.games.map((game) => (
          <View key={game.id} style={historyLayoutStyles.historyRowCard}>
            <GameHistoryItem game={game} onDetailsPress={onOpenGame} />
          </View>
        ))}
        {columns === 2 && item.games.length === 1 && <View style={historyLayoutStyles.historyRowFiller} />}
      </View>
    </View>
  );
}

const historyRowKeyExtractor = (item: HistoryGameRow) => item.id;

function getHistoryEmptyMessage(loading: boolean, error: string | null) {
  if (loading) return "Loading game history…";
  if (error) return "Cloud history is unavailable. You can retry above.";
  return "No game history yet. Play some games to see your stats and history here!";
}
