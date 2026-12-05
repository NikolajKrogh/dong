import React from "react";
import { Platform, View, Text } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getCurrentColors } from "../../styles/theme";
import { androidElevationFallback, hexWithAlpha } from "../../styles/shadows";

const RandomMatchesToast = {
  themedSuccess: (props: { text1?: string; text2?: string; props?: { announce?: boolean } }) => {
    const colors = getCurrentColors();
    return (
      <View
        {...(props.props?.announce ? Platform.select({
          web: { role: "status", "aria-live": "polite", "aria-atomic": true },
          default: { accessibilityLiveRegion: "polite" as const },
        }) : {})}
        style={{
          width: "92%",
          alignSelf: "center",
          backgroundColor: colors.toastBackground,
          borderRadius: 12,
          paddingVertical: 12,
          paddingHorizontal: 14,
          flexDirection: "row",
          alignItems: "center",
          boxShadow: `0px 4px 6px ${hexWithAlpha(colors.black, 0.2)}`,
          ...androidElevationFallback(6),
          borderLeftWidth: 3,
          borderLeftColor: colors.success,
        }}
      >
        <Ionicons name="checkmark-circle" size={22} color={colors.success} />
        <View style={{ marginLeft: 10, flex: 1 }}>
          {props.text1 ? (
            <Text
              style={{
                color: colors.textLight,
                fontSize: 15,
                fontWeight: "700",
                marginBottom: props.text2 ? 2 : 0,
              }}
              numberOfLines={2}
            >
              {props.text1}
            </Text>
          ) : null}
          {props.text2 ? (
            <Text
              style={{ color: colors.textMuted, fontSize: 13 }}
              numberOfLines={3}
            >
              {props.text2}
            </Text>
          ) : null}
        </View>
      </View>
    );
  },
  themedWarning: (props: { text1?: string; text2?: string }) => {
    const colors = getCurrentColors();
    return (
      <View
        style={{
          width: "92%",
          alignSelf: "center",
          backgroundColor: colors.toastBackground,
          borderRadius: 12,
          paddingVertical: 12,
          paddingHorizontal: 14,
          flexDirection: "row",
          alignItems: "center",
          boxShadow: `0px 4px 6px ${hexWithAlpha(colors.black, 0.2)}`,
          ...androidElevationFallback(6),
          borderLeftWidth: 3,
          borderLeftColor: colors.warning,
        }}
      >
        <Ionicons name="warning-outline" size={22} color={colors.warning} />
        <View style={{ marginLeft: 10, flex: 1 }}>
          {props.text1 ? (
            <Text
              style={{
                color: colors.textLight,
                fontSize: 15,
                fontWeight: "700",
                marginBottom: props.text2 ? 2 : 0,
              }}
              numberOfLines={2}
            >
              {props.text1}
            </Text>
          ) : null}
          {props.text2 ? (
            <Text
              style={{ color: colors.textMuted, fontSize: 13 }}
              numberOfLines={3}
            >
              {props.text2}
            </Text>
          ) : null}
        </View>
      </View>
    );
  },
};

export default RandomMatchesToast;
