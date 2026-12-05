import React from "react";
import { TouchableOpacity } from "react-native";
import AppIcon from "../../components/ui/AppIcon";
import { TaskPageHeader } from "../../components/ui/TaskPageHeader";
import { useColors } from "../../styles/theme";
import { createHistoryStyles } from "./historyStyles";
import type { SortDirection } from "./SortHistoryModal";

type HistoryHeaderProps = {
  title?: string;
  onBack: () => void;
  showSortButton: boolean;
  sortDirection: SortDirection;
  onOpenSortModal: () => void;
};

export default function HistoryHeader({
  title = "Game History",
  onBack,
  showSortButton,
  sortDirection,
  onOpenSortModal,
}: HistoryHeaderProps): React.JSX.Element {
  const colors = useColors();
  const styles = React.useMemo(() => createHistoryStyles(colors), [colors]);

  return (
    <TaskPageHeader
      title={title}
      onBack={onBack}
      testID="HistoryHeaderContainer"
      backTestID="HistoryHeaderBackButton"
      trailing={showSortButton && (
        <TouchableOpacity
          testID="HistoryHeaderSortButton"
          accessibilityRole="button"
          accessibilityLabel="Sort game history"
          style={styles.headerSortButton}
          onPress={onOpenSortModal}
        >
          <AppIcon
            name={sortDirection === "asc" ? "arrow-up" : "arrow-down"}
            size={20}
            color={colors.primary}
            style={{ marginRight: 4 }}
          />
          <AppIcon name="funnel-outline" size={20} color={colors.primary} />
        </TouchableOpacity>
      )}
    />
  );
}
