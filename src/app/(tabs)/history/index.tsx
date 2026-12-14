import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, SectionList, StyleSheet, View } from 'react-native';

import { CompletionListItem } from '../../../components/ChoreListItem';
import { ActiveFiltersBar, SectionHeader, SelectButton } from '../../../components/Controls';
import { HeaderButtons, HeaderIconButton } from '../../../components/HeaderIconButton';
import { OptionSheet } from '../../../components/OptionSheet';
import { LoadingView, Notice, StateMessage } from '../../../components/StateMessage';
import { colors, spacing } from '../../../components/theme';
import { useChores } from '../../../features/chores/useChores';
import { groupCompletionsByDay } from '../../../features/completions/rules';
import type { CompletionSort } from '../../../features/completions/types';
import {
  COMPLETION_PERIOD_OPTIONS,
  COMPLETION_SORT_OPTIONS,
  useCompletions,
  type CompletionPeriod,
} from '../../../features/completions/useCompletions';
import { useFlashMessage } from '../../../lib/useFocusQuery';

const ALL = 'all';
const DEFAULT_SORT: CompletionSort = 'newest';

type Sheet = 'chore' | 'period' | 'sort' | null;

export default function CompletionListScreen() {
  const router = useRouter();
  const flash = useFlashMessage();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [sheet, setSheet] = useState<Sheet>(null);
  const [choreFilter, setChoreFilter] = useState<string>(ALL);
  const [period, setPeriod] = useState<CompletionPeriod>('all');
  const [sort, setSort] = useState<CompletionSort>(DEFAULT_SORT);

  const chores = useChores();
  const choreList = chores.state.status === 'ready' ? chores.state.data : [];
  const activeChore = choreFilter !== ALL ? choreList.find((c) => c.id === choreFilter) : undefined;
  const completions = useCompletions(activeChore?.id, period, sort);

  const openNewCompletion = () =>
    router.push({
      pathname: '/completions/form',
      params: activeChore ? { choreId: activeChore.id } : {},
    });

  const periodLabel = COMPLETION_PERIOD_OPTIONS.find((o) => o.value === period)?.label ?? '';
  const sortLabel = COMPLETION_SORT_OPTIONS.find((o) => o.value === sort)?.label ?? '';
  const filtersActive = activeChore !== undefined || period !== 'all';
  const customized = filtersActive || sort !== DEFAULT_SORT;

  const resetFilters = () => {
    setChoreFilter(ALL);
    setPeriod('all');
    setSort(DEFAULT_SORT);
  };

  const summary = [
    activeChore?.name,
    period !== 'all' ? periodLabel.toLowerCase() : null,
    sort !== DEFAULT_SORT ? sortLabel.toLowerCase() : null,
  ]
    .filter(Boolean)
    .join(', ');

  const choreOptions = [
    { value: ALL, label: 'Wszystkie' },
    ...choreList.map((chore) => ({ value: chore.id, label: chore.name })),
  ];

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
    const sections = groupCompletionsByDay(completions.state.data, new Date());
    content = (
      <>
        {filtersOpen ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.toolsScroll}
            contentContainerStyle={styles.tools}
          >
            <SelectButton
              label="Obowiązek"
              value={activeChore?.name ?? 'Wszystkie'}
              active={activeChore !== undefined}
              onPress={() => setSheet('chore')}
            />
            <SelectButton
              label="Okres"
              value={periodLabel}
              active={period !== 'all'}
              onPress={() => setSheet('period')}
            />
            <SelectButton
              label="Sortuj"
              value={sortLabel}
              active={sort !== DEFAULT_SORT}
              onPress={() => setSheet('sort')}
            />
          </ScrollView>
        ) : customized ? (
          <ActiveFiltersBar summary={summary} onClear={resetFilters} />
        ) : null}
        <SectionList
          sections={sections}
          keyExtractor={(completion) => completion.id}
          renderItem={({ item }) => (
            <CompletionListItem
              completion={item}
              onPress={() => router.push({ pathname: '/completions/[id]', params: { id: item.id } })}
            />
          )}
          renderSectionHeader={({ section }) => <SectionHeader title={section.title} />}
          stickySectionHeadersEnabled={false}
          ItemSeparatorComponent={Separator}
          contentContainerStyle={styles.list}
          contentInsetAdjustmentBehavior="automatic"
          ListHeaderComponent={flash ? <Notice message={flash} /> : undefined}
          ListEmptyComponent={
            filtersActive ? (
              <StateMessage
                message="Brak wykonań dla wybranych filtrów."
                actionLabel="Wyczyść filtry"
                onAction={resetFilters}
              />
            ) : (
              <StateMessage
                message="Nie masz jeszcze żadnych wykonań."
                actionLabel="Dodaj wykonanie"
                onAction={openNewCompletion}
              />
            )
          }
        />
        <OptionSheet
          visible={sheet === 'chore'}
          title="Obowiązek"
          options={choreOptions}
          selected={activeChore?.id ?? ALL}
          onSelect={setChoreFilter}
          onClose={() => setSheet(null)}
        />
        <OptionSheet
          visible={sheet === 'period'}
          title="Okres"
          options={COMPLETION_PERIOD_OPTIONS}
          selected={period}
          onSelect={setPeriod}
          onClose={() => setSheet(null)}
        />
        <OptionSheet
          visible={sheet === 'sort'}
          title="Sortuj"
          options={COMPLETION_SORT_OPTIONS}
          selected={sort}
          onSelect={setSort}
          onClose={() => setSheet(null)}
        />
      </>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: 'Wykonania',
          headerRight:
            choreList.length > 0
              ? () => (
                  <HeaderButtons>
                    <HeaderIconButton
                      icon={filtersOpen ? 'close' : 'options-outline'}
                      accessibilityLabel={filtersOpen ? 'Ukryj filtry' : 'Filtry i sortowanie'}
                      selected={filtersOpen}
                      onPress={() => setFiltersOpen((open) => !open)}
                    />
                    <HeaderIconButton
                      icon="add"
                      accessibilityLabel="Dodaj wykonanie"
                      onPress={openNewCompletion}
                    />
                  </HeaderButtons>
                )
              : undefined,
        }}
      />
      {content}
    </View>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  toolsScroll: {
    flexGrow: 0,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  tools: {
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  list: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.lg,
  },
  separator: {
    height: spacing.sm,
  },
});
