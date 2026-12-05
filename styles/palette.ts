/**
 * @file Centralized color palette for the entire application.
 * This file consolidates colors from all style files to create a single source of truth.
 */
const lightPalette = {
  // --- Primary ---
  primary: "#0068c4",
  primaryLight: "#e3f2fd",
  primaryLighter: "#f0f8ff",
  primaryDark: "#0056b3",
  primaryFocus: "#1976d2",
  primaryTransparentLight: "rgba(2, 117, 216, 0.08)",

  // --- Secondary & Grays ---
  secondary: "#6c757d",
  lightGray: "#f8f9fa", // Alias for backgroundLight
  mediumGray: "#e9ecef", // Alias for borderSubtle
  darkGray: "#adb5bd", // Alias for textDisabled
  neutralGray: "#ccc",

  // --- Status: Success ---
  success: "#218539",
  successLight: "#e8f5e9",
  successText: "#fff",
  successDarkText: "#155724",
  successOwedText: "#24752a",

  // --- Status: Danger/Error ---
  danger: "#dc3545",
  dangerLight: "#ffebee",
  dangerForeground: "#ad1f30",
  dangerText: "#fff",
  dangerOwedText: "#d32f2f",
  error: "#dc3545", // Alias for danger

  // --- Status: Warning ---
  warning: "#ffc107",
  warningLight: "#fff8e1",
  warningText: "#212529",

  // --- Status: Info ---
  info: "#17a2b8",
  infoForeground: "#125b68",
  warningForeground: "#704e00",
  infoLight: "#e0f7fa",

  // --- Backgrounds ---
  background: "#f5f5f5",
  backgroundLight: "#f8f9fa",
  backgroundSubtle: "#f0f0f0",
  surface: "#fff",
  darkSurface: "#333",
  toastBackground: "#222222",
  backgroundModalOverlay: "rgba(0, 0, 0, 0.5)",

  // --- Text ---
  textPrimary: "#212529",
  textSecondary: "#333",
  textMuted: "#626b73",
  textDisabled: "#adb5bd",
  textLight: "#fff",
  textPlaceholder: "#999",
  textLink: "#0068c4",

  // --- Borders ---
  border: "#ddd",
  borderLight: "#e0e0e0",
  borderLighter: "#eee",
  borderSubtle: "#e9ecef",

  // --- Component Specific ---
  awayTeam: "#fd7e14",
  liveIndicator: "#bc3223",
  owedPositiveBorder: "#e57373",
  owedZeroBorder: "#81c784",
  playerItemOddBackground: "#fff8f0",
  countBadgeBorder: "#81d4fa",
  compactMatchItemSelectedBorder: "#b3d7ff",
  processingIndicatorBorder: "#b8daff",

  // --- Switch (from userPreferences) ---
  switchTrackOff: "#d1d1d1",
  switchTrackOn: "#a3c9f0",
  thumbOn: "#0275d8",
  thumbOff: "#f4f3f4",

  // --- History Specific (Medals) ---
  gold: "#ffc107",
  silver: "#adb5bd",
  bronze: "#cd7f32",

  // --- General ---
  white: "#fff",
  black: "#000",
};

function withSemanticRoles(palette: typeof lightPalette) {
  return {
    ...palette,
    onAction: palette.textLight,
    link: palette.textLink,
    muted: palette.textMuted,
    focus: palette.primaryFocus,
    successForeground: palette.successDarkText,
    successFill: palette.successLight,
    dangerFill: palette.dangerLight,
    warningFill: palette.warningLight,
    infoFill: palette.infoLight,
  };
}

export const colors = withSemanticRoles(lightPalette);

export const darkColors = withSemanticRoles({
  ...lightPalette,
  textLink: "#58a6ff",
  primaryFocus: "#58a6ff",
  infoForeground: "#75d9e7",
  warningForeground: "#f2cc60",
  background: "#0e1116",
  backgroundLight: "#12161c",
  backgroundSubtle: "#161b22",
  surface: "#1b222c",
  darkSurface: "#0e1116",
  textPrimary: "#e6edf3",
  textSecondary: "#c9d1d9",
  textMuted: "#8b949e",
  textDisabled: "#6e7681",
  border: "#2d333b",
  borderLight: "#30363d",
  borderLighter: "#343a42",
  borderSubtle: "#2d333b",
  primaryLight: "#0b2947",
  primaryLighter: "#0a223a",
  primaryDark: "#58a6ff",
  primaryTransparentLight: "rgba(88, 166, 255, 0.12)",
  successLight: "#12361c",
  successDarkText: "#7ee787",
  successOwedText: "#7ee787",
  dangerOwedText: "#ff7b72",
  liveIndicator: "#ff8a80",
  dangerLight: "#3b1519",
  dangerForeground: "#ff7582",
  warningLight: "#3b2e0d",
  infoLight: "#11343a",
  toastBackground: "#0d1117",
  playerItemOddBackground: "#151b23",
});

// Dummy default export to satisfy Expo Router if this file is treated as a route
export default function StylePaletteRoute() {
  return null;
}
