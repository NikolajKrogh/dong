import React, { useId, useRef } from 'react';
import { TextInput } from 'react-native';
import { Label, XStack, YStack } from 'tamagui';
import AppIcon from '../../components/ui/AppIcon';
import { ShellActionButton } from '../../components/ui';
import { useColors } from '../../styles/theme';

interface FriendSearchFieldProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
}

export default function FriendSearchField({ value, onChange, onSubmit }: FriendSearchFieldProps) {
  const colors = useColors();
  const inputId = useId();
  const inputRef = useRef<TextInput>(null);

  function clearSearch() {
    onChange('');
    inputRef.current?.focus();
  }

  return (
    <YStack gap="$1">
      <Label htmlFor={inputId} color="$color" fontSize={14} fontWeight="600" lineHeight={20}>
        Username
      </Label>
      <XStack alignItems="center" gap="$2">
        <XStack
          flex={1}
          minWidth={0}
          alignItems="center"
          backgroundColor="$surface"
          borderColor="$borderColor"
          borderWidth={1}
          borderRadius="$3"
          paddingHorizontal="$2"
          minHeight={48}
          focusWithinStyle={{ borderColor: '$focus' }}
        >
          <TextInput
            ref={inputRef}
            nativeID={inputId}
            accessibilityLabel="Username"
            value={value}
            onChangeText={onChange}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            onSubmitEditing={onSubmit}
            style={{ flex: 1, minWidth: 0, paddingVertical: 12, color: colors.textPrimary, fontSize: 16 }}
          />
          {value ? (
            <ShellActionButton
              variant="text"
              size="small"
              widthMode="fit"
              alignSelf="center"
              accessibilityLabel="Clear search"
              icon={<AppIcon name="close-circle" size={20} color={colors.textMuted} />}
              onPress={clearSearch}
            />
          ) : null}
        </XStack>
        <ShellActionButton widthMode="fit" alignSelf="center" label="Search" onPress={onSubmit} />
      </XStack>
    </YStack>
  );
}
