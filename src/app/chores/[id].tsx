import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';

import { CompletionListItem } from '../../components/ChoreListItem';
import { SectionHeader } from '../../components/Controls';
import { DueCard } from '../../components/DueInfo';
import { PrimaryButton } from '../../components/PrimaryButton';
import { LoadingView, Notice, StateMessage } from '../../components/StateMessage';
import { colors, fontSize, spacing } from '../../components/theme';
import { formatInterval } from '../../features/chores/format';
import { nextDueDate } from '../../features/chores/rules';
import { deleteChore } from '../../features/chores/saveChore';
import type { Chore } from '../../features/chores/types';
import { useChore } from '../../features/chores/useChores';
import { useCompletions } from '../../features/completions/useCompletions';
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
    const nextDue = nextDueDate(history[0]?.startAt ?? null, current.intervalDays);

    content = (
      <ScrollView contentContainerStyle={styles.content}>
        {flash ? <Notice message={flash} /> : null}
        <View style={styles.heading}>
          <Text style={styles.name} accessibilityRole="header">
            {current.name}
          </Text>
          <Text style={styles.muted}>{formatInterval(current.intervalDays)}</Text>
        </View>

        <DueCard nextDue={nextDue} now={new Date()} />
        <PrimaryButton
          label="Dodaj wykonanie"
          onPress={() => router.push({ pathname: '/completions/form', params: { choreId: current.id } })}
        />

        <View>
          <SectionHeader title="Historia" count={history.length} />
          {history.length === 0 ? (
            <Text style={styles.muted}>Brak wykonań tego obowiązku.</Text>
          ) : (
            <View style={styles.history}>
              {history.map((completion) => (
                <CompletionListItem
                  key={completion.id}
                  completion={completion}
                  showChoreName={false}
                  onPress={() =>
                    router.push({ pathname: '/completions/[id]', params: { id: completion.id } })
                  }
                />
              ))}
            </View>
          )}
        </View>

        <View style={styles.footer}>
          {deleteError ? <Notice tone="error" message={deleteError} /> : null}
          <View style={styles.footerRow}>
            <View style={styles.footerButton}>
              <PrimaryButton
                label="Edytuj"
                variant="secondary"
                onPress={() => router.push({ pathname: '/chores/form', params: { id: current.id } })}
              />
            </View>
            <View style={styles.footerButton}>
              <PrimaryButton
                label={deleting ? 'Usuwanie...' : 'Usuń'}
                variant="danger"
                disabled={deleting}
                onPress={() => confirmDelete(current)}
              />
            </View>
          </View>
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Obowiązek' }} />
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
  heading: {
    gap: spacing.xs,
  },
  name: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.text,
  },
  muted: {
    fontSize: fontSize.body,
    color: colors.muted,
  },
  history: {
    gap: spacing.sm,
  },
  footer: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  footerRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  footerButton: {
    flex: 1,
  },
});
