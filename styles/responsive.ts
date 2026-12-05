export const pageMaxWidth = {
  form: 720,
  standard: 960,
  workspace: 1120,
  gameBoard: 1280,
} as const;

export const WIDE_LAYOUT_MIN_WIDTH = 1024;

export const isWideLayout = (width: number) => {
  return width >= WIDE_LAYOUT_MIN_WIDTH;
};
