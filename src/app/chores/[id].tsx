import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CompletionListItem } from '../../components/ChoreListItem';
import { PrimaryButton } from '../../components/PrimaryButton';
import { DetailRow, LoadingView, Notice, StateMessage } from '../../components/StateMessage';
import { colors, fontSize, spacing } from '../../components/theme';
import { formatInterval } from '../../features/chores/format';
import { describeDue, nextDueDate } from '../../features/chores/rules';
import { deleteChore } from '../../features/chores/saveChore';
import type { Chore } from '../../features/chores/types';
import { useChore } from '../../features/chores/useChores';
import { useCompletions } from '../../features/completions/useCompletions';
import { formatRange } from '../../features/dates';
import { setFlash, useFlashMessage } from '../../lib/useFocusQuery';

export default function ChoreDetailsScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const chore = useChore(id);
  const completions = useCompletions(id, 'all', 'newest');
  const flash = useFlashMessage();
  const [deleteError, setDeleteError] = useState<string>();
  const [deleting, setDeleting] = useState(false);

  const runDelete = async (target: Chore) => {
    setDeleting(true);
    setDeleteError(undefined);
    const result = await deleteChore(db, target.id);
    setDeleting(false);
    if (result.ok) {
      setFlash(`Usunięto obowiązek „${target.name}”.`);
      router.dismissTo('/');
      return;
    }
    setDeleteError(result.message);
  };

  const confirmDelete = (target: Chore) => {
    Alert.alert('Usunąć obowiązek?', `„${target.name}” zostanie trwale usunięty.`, [
      { text: 'Anuluj', style: 'cancel' },
      { text: 'Usuń', style: 'destructive', onPress: () => runDelete(target) },
    ]);
  };

  let content;
  if (chore.state.status === 'loading' || completions.state.status === 'loading') {
    content = <LoadingView />;
  } else if (chore.state.status === 'error' || completions.state.status === 'error') {
    content = (
      <StateMessage
        tone="error"
        message="Nie udało się wczytać obowiązku."
        actionLabel="Spróbuj ponownie"
        onAction={() => {
          chore.retry();
          completions.retry();
        }}
      />
    );
  } else if (chore.state.data === null) {
    content = (
      <StateMessage
        message="Nie znaleziono obowiązku."
        actionLabel="Wróć do listy"
        onAction={() => router.dismissTo('/')}
      />
    );
  } else {
    const current = chore.state.data;
    const history = completions.state.data;
    const last = history[0];
    const nextDue = nextDueDate(last?.startAt ?? null, current.intervalDays);

    content = (
      <ScrollView contentContainerStyle={styles.content}>
        {flash ? <Notice message={flash} /> : null}
        <DetailRow label="Nazwa" value={current.name} />
        <DetailRow label="Interwał" value={formatInterval(current.intervalDays)} />
        <DetailRow
          label="Ostatnie wykonanie"
          value={last ? formatRange(last.startAt, last.endAt) : 'Brak'}
        />
        <DetailRow label="Termin kolejnego wykonania" value={describeDue(nextDue, new Date())} />

        <View style={styles.actions}>
          <PrimaryButton
            label="Dodaj wykonanie"
            onPress={() =>
              router.push({ pathname: '/completions/form', params: { choreId: current.id } })
            }
          />
          <PrimaryButton
            label="Edytuj obowiązek"
            variant="secondary"
            onPress={() => router.push({ pathname: '/chores/form', params: { id: current.id } })}
          />
        </View>

        <Text style={styles.sectionTitle} accessibilityRole="header">
          Historia wykonań ({history.length})
        </Text>
        {history.length === 0 ? (
          <Text style={styles.muted}>Brak wykonań tego obowiązku.</Text>
        ) : (
          history.map((completion) => (
            <CompletionListItem
              key={completion.id}
              completion={completion}
              showChoreName={false}
              onPress={() =>
                router.push({ pathname: '/completions/[id]', params: { id: completion.id } })
              }
            />
          ))
        )}

        <View style={styles.danger}>
          {deleteError ? <Notice tone="error" message={deleteError} /> : null}
          <PrimaryButton
            label={deleting ? 'Usuwanie...' : 'Usuń obowiązek'}
            variant="danger"
            disabled={deleting}
            onPress={() => confirmDelete(current)}
          />
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Szczegóły obowiązku' }} />
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    gap: spacing.md,
  },
  actions: {
    gap: spacing.sm,
  },
  sectionTitle: {
    marginTop: spacing.sm,
    fontSize: fontSize.title,
    fontWeight: '600',
    color: colors.text,
  },
  muted: {
    fontSize: fontSize.body,
    color: colors.muted,
  },
  danger: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
});
