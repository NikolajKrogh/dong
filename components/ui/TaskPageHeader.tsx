import React from "react";
import { Platform } from "react-native";
import { H1, XStack } from "tamagui";
import { useColors } from "../../styles/theme";
import { typography } from "../../styles/typeAndSpacing";
import AppIcon from "./AppIcon";
import { ShellActionButton } from "./ShellActionButton";

type TaskPageHeaderProps = {
  title: string;
  onBack: () => void;
  trailing?: React.ReactNode;
  testID?: string;
  backTestID?: string;
};

export function TaskPageHeader({
  title,
  onBack,
  trailing,
  testID,
  backTestID,
}: TaskPageHeaderProps): React.JSX.Element {
  const colors = useColors();

  return (
    <XStack
      testID={testID}
      alignItems="center"
      gap="$2"
      paddingHorizontal="$3"
      paddingVertical="$2"
      backgroundColor="$surface"
      borderBottomWidth={1}
      borderBottomColor="$borderSubtle"
    >
      <ShellActionButton
        testID={backTestID}
        accessibilityLabel="Back"
        variant="text"
        widthMode="fit"
        alignSelf="center"
        flexShrink={0}
        padding="$0"
        onPress={onBack}
        icon={<AppIcon name="arrow-back" size={24} color={colors.textPrimary} />}
      />
      <H1
        unstyled
        {...(Platform.OS === "web" ? {} : { accessibilityRole: "header" as const })}
        color="$textPrimary"
        fontFamily="$body"
        {...typography.heading}
        margin={0}
        flex={1}
        minWidth={0}
      >
        {title}
      </H1>
      {trailing}
    </XStack>
  );
}
