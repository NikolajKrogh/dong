import React, { useEffect, useRef } from "react";
import { AccessibilityInfo, Platform } from "react-native";
import { Text } from "tamagui";
import type { AssignmentRequestState } from "./useAssignmentPreview";

interface AssignmentRequestStatusProps {
  state?: AssignmentRequestState;
  error?: string | null;
  intent: "start" | "save";
  editable?: boolean;
}

export function AssignmentRequestStatus({
  state, error, intent, editable = false,
}: AssignmentRequestStatusProps): React.JSX.Element {
  const pending = state === "reviewing" || state === "committing";
  const visibleError = pending ? null : error;
  const message = visibleError ?? getRequestMessage(state, intent, editable);
  const previousMessage = useRef(message);
  useEffect(() => {
    if (Platform.OS === "ios" && message && previousMessage.current !== message) {
      AccessibilityInfo.announceForAccessibilityWithOptions(message, { queue: true });
    }
    previousMessage.current = message;
  }, [message]);
  return (
    <Text
      testID="assignment-request-status"
      {...(Platform.OS === "web"
        ? { role: "status", "aria-live": "polite", "aria-atomic": true }
        : { accessibilityLiveRegion: "polite" as const })}
      color={visibleError ? "$dangerForeground" : "$colorMuted"}
      fontSize={14}
    >
      {message}
    </Text>
  );
}

function getRequestMessage(
  state: AssignmentRequestState | undefined,
  intent: AssignmentRequestStatusProps["intent"],
  editable: boolean,
): string | undefined {
  switch (state) {
    case "reviewing": return editable ? "Generating assignments…" : "Preparing assignment preview…";
    case "reviewed": return editable ? "Assignments generated." : "Assignment preview ready.";
    case "committing": return intent === "start" ? "Starting the game…" : "Saving assignments…";
    case "committed": return intent === "start" ? "Game started." : "Assignments saved.";
    default: return undefined;
  }
}
