import React from "react";
import type { Href } from "expo-router";
import { Text, View } from "react-native";

import AppIcon from "../../components/ui/AppIcon";
import { ShellActionButton, ShellCard } from "../../components/ui";
import createStyles from "./homeStyles";
import { useColors } from "../../styles/theme";

interface CurrentGameCardProps {
  colors: ReturnType<typeof useColors>;
  styles: ReturnType<typeof createStyles>;
  matchesCount?: number;
  playersCount?: number;
  title?: string;
  cancelLabel?: string;
  disabled?: boolean;
  onContinue: () => void;
  continueHref?: Href;
  onCancel: () => void;
}

export const CurrentGameCard: React.FC<CurrentGameCardProps> = ({
  colors,
  styles,
  matchesCount,
  playersCount,
  onContinue,
  continueHref,
  onCancel,
  title = "Current Game in Progress",
  cancelLabel = "Cancel Game",
  disabled = false,
}) => {
  return (
    <ShellCard
      elevated={false}
      testID="home-current-game-card"
      style={{ marginTop: 16, marginBottom: 16 }}
    >
      <Text style={styles.sessionTitle}>{title}</Text>
      {playersCount !== undefined && matchesCount !== undefined ? (
        <View style={styles.sessionInfoRow}>
          <View style={styles.infoItem}>
            <AppIcon name="people" size={22} color={colors.primary} />
            <Text style={styles.infoText}>{playersCount} Players</Text>
          </View>
          <View style={styles.infoItem}>
            <AppIcon name="football" size={22} color={colors.primary} />
            <Text style={styles.infoText}>{matchesCount} Matches</Text>
          </View>
        </View>
      ) : null}

      <ShellActionButton
        variant="success"
        label="Continue Game"
        testID="home-continue-game"
        icon={<AppIcon name="play" size={22} color={colors.white} />}
        {...(continueHref ? { href: continueHref } : { onPress: onContinue })}
      />

      <ShellActionButton
        variant="danger"
        label={cancelLabel}
        testID="home-cancel-game"
        disabled={disabled}
        icon={
          <AppIcon name="close-circle-outline" size={22} color={colors.white} />
        }
        onPress={onCancel}
        style={{ marginTop: 12 }}
      />
    </ShellCard>
  );
};
