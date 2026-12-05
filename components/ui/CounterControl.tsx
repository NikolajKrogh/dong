import type { ReactElement, ReactNode } from "react";
import { XStack, useTheme } from "tamagui";
import AppIcon from "./AppIcon";
import { ShellActionButton } from "./ShellActionButton";

type CounterAction = {
  accessibilityLabel: string;
  onPress: () => void;
  disabled?: boolean;
  testID?: string;
  wrap?: (button: ReactElement) => ReactElement;
};

interface CounterControlProps {
  decrement: CounterAction;
  increment: CounterAction;
  children: ReactNode;
  appearance?: "filled" | "quiet";
}

export function CounterControl({ decrement, increment, children, appearance = "filled" }: CounterControlProps) {
  const theme = useTheme();
  const quiet = appearance === "quiet";
  const iconColor = quiet ? theme.colorMuted.get() : theme.colorLight.get();

  function renderAction({ wrap, ...action }: CounterAction, icon: "remove" | "add") {
    const button = (
      <ShellActionButton
        {...action}
        variant={quiet ? "text" : "primary"}
        widthMode="fit"
        width="$11"
        height="$11"
        flexShrink={0}
        padding={0}
        borderRadius={quiet ? "$3" : 22}
        icon={<AppIcon name={icon} size={quiet ? 16 : 20} color={iconColor} />}
      />
    );
    return wrap ? wrap(button) : button;
  }

  return (
    <XStack alignItems="center" justifyContent="center">
      {renderAction(decrement, "remove")}
      {children}
      {renderAction(increment, "add")}
    </XStack>
  );
}
