import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { Platform, type StyleProp, type ViewStyle } from "react-native";
import { Button, Text, XStack, YStack, useTheme } from "tamagui";
import { ShellCard } from "../../components/ui/ShellCard";
import { AssignmentMatchCount } from "./AssignmentMatchCount";
import { getAdditionalMatchCountLabel } from "./assignmentCountCopy";

interface MatchSelectionCardProps {
  title: string;
  selectedCount: number;
  totalCount: number;
  collapsed: boolean;
  onToggleCollapsed?: () => void;
  badgeLabel?: string;
  statusLabel?: string;
  additionalMatches?: boolean;
  summary?: string;
  compact?: boolean;
  flat?: boolean;
  appearance?: "default" | "player";
  children?: React.ReactNode;
  headerAction?: React.ReactNode;
  renderBadge?: (badge: React.ReactNode) => React.ReactNode;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  badgeTestID?: string;
}

/** Shared disclosure and count badge; callers own selections and expansion. */
export function MatchSelectionCard({ title, selectedCount, totalCount, collapsed, onToggleCollapsed,
  children, headerAction, renderBadge, style, testID, badgeTestID, badgeLabel, statusLabel, additionalMatches, summary,
  compact = false, flat = false, appearance = "default" }: MatchSelectionCardProps): React.JSX.Element {
  const theme = useTheme();
  const isAssignmentPanel = !flat && appearance === "player";
  const cardLayout = getCardLayout(flat, compact);
  return <ShellCard testID={testID} style={style} width="auto"
    {...(isAssignmentPanel
      ? { borderWidth: 0, boxShadow: `0px 2px 3px ${theme.borderColor.get()}` }
      : { variant: flat ? "flat" : "outlined" })}
    {...cardLayout}>
    <MatchSelectionCardHeader
      title={title}
      selectedCount={selectedCount}
      totalCount={totalCount}
      collapsed={collapsed}
      onToggleCollapsed={onToggleCollapsed}
      badgeLabel={badgeLabel}
      statusLabel={statusLabel}
      additionalMatches={additionalMatches}
      badgeTestID={badgeTestID}
      headerAction={headerAction}
      renderBadge={renderBadge}
      flat={flat}
      isAssignmentPanel={isAssignmentPanel}
      theme={theme}
    />
    {collapsed && summary ? <Text numberOfLines={1} color="$colorMuted" fontSize={13} marginTop="$1" marginLeft={26}>{summary}</Text> : null}
    {collapsed ? null : children}
  </ShellCard>;
}

function getCardLayout(flat: boolean, compact: boolean) {
  return {
    padding: flat ? 0 : "$4",
    gap: flat ? "$2" : 0,
    marginTop: flat || compact ? 0 : "$3",
    marginBottom: compact ? "$2" : flat ? 0 : "$4",
  } as const;
}

type MatchSelectionCardHeaderProps = Pick<MatchSelectionCardProps,
  "title" | "selectedCount" | "totalCount" | "collapsed" | "onToggleCollapsed" | "badgeLabel" | "statusLabel" |
  "badgeTestID" | "headerAction" | "renderBadge" | "flat" | "additionalMatches"> & {
    isAssignmentPanel: boolean;
    theme: ReturnType<typeof useTheme>;
  };

function MatchSelectionCardHeader({ title, selectedCount, totalCount, collapsed, onToggleCollapsed, badgeLabel,
  statusLabel, badgeTestID, headerAction, renderBadge, flat = false, additionalMatches, isAssignmentPanel, theme }: MatchSelectionCardHeaderProps): React.JSX.Element {
  const badge = additionalMatches && !badgeLabel
    ? <AssignmentMatchCount selected={selectedCount} target={totalCount} status={statusLabel} testID={badgeTestID} />
    : <MatchSelectionBadge badgeLabel={badgeLabel} badgeTestID={badgeTestID} statusLabel={statusLabel}
        selectedCount={selectedCount} totalCount={totalCount} />;
  return <XStack gap="$2" alignItems="center" justifyContent="space-between"
      marginBottom={flat ? 0 : "$2"} {...(isAssignmentPanel ? assignmentHeaderStyle : {})}>
      <MatchSelectionHeaderButton title={title} selectedCount={selectedCount} totalCount={totalCount}
        collapsed={collapsed} onToggleCollapsed={onToggleCollapsed} flat={flat} theme={theme} additionalMatches={additionalMatches}
        badge={renderBadge ? null : badge} />
      {renderBadge?.(badge)}
      {headerAction}
    </XStack>;
}

const assignmentHeaderStyle = {
  paddingVertical: "$2.5",
  paddingHorizontal: "$3",
  backgroundColor: "$backgroundLight",
  borderRadius: "$3",
  borderWidth: 1,
  borderColor: "$borderColorLight",
} as const;

type MatchSelectionBadgeProps = Pick<MatchSelectionCardProps,
  "badgeLabel" | "badgeTestID" | "statusLabel" | "selectedCount" | "totalCount">;

function MatchSelectionBadge({ badgeLabel, badgeTestID, statusLabel, selectedCount, totalCount }: MatchSelectionBadgeProps): React.JSX.Element {
  if (badgeLabel) return <Text testID={badgeTestID} color="$colorMuted" fontSize={13}>{badgeLabel}</Text>;
  return <XStack backgroundColor="$primary" paddingHorizontal="$2" paddingVertical={3} borderRadius="$5">
    <Text testID={badgeTestID} {...getCountBadgeAccessibilityProps(statusLabel)}
      color="$colorLight" fontSize={12} fontWeight="bold">{selectedCount}/{totalCount}</Text>
  </XStack>;
}

function getCountBadgeAccessibilityProps(statusLabel?: string) {
  return Platform.OS === "web"
    ? { "aria-label": statusLabel, "aria-live": "polite" as const }
    : { accessibilityLabel: statusLabel, accessibilityLiveRegion: "polite" as const };
}

type MatchSelectionHeaderButtonProps = Pick<MatchSelectionCardProps,
  "title" | "selectedCount" | "totalCount" | "collapsed" | "onToggleCollapsed" | "flat" | "additionalMatches"> & {
    theme: ReturnType<typeof useTheme>;
    badge: React.ReactNode;
  };

function MatchSelectionHeaderButton({ title, selectedCount, totalCount, collapsed, onToggleCollapsed, flat, theme, badge, additionalMatches }: MatchSelectionHeaderButtonProps): React.JSX.Element {
  const headerIcon = onToggleCollapsed ? collapsed ? "chevron-forward" : "chevron-down" : "person-outline";
  const countLabel = additionalMatches
    ? getAdditionalMatchCountLabel(selectedCount, totalCount)
    : `${selectedCount} of ${totalCount} matches`;
  return <Button unstyled flex={1} minWidth={0} flexDirection="row" alignItems="center" justifyContent="space-between"
    minHeight={additionalMatches && onToggleCollapsed ? 44 : undefined}
    padding={0} borderWidth={0} backgroundColor="transparent" cursor={onToggleCollapsed ? "pointer" : "default"}
    {...getHeaderAccessibilityProps(`${title}, ${countLabel}`, collapsed, onToggleCollapsed)}
    disabled={!onToggleCollapsed} onPress={onToggleCollapsed} pressStyle={{ opacity: 0.7 }}
    focusVisibleStyle={{ outlineWidth: 2, outlineColor: "$primaryFocus", outlineStyle: "solid", outlineOffset: 3 }}>
    <XStack flex={1} minWidth={0} marginRight="$2" alignItems="center">
      {!flat || onToggleCollapsed ? <YStack marginRight="$2"><Ionicons name={headerIcon} size={18} color={theme.primary.get()} /></YStack> : null}
      <Text flex={1} minWidth={0} textAlign="left" numberOfLines={2} color="$color" fontSize={16} fontWeight="500">{title}</Text>
    </XStack>
    {badge}
  </Button>;
}

function getHeaderAccessibilityProps(label: string, collapsed: boolean, onToggleCollapsed?: () => void) {
  return Platform.OS === "web"
    ? { "aria-expanded": onToggleCollapsed ? !collapsed : undefined, "aria-label": label }
    : {
      accessibilityRole: "button" as const,
      accessibilityLabel: label,
      accessibilityState: { expanded: onToggleCollapsed ? !collapsed : undefined, disabled: !onToggleCollapsed },
    };
}
