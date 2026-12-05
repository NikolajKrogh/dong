import { createTokens } from "tamagui";

import { colors } from "./palette";

export const tokens = createTokens({
  color: {
    lightGray: colors.lightGray,
    mediumGray: colors.mediumGray,
    darkGray: colors.darkGray,
    neutralGray: colors.neutralGray,
    awayTeam: colors.awayTeam,
    gold: colors.gold,
    silver: colors.silver,
    bronze: colors.bronze,
    white: colors.white,
    black: colors.black,
  },

  space: {
    0: 0,
    0.5: 2,
    1: 4,
    1.5: 6,
    2: 8,
    2.5: 10,
    3: 12,
    3.5: 14,
    4: 16,
    5: 20,
    6: 24,
    7: 28,
    8: 32,
    true: 16,
  },

  size: {
    0: 0,
    1: 4,
    2: 8,
    3: 12,
    4: 16,
    5: 20,
    6: 24,
    7: 28,
    8: 32,
    9: 36,
    10: 40,
    11: 44,
    12: 48,
    true: 16,
  },

  radius: {
    0: 0,
    1: 4,
    2: 6,
    3: 8,
    4: 10,
    5: 12,
    6: 16,
    7: 18,
    8: 20,
    9: 30,
    true: 8,
  },

  zIndex: {
    0: 0,
    1: 100,
    2: 200,
    3: 300,
    4: 400,
    5: 500,
  },
});
