import { colors as lightColors, darkColors } from "./palette";
import { useGameStore } from "../store/gameStore";

export { lightColors, darkColors };

export const useColors = () => {
  const theme = useGameStore((s) => s.theme);
  return theme === "dark" ? darkColors : lightColors;
};

// Non-hook accessor for colors, safe to call outside React components
export const getCurrentColors = () => {
  const theme = useGameStore.getState().theme;
  return theme === "dark" ? darkColors : lightColors;
};
