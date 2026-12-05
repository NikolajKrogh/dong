import React from 'react';
import { Text, YStack } from 'tamagui';
import { ShellActionButton } from '../../components/ui';
import { useAccountAuth, buildAccountAuthRoute } from '../account';

const accountRecovery = {
  signedOut: { message: 'Sign in to manage friends.', label: 'Sign in', route: '/auth' },
  needsUsername: { message: 'Choose a username to manage friends.', label: 'Choose username', route: '/auth/onboarding' },
  recoveringPassword: { message: 'Finish resetting your password to manage friends.', label: 'Reset password', route: '/auth/reset-password' },
} as const;

export default function FriendsAccessScreen({ returnTo }: { returnTo: string }) {
  const { status } = useAccountAuth();
  const recovery = status === 'loading' || status === 'ready' ? null : accountRecovery[status];
  return <YStack gap="$3">
    <Text color="$textMuted">{recovery?.message ?? 'Loading your account…'}</Text>
    {recovery ? <ShellActionButton label={recovery.label}
      href={buildAccountAuthRoute(recovery.route, returnTo) as never} /> : null}
    <ShellActionButton variant="surface" label="Home" href="/" />
  </YStack>;
}
