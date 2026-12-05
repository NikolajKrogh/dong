import React from "react";
import { View } from "react-native";
import Svg, { Rect } from "react-native-svg";
import { useColors } from "../../../styles/theme";
import { createStyles } from "./styles";

export const StatProgressBar = ({
  homeValue,
  awayValue,
  styles,
}: {
  homeValue: number | null;
  awayValue: number | null;
  styles: ReturnType<typeof createStyles>;
}) => {
  const colors = useColors();
  const maxValue = Math.max(1, homeValue ?? 0, awayValue ?? 0);
  const homePercent = homeValue === null ? 0 : (homeValue / maxValue) * 100;
  const awayPercent = awayValue === null ? 0 : (awayValue / maxValue) * 100;
  const barHeight = 8; // Height of the progress bars
  const totalBarWidth = 100; // Represents 100% width for calculations
  const homeBarWidth = (homePercent / 100) * (totalBarWidth / 2);
  const awayBarWidth = (awayPercent / 100) * (totalBarWidth / 2);

  const homeColor = colors.primary;
  const awayColor = colors.awayTeam;
  const dividerColor = colors.darkSurface;

  return (
    <View style={styles.svgProgressBarContainer} aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg height={barHeight} width="100%">
        {/* Background for Home Side */}
        <Rect
          x="0"
          y="0"
          width="50%"
          height={barHeight}
          fill={styles.homeProgressArea.backgroundColor}
          rx={styles.homeProgressBar.borderTopLeftRadius} // Optional: for rounded corners
          ry={styles.homeProgressBar.borderTopLeftRadius}
        />
        {/* Home Progress */}
        <Rect
          x={`${50 - homeBarWidth}%`} // Start from the right edge of the home area and draw left
          y="0"
          width={`${homeBarWidth}%`}
          height={barHeight}
          fill={homeColor}
          rx={styles.homeProgressBar.borderTopLeftRadius}
          ry={styles.homeProgressBar.borderTopLeftRadius}
        />

        {/* Background for Away Side */}
        <Rect
          x="50%"
          y="0"
          width="50%"
          height={barHeight}
          fill={styles.awayProgressArea.backgroundColor}
          rx={styles.awayProgressBar.borderTopRightRadius} // Optional: for rounded corners
          ry={styles.awayProgressBar.borderTopRightRadius}
        />
        {/* Away Progress */}
        <Rect
          x="50%"
          y="0"
          width={`${awayBarWidth}%`}
          height={barHeight}
          fill={awayColor}
          rx={styles.awayProgressBar.borderTopRightRadius}
          ry={styles.awayProgressBar.borderTopRightRadius}
        />

        {/* Center Divider */}
        <Rect
          x="50%"
          y="0"
          width={styles.progressDivider.width}
          height={barHeight}
          fill={dividerColor}
          transform="translate(-1)" // Adjust to center the 2px divider
        />
      </Svg>
    </View>
  );
};
