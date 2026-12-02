import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CompletionListItem } from '../../components/ChoreListItem';
import { PrimaryButton } from '../../components/PrimaryButton';
import { LoadingView, Notice, StateMessage } from '../../components/StateMessage';
import { ChipGroup } from '../../components/TextField';
import { colors, spacing } from '../../components/theme';
import { useChores } from '../../features/chores/useChores';
import type { CompletionSort } from '../../features/completions/types';
import {
  COMPLETION_PERIOD_OPTIONS,
  COMPLETION_SORT_OPTIONS,
  useCompletions,
  type CompletionPeriod,
} from '../../features/completions/useCompletions';
import { useFlashMessage } from '../../lib/useFocusQuery';

const ALL = 'all';

export default function CompletionListScreen() {
  const router = useRouter();
  const flash = useFlashMessage();
  const [choreFilter, setChoreFilter] = useState<string>(ALL);
  const [period, setPeriod] = useState<CompletionPeriod>('all');
  const [sort, setSort] = useState<CompletionSort>('newest');

  const chores = useChores();
  const choreList = chores.state.status === 'ready' ? chores.state.data : [];
  // Filtr wskazujący obowiązek, którego już nie ma, traktujemy jak „Wszystkie”.
  const activeChoreId =
    choreFilter !== ALL && choreList.some((c) => c.id === choreFilter) ? choreFilter : undefined;
  const completions = useCompletions(activeChoreId, period, sort);

  const filtersActive = activeChoreId !== undefined || period !== 'all';

  let content;
  if (chores.state.status === 'loading' || completions.state.status === 'loading') {
    content = <LoadingView />;
  } else if (chores.state.status === 'error' || completions.state.status === 'error') {
    content = (
      <StateMessage
        tone="error"
        message="Nie udało się wczytać wykonań."
        actionLabel="Spróbuj ponownie"
        onAction={() => {
          chores.retry();
          completions.retry();
        }}
      />
    );
  } else if (choreList.length === 0) {
    content = (
      <StateMessage
        message="Najpierw dodaj obowiązek, a potem zapisuj jego wykonania."
        actionLabel="Dodaj obowiązek"
        onAction={() => router.push('/chores/form')}
      />
    );
  } else {
    const choreOptions = [
      { value: ALL, label: 'Wszystkie' },
      ...choreList.map((chore) => ({ value: chore.id, label: chore.name })),
    ];
    content = (
      <>
        <FlatList
          data={completions.state.data}
          keyExtractor={(completion) => completion.id}
          renderItem={({ item }) => (
            <CompletionListItem
              completion={item}
              onPress={() => router.push({ pathname: '/completions/[id]', params: { id: item.id } })}
            />
          )}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <View style={styles.controls}>
              {flash ? <Notice message={flash} /> : null}
              <ChipGroup
                label="Obowiązek"
                options={choreOptions}
                selected={activeChoreId ?? ALL}
                onChange={setChoreFilter}
              />
              <ChipGroup
                label="Okres"
                options={COMPLETION_PERIOD_OPTIONS}
                selected={period}
                onChange={setPeriod}
              />
              <ChipGroup
                label="Sortuj po dacie"
                options={COMPLETION_SORT_OPTIONS}
                selected={sort}
                onChange={setSort}
              />
            </View>
          }
          ListEmptyComponent={
            filtersActive ? (
              <StateMessage
                message="Brak wykonań dla wybranych filtrów."
                actionLabel="Wyczyść filtry"
                onAction={() => {
                  setChoreFilter(ALL);
                  setPeriod('all');
                }}
              />
            ) : (
              <StateMessage message="Nie masz jeszcze żadnych wykonań." />
            )
          }
        />
        <View style={styles.footer}>
          <PrimaryButton
            label="Dodaj wykonanie"
            onPress={() =>
              router.push({
                pathname: '/completions/form',
                params: activeChoreId ? { choreId: activeChoreId } : {},
              })
            }
          />
        </View>
      </>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen options={{ title: 'Wykonania' }} />
      {content}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  list: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  controls: {
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  footer: {
    padding: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
