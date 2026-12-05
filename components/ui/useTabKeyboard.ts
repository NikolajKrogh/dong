import { type KeyboardEvent, useCallback, useId } from "react";
import { Platform } from "react-native";

/**
 * Horizontal tabs activate as focus moves. Left and Right wrap, and Home and End
 * jump to the first and last tab. The selected tab is the tablist's only Tab stop.
 * Supply an identity when linking to panels that already have stable IDs.
 */
export function useTabKeyboard(
  activeIndex: number,
  onSelect: (index: number) => void,
  identity?: { prefix: string; keys: readonly string[] },
) {
  const generatedId = useId();
  const prefix = identity?.prefix ?? generatedId;
  const keys = identity?.keys;
  const tabId = useCallback((index: number) => `${prefix}-tab-${keys?.[index] ?? index}`, [prefix, keys]);
  const panelId = (index: number) => `${prefix}-panel-${keys?.[index] ?? index}`;
  const focusTab = useCallback((index: number) => {
    if (Platform.OS === "web") document.getElementById(tabId(index))?.focus();
  }, [tabId]);

  function onKeyDown(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[role="tab"]'));
    const currentIndex = tabs.findIndex((tab) => tab === event.target);
    if (currentIndex < 0) return;

    let nextIndex: number;
    switch (event.key) {
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = tabs.length - 1;
        break;
      case "ArrowLeft":
      case "ArrowRight": {
        const rtl = getComputedStyle(event.currentTarget).direction === "rtl";
        const offset = (event.key === "ArrowRight") !== rtl ? 1 : -1;
        nextIndex = (currentIndex + offset + tabs.length) % tabs.length;
        break;
      }
      default:
        return;
    }

    event.preventDefault();
    tabs[nextIndex].focus();
    if (nextIndex !== activeIndex) onSelect(nextIndex);
  }

  return {
    keyboardProps: Platform.OS === "web" ? { onKeyDown } : {},
    focusTab,
    tabProps: (index: number) => ({
      nativeID: tabId(index),
      accessibilityRole: "tab" as const,
      accessibilityState: { selected: index === activeIndex },
      ...(Platform.OS === "web" && {
        "aria-selected": index === activeIndex,
        "aria-controls": panelId(index),
        tabIndex: (index === activeIndex ? 0 : -1) as 0 | -1,
      }),
    }),
    panelProps: (index: number) => ({
      nativeID: panelId(index),
      role: "tabpanel" as const,
      "aria-labelledby": tabId(index),
      tabIndex: (index === activeIndex ? 0 : -1) as 0 | -1,
      accessibilityElementsHidden: index !== activeIndex,
      importantForAccessibility: index === activeIndex ? "auto" as const : "no-hide-descendants" as const,
    }),
  };
}
