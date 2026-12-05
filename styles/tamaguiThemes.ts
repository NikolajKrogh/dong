import { colors, darkColors } from "./palette";

function createTheme(palette: typeof colors) {
  return {
    ...palette,
    color: palette.textPrimary,
    colorSecondary: palette.textSecondary,
    colorMuted: palette.muted,
    colorDisabled: palette.textDisabled,
    colorLight: palette.onAction,
    colorPlaceholder: palette.textPlaceholder,
    colorLink: palette.link,
    borderColor: palette.border,
    borderColorLight: palette.borderLight,
    borderColorLighter: palette.borderLighter,
    borderColorSubtle: palette.borderSubtle,
  };
}

export const lightTheme = createTheme(colors);
export const darkTheme = {
  ...createTheme(darkColors),
  // Filled Tamagui controls use a raised slate surface in dark mode.
  secondary: "#3d4650",
};
