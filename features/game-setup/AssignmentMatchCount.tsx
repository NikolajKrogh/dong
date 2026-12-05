import React from "react";
import { Platform } from "react-native";
import { Text } from "tamagui";
import { getAdditionalMatchCountLabel } from "./assignmentCountCopy";

interface AssignmentMatchCountProps {
  selected: number;
  target: number;
  status?: string;
  testID?: string;
}

export function AssignmentMatchCount({
  selected,
  target,
  status,
  testID,
}: AssignmentMatchCountProps): React.JSX.Element {
  const countLabel = getAdditionalMatchCountLabel(selected, target);
  const label = status ? `${countLabel}, ${status}` : countLabel;
  return (
    <Text
      testID={testID}
      {...(Platform.OS === "web"
        ? { role: "status", "aria-label": label }
        : { accessibilityLabel: label, accessibilityLiveRegion: "polite" as const })}
      color="$color"
      fontSize={14}
      fontWeight="600"
      fontVariant={["tabular-nums"]}
    >
      {selected}/{target}
    </Text>
  );
}
