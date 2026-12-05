import { darkTheme, lightTheme } from "../../styles/tamaguiThemes";

const luminance = (hex: string) => {
  const expanded = hex.length === 4 ? hex.slice(1).split("").map((c) => c + c).join("") : hex;
  const channels = expanded.match(/[a-f\d]{2}/gi)?.map((channel) => {
    const value = parseInt(channel, 16) / 255;
    return value <= 0.04045
      ? value / 12.92
      : ((value + 0.055) / 1.055) ** 2.4;
  });
  if (!channels || channels.length !== 3) throw new Error(`Invalid color: ${hex}`);
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
};

const contrastRatio = (foreground: string, background: string) => {
  const lighter = Math.max(luminance(foreground), luminance(background));
  const darker = Math.min(luminance(foreground), luminance(background));
  return (lighter + 0.05) / (darker + 0.05);
};

it.each([lightTheme, darkTheme])(
  "keeps the game-actions danger label readable against its row",
  (theme) => {
    expect(contrastRatio(theme.dangerForeground, theme.dangerLight)).toBeGreaterThanOrEqual(4.5);
  },
);

it.each([lightTheme, darkTheme])("resolves legacy text aliases and readable semantic pairs", (theme) => {
  expect(theme.colorMuted).toBe(theme.textMuted);
  expect(theme.colorLink).toBe(theme.textLink);
  for (const [foreground, background] of [
    [theme.onAction, theme.primary],
    [theme.link, theme.surface],
    [theme.muted, theme.background],
    [theme.successForeground, theme.successFill],
    [theme.dangerForeground, theme.dangerFill],
    [theme.warningForeground, theme.warningFill],
    [theme.infoForeground, theme.infoFill],
  ]) {
    expect(contrastRatio(foreground, background)).toBeGreaterThanOrEqual(4.5);
  }
  expect(contrastRatio(theme.focus, theme.surface)).toBeGreaterThanOrEqual(3);
});
