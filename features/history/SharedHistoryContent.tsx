import React, { useState } from 'react';
import { Text, XStack, YStack } from 'tamagui';
import { ShellActionButton } from '../../components/ui';
import { buildAccountAuthRoute } from '../account';
import GameDetailsModal from './GameDetailsModal';
import type { useSocialHistory } from './useSocialHistory';
import type { AccountStats } from './socialHistoryRepository';

type SharedHistoryView = ReturnType<typeof useSocialHistory>;

function formatDrinks(value: number | null | undefined): string {
  return value == null ? 'Unavailable' : value.toFixed(1);
}

function StatsColumn({ stats, label }: { stats: AccountStats; label: string }): React.ReactElement {
  return (
    <YStack flex={1} minWidth={140} gap="$2">
      <Text accessibilityRole="header" fontSize={18} fontWeight="700" color="$textPrimary">
        {label}
      </Text>
      <Text color="$textPrimary">{stats.games_participated} games participated</Text>
      <Text color="$textPrimary">{formatDrinks(stats.total_drinks)} total drinks</Text>
      <Text color="$textMuted">{formatDrinks(stats.average_drinks)} drinks per game</Text>
    </YStack>
  );
}

function SharedGames({
  view,
  onSelectGame,
}: {
  view: SharedHistoryView;
  onSelectGame: (id: string) => void;
}): React.ReactElement | null {
  const data = view.data;
  if (!data) return null;

  return (
    <>
      {data.games.items.map((game) => (
        <YStack key={game.id} gap="$2" paddingVertical="$2">
          <ShellActionButton
            role="button"
            variant="surface"
            label={`View shared game · ${new Date(game.date).toLocaleDateString()}`}
            onPress={() => onSelectGame(game.id)}
          />
          {game.players.filter((player) => player.leftAt).map((player) => (
            <Text key={player.id} color="$textMuted">
              {player.name} · Left early · {formatDrinks(player.drinksTaken)} drinks
            </Text>
          ))}
        </YStack>
      ))}
      {data.games.next_cursor ? (
        <ShellActionButton
          role="button"
          variant="surface"
          label={view.paging ? 'Loading…' : 'More shared games'}
          disabled={view.paging}
          onPress={() => { void view.loadGames(); }}
        />
      ) : null}
    </>
  );
}

function SharedTimeline({ view, username }: { view: SharedHistoryView; username: string }): React.ReactElement | null {
  const timeline = view.timeline;
  if (!timeline || !view.data) return null;

  return (
    <YStack gap="$2">
      <Text accessibilityRole="header" fontWeight="700" color="$textPrimary">
        Shared drink timeline · {timeline.next_cursor ? 'Partial' : 'Complete'}
      </Text>
      <Text color="$textMuted">Oldest to newest among the loaded shared games.</Text>
      {timeline.items.map((point) => (
        <YStack key={point.session_id} paddingVertical="$2">
          <Text color="$textPrimary">{new Date(point.completed_at).toLocaleDateString()}</Text>
          <Text color="$textPrimary">
            You: {formatDrinks(point.viewer_drinks)}{point.viewer_left_at ? ' · Left early' : ''}
            {' · '}{username}: {formatDrinks(point.target_drinks)}{point.target_left_at ? ' · Left early' : ''}
          </Text>
        </YStack>
      ))}
      {timeline.next_cursor ? (
        <ShellActionButton
          role="button"
          variant="surface"
          label="More timeline games"
          disabled={view.paging}
          onPress={() => { void view.loadTimeline(); }}
        />
      ) : null}
    </YStack>
  );
}

const accountRecovery: Partial<Record<
  NonNullable<SharedHistoryView['recoveryAction']>,
  { label: string; route: '/auth' | '/auth/onboarding' | '/auth/reset-password' }
>> = {
  signIn: { label: 'Sign in', route: '/auth' },
  chooseUsername: { label: 'Choose username', route: '/auth/onboarding' },
  resetPassword: { label: 'Reset password', route: '/auth/reset-password' },
};

function SharedHistoryStatus({ view, returnTo, onBack }: SharedHistoryContentProps): React.ReactElement {
  const action = view.recoveryAction;
  const accountAction = action ? accountRecovery[action] : undefined;
  return (
    <>
      {view.checking ? (
        <Text color="$textMuted" accessibilityLiveRegion="polite">Checking access…</Text>
      ) : null}
      {view.error ? (
        <YStack gap="$3">
          <Text color="$dangerForeground" accessibilityRole="alert">{view.error}</Text>
          {accountAction ? (
            <ShellActionButton
              label={accountAction.label}
              href={buildAccountAuthRoute(accountAction.route, returnTo) as never}
            />
          ) : null}
          {action === 'retry' ? (
            <ShellActionButton label="Retry" onPress={() => { void view.refresh(); }} />
          ) : null}
          {action === 'back' ? <ShellActionButton label="Go back" onPress={onBack} /> : null}
        </YStack>
      ) : null}
    </>
  );
}

function SharedTimelineAction({ view }: { view: SharedHistoryView }): React.ReactElement | null {
  if (!view.data?.shared.shared_games) return null;

  let label = 'Show drink timeline';
  let loadTimeline = view.loadTimeline;
  if (view.timeline) {
    label = 'Refresh shared history';
    loadTimeline = view.refresh;
  }
  if (view.paging) label = 'Loading…';

  return (
    <ShellActionButton
      role="button"
      variant="surface"
      label={label}
      disabled={view.paging}
      onPress={() => { void loadTimeline(); }}
    />
  );
}

function SharedHistoryDetails({
  view,
  onSelectGame,
}: {
  view: SharedHistoryView;
  onSelectGame: (id: string) => void;
}): React.ReactElement | null {
  const data = view.data;
  if (!data) return null;

  return (
    <YStack gap="$5">
      <Text color="$textMuted">
        Friends · {data.shared.shared_games} games together · All time
      </Text>
      <YStack gap="$3">
        <Text accessibilityRole="header" fontSize={22} fontWeight="700" color="$textPrimary">
          Overall stats
        </Text>
        <Text color="$textMuted">All completed online games, including games played separately.</Text>
        <XStack flexWrap="wrap" gap="$4">
          <StatsColumn stats={data.viewer} label="You" />
          <StatsColumn stats={data.target} label={data.target.username} />
        </XStack>
      </YStack>

      <YStack gap="$3">
        <Text accessibilityRole="header" fontSize={22} fontWeight="700" color="$textPrimary">
          Your games together
        </Text>
        <Text color="$textMuted">All time · Completed online games only</Text>
        <XStack flexWrap="wrap" gap="$4">
          <StatsColumn
            label="You"
            stats={{
              ...data.viewer,
              games_participated: data.shared.shared_games,
              total_drinks: data.shared.viewer_total_drinks,
              average_drinks: data.shared.viewer_average_drinks,
            }}
          />
          <StatsColumn
            label={data.target.username}
            stats={{
              ...data.target,
              games_participated: data.shared.shared_games,
              total_drinks: data.shared.target_total_drinks,
              average_drinks: data.shared.target_average_drinks,
            }}
          />
        </XStack>
        <Text color="$textPrimary">
          Higher drink count: You {data.shared.viewer_higher_count} · {data.target.username}{' '}
          {data.shared.target_higher_count} · Ties {data.shared.tied_count}
        </Text>
        <Text color="$textMuted">
          Counts describe recorded drinks. Players who left early participated for less time.
        </Text>
        {!data.shared.shared_games ? (
          <Text color="$textMuted">
            No completed online games together yet. Your overall stats are still available.
          </Text>
        ) : null}

        <SharedGames view={view} onSelectGame={onSelectGame} />
        <SharedTimelineAction view={view} />
        <SharedTimeline view={view} username={data.target.username} />
      </YStack>
    </YStack>
  );
}

interface SharedHistoryContentProps {
  view: SharedHistoryView;
  returnTo: string;
  onBack: () => void;
}

export default function SharedHistoryContent({ view, returnTo, onBack }: SharedHistoryContentProps): React.ReactElement {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = view.data?.games.items.find((game) => game.id === selectedId) ?? null;

  return (
    <YStack gap="$4">
      <SharedHistoryStatus view={view} returnTo={returnTo} onBack={onBack} />
      <SharedHistoryDetails view={view} onSelectGame={setSelectedId} />

      {selected ? (
        <GameDetailsModal visible game={selected} onClose={() => setSelectedId(null)} />
      ) : null}
    </YStack>
  );
}
