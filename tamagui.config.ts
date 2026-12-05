import { createAnimations } from "@tamagui/animations-react-native";
import { Platform } from "react-native";
import { createFont, createTamagui } from "tamagui";
import { darkTheme, lightTheme } from "./styles/tamaguiThemes";
import { tokens } from "./styles/tamaguiTokens";
import { spacing, typography } from "./styles/typeAndSpacing";
import { WIDE_LAYOUT_MIN_WIDTH } from "./styles/responsive";

const family = Platform.select({
  web: "system-ui",
  android: "sans-serif",
  default: "System",
});

function systemFont(role: (typeof typography)[keyof typeof typography]) {
  return createFont({
    family,
    size: { 2: spacing[2], 3: spacing[3], 4: spacing[4], 5: spacing[5], true: role.fontSize },
    lineHeight: { true: role.lineHeight },
    weight: { true: role.fontWeight },
  });
}

const animations = createAnimations({
  quick: { type: "timing", duration: 180 },
  medium: { type: "timing", duration: 260 },
  slow: { type: "timing", duration: 420 },
});

const config = createTamagui({
  animations,
  tokens,
  media: { wide: { minWidth: WIDE_LAYOUT_MIN_WIDTH } },
  fonts: {
    body: systemFont(typography.body),
    heading: systemFont(typography.heading),
    sectionHeading: systemFont(typography.sectionHeading),
    label: systemFont(typography.label),
    metadata: systemFont(typography.metadata),
    score: systemFont(typography.score),
    compactScore: systemFont(typography.compactScore),
  },
  themes: {
    light: lightTheme,
    dark: darkTheme,
  },
  defaultTheme: "light",
});

export type AppConfig = typeof config;

declare module "tamagui" {
  interface TamaguiCustomConfig extends AppConfig {
    readonly __configBrand?: never;
  }
}

export default config;
