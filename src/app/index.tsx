import { Stack, useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ChoreListItem } from '../components/ChoreListItem';
import { PrimaryButton } from '../components/PrimaryButton';
import { LoadingView, Notice, StateMessage } from '../components/StateMessage';
import { ChipGroup, TextField } from '../components/TextField';
import { colors, spacing } from '../components/theme';
import { CHORE_SORT_OPTIONS, filterAndSortChores, type ChoreSort } from '../features/chores/rules';
import { useChoreSummaries } from '../features/chores/useChores';
import { useFlashMessage } from '../lib/useFocusQuery';

export default function ChoreListScreen() {
  const router = useRouter();
  const { state, retry } = useChoreSummaries();
  const flash = useFlashMessage();
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<ChoreSort>('name-asc');

  const openNewChore = () => router.push('/chores/form');
  const today = new Date();

  const visible = useMemo(
    () => (state.status === 'ready' ? filterAndSortChores(state.data, search, sort) : []),
    [state, search, sort],
  );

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
        <FlatList
          data={visible}
          keyExtractor={(chore) => chore.id}
          renderItem={({ item }) => (
            <ChoreListItem
              chore={item}
              today={today}
              onPress={() => router.push({ pathname: '/chores/[id]', params: { id: item.id } })}
            />
          )}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <View style={styles.controls}>
              {flash ? <Notice message={flash} /> : null}
              <TextField
                label="Szukaj"
                placeholder="Nazwa obowiązku"
                value={search}
                onChangeText={setSearch}
                autoCorrect={false}
                clearButtonMode="while-editing"
                returnKeyType="search"
              />
              <ChipGroup label="Sortuj" options={CHORE_SORT_OPTIONS} selected={sort} onChange={setSort} />
            </View>
          }
          ListEmptyComponent={
            <StateMessage
              message={`Brak obowiązków pasujących do „${search.trim()}”.`}
              actionLabel="Wyczyść wyszukiwanie"
              onAction={() => setSearch('')}
            />
          }
        />
        <View style={styles.footer}>
          <PrimaryButton
            label="Wykonania"
            variant="secondary"
            onPress={() => router.push('/completions')}
          />
          <PrimaryButton label="Dodaj obowiązek" onPress={openNewChore} />
        </View>
      </>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <Stack.Screen options={{ title: 'Obowiązki' }} />
      {content}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flash: {
    padding: spacing.md,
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
    gap: spacing.sm,
    padding: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
});
