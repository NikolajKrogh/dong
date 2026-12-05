import { useState, type ReactNode } from "react";
import { Image, Text, View, StyleSheet, type ImageProps, type ImageSourcePropType } from "react-native";
import { useColors } from "../../styles/theme";
import type { SavedMatchTeam } from "../../types/footballMatch";
import { DEFAULT_TEAM_LOGO, useTeamLogo } from "./useTeamLogo";

interface TeamBadgeProps extends Omit<ImageProps, "source" | "onError"> {
  teamName: string;
  team?: SavedMatchTeam;
  fallbackContent?: ReactNode;
}

export function TeamBadge({ teamName, team, ...props }: TeamBadgeProps) {
  const source = useTeamLogo(teamName, team);
  const sourceKey = typeof source === "object" && "uri" in source ? source.uri : String(source);
  return <BadgeImage key={JSON.stringify([teamName, sourceKey])} source={source} {...props} />;
}

function BadgeImage({ source, fallbackContent, ...props }: Omit<ImageProps, "source" | "onError"> & {
  source: ImageSourcePropType;
  fallbackContent?: ReactNode;
}) {
  const [failed, setFailed] = useState(false);
  const unavailable = failed || source === DEFAULT_TEAM_LOGO;
  if (unavailable && fallbackContent != null) return <>{fallbackContent}</>;
  return <Image resizeMode="contain" {...props} source={unavailable ? DEFAULT_TEAM_LOGO : source} onError={() => setFailed(true)} />;
}

interface TeamCrestProps extends Pick<TeamBadgeProps, "teamName" | "team" | "accessibilityLabel"> {
  size: number;
}

/** Fixed-size crest for cards that display the club name separately. */
export function TeamCrest({ teamName, team, size, accessibilityLabel }: TeamCrestProps) {
  const colors = useColors();
  const initials = teamName.trim().split(/\s+/).slice(0, 2)
    .map((word) => Array.from(word)[0]).join("").toLocaleUpperCase() || "?";

  return (
    <View
      testID="team-crest"
      style={[styles.slot, { width: size, height: size }]}
      accessible={Boolean(accessibilityLabel)}
      accessibilityRole={accessibilityLabel ? "image" : undefined}
      accessibilityLabel={accessibilityLabel}
    >
      <TeamBadge
        teamName={teamName}
        team={team}
        accessible={false}
        style={styles.image}
        fallbackContent={
          <View
            testID="team-crest-fallback"
            style={[styles.slot, styles.image, {
              borderRadius: size / 2,
              backgroundColor: colors.backgroundLight,
              borderColor: colors.borderSubtle,
              borderWidth: 1,
            }]}
          >
            <Text accessible={false} numberOfLines={1} style={{
              color: colors.textSecondary,
              fontSize: Math.max(10, Math.round(size * 0.32)),
              fontWeight: "700",
            }}>{initials}</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  slot: { alignItems: "center", justifyContent: "center", flexShrink: 0 },
  image: { width: "100%", height: "100%" },
});
