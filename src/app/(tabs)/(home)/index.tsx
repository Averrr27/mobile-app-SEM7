import { Stack, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';

import { ChoreListItem } from '../../../components/ChoreListItem';
import { ActiveFiltersBar, SearchField, SectionHeader, SelectButton } from '../../../components/Controls';
import { HeaderButtons, HeaderIconButton } from '../../../components/HeaderIconButton';
import { OptionSheet } from '../../../components/OptionSheet';
import { LoadingView, Notice, StateMessage } from '../../../components/StateMessage';
import { colors, spacing } from '../../../components/theme';
import {
  CHORE_SORT_OPTIONS,
  filterAndSortChores,
  groupChoresByStatus,
  type ChoreSort,
} from '../../../features/chores/rules';
import { useChoreSummaries } from '../../../features/chores/useChores';
import { useFlashMessage } from '../../../lib/useFocusQuery';

const DEFAULT_SORT: ChoreSort = 'name-asc';

export default function ChoreListScreen() {
  const router = useRouter();
  const { state, retry } = useChoreSummaries();
  const flash = useFlashMessage();
  const [toolsOpen, setToolsOpen] = useState(false);
  const [sortOpen, setSortOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<ChoreSort>(DEFAULT_SORT);

  const openNewChore = () => router.push('/chores/form');
  const today = new Date();
  const hasChores = state.status === 'ready' && state.data.length > 0;
  const sortLabel = CHORE_SORT_OPTIONS.find((o) => o.value === sort)?.label ?? '';
  const searchActive = search.trim().length > 0;
  const customized = searchActive || sort !== DEFAULT_SORT;

  const visible = useMemo(
    () => (state.status === 'ready' ? filterAndSortChores(state.data, search, sort) : []),
    [state, search, sort],
  );
  const sections = groupChoresByStatus(visible, today);

  const resetTools = () => {
    setSearch('');
    setSort(DEFAULT_SORT);
  };

  const summary = [searchActive ? `„${search.trim()}”` : null, sort !== DEFAULT_SORT ? sortLabel : null]
    .filter(Boolean)
    .join(', ');

  let content;
  if (state.status === 'loading') {
    content = <LoadingView />;
  } else if (state.status === 'error') {
    content = (
      <StateMessage
        tone="error"
        message="Nie udało się wczytać obowiązków."
        actionLabel="Spróbuj ponownie"
        onAction={retry}
      />
    );
  } else if (state.data.length === 0) {
    content = (
      <>
        {flash ? (
          <View style={styles.flash}>
            <Notice message={flash} />
          </View>
        ) : null}
        <StateMessage
          message="Nie masz jeszcze żadnych obowiązków."
          actionLabel="Dodaj obowiązek"
          onAction={openNewChore}
        />
      </>
    );
  } else {
    content = (
      <>
        {toolsOpen ? (
          <View style={styles.tools}>
            <SearchField
              value={search}
              placeholder="Szukaj po nazwie"
              onChangeText={setSearch}
              autoFocus
            />
            <View style={styles.toolsRow}>
              <SelectButton
                label="Sortuj"
                value={sortLabel}
                active={sort !== DEFAULT_SORT}
                onPress={() => setSortOpen(true)}
              />
            </View>
          </View>
        ) : customized ? (
          <ActiveFiltersBar summary={summary} onClear={resetTools} />
        ) : null}
        <SectionList
          sections={sections}
          keyExtractor={(chore) => chore.id}
          renderItem={({ item }) => (
            <ChoreListItem
              chore={item}
              today={today}
              onPress={() => router.push({ pathname: '/chores/[id]', params: { id: item.id } })}
            />
          )}
          renderSectionHeader={({ section }) => (
            <SectionHeader title={section.title} count={section.data.length} />
          )}
          stickySectionHeadersEnabled={false}
          ItemSeparatorComponent={Separator}
          contentContainerStyle={styles.list}
          contentInsetAdjustmentBehavior="automatic"
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          ListHeaderComponent={flash ? <Notice message={flash} /> : undefined}
          ListEmptyComponent={
            <StateMessage
              message={`Brak obowiązków pasujących do „${search.trim()}”.`}
              actionLabel="Wyczyść wyszukiwanie"
              onAction={() => setSearch('')}
            />
          }
        />
        <OptionSheet
          visible={sortOpen}
          title="Sortuj"
          options={CHORE_SORT_OPTIONS}
          selected={sort}
          onSelect={setSort}
          onClose={() => setSortOpen(false)}
        />
      </>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: 'Obowiązki',
          headerRight: () => (
            <HeaderButtons>
              {hasChores ? (
                <HeaderIconButton
                  icon={toolsOpen ? 'close' : 'search'}
                  accessibilityLabel={toolsOpen ? 'Ukryj wyszukiwanie i sortowanie' : 'Szukaj i sortuj'}
                  selected={toolsOpen}
                  onPress={() => setToolsOpen((open) => !open)}
                />
              ) : null}
              <HeaderIconButton icon="add" accessibilityLabel="Dodaj obowiązek" onPress={openNewChore} />
            </HeaderButtons>
          ),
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
  flash: {
    padding: spacing.md,
  },
  tools: {
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  toolsRow: {
    flexDirection: 'row',
  },
  list: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.lg,
  },
  separator: {
    height: spacing.sm,
  },
});
