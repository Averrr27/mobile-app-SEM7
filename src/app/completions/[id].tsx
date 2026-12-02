import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, ScrollView, StyleSheet, View } from 'react-native';

import { PrimaryButton } from '../../components/PrimaryButton';
import { DetailRow, LoadingView, Notice, StateMessage } from '../../components/StateMessage';
import { colors, spacing } from '../../components/theme';
import { deleteCompletion } from '../../features/completions/saveCompletion';
import type { CompletionWithChore } from '../../features/completions/types';
import { useCompletion } from '../../features/completions/useCompletions';
import { formatRange } from '../../features/dates';
import { setFlash, useFlashMessage } from '../../lib/useFocusQuery';

export default function CompletionDetailsScreen() {
  const db = useSQLiteContext();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { state, retry } = useCompletion(id);
  const flash = useFlashMessage();
  const [deleteError, setDeleteError] = useState<string>();
  const [deleting, setDeleting] = useState(false);

  const runDelete = async (target: CompletionWithChore) => {
    setDeleting(true);
    setDeleteError(undefined);
    const result = await deleteCompletion(db, target.id);
    setDeleting(false);
    if (result.ok) {
      setFlash('Usunięto wykonanie.');
      router.back();
      return;
    }
    setDeleteError(result.message);
  };

  const confirmDelete = (target: CompletionWithChore) => {
    Alert.alert(
      'Usunąć wykonanie?',
      `${target.choreName}, ${formatRange(target.startAt, target.endAt)} zostanie trwale usunięte.`,
      [
        { text: 'Anuluj', style: 'cancel' },
        { text: 'Usuń', style: 'destructive', onPress: () => runDelete(target) },
      ],
    );
  };

  let content;
  if (state.status === 'loading') {
    content = <LoadingView />;
  } else if (state.status === 'error') {
    content = (
      <StateMessage
        tone="error"
        message="Nie udało się wczytać wykonania."
        actionLabel="Spróbuj ponownie"
        onAction={retry}
      />
    );
  } else if (state.data === null) {
    content = (
      <StateMessage
        message="Nie znaleziono wykonania."
        actionLabel="Wróć do listy"
        onAction={() => router.dismissTo('/completions')}
      />
    );
  } else {
    const completion = state.data;
    content = (
      <ScrollView contentContainerStyle={styles.content}>
        {flash ? <Notice message={flash} /> : null}
        <DetailRow label="Obowiązek" value={completion.choreName} />
        <DetailRow label="Kiedy" value={formatRange(completion.startAt, completion.endAt)} />
        <DetailRow label="Uwagi" value={completion.notes ?? 'Brak'} />
        <View style={styles.actions}>
          <PrimaryButton
            label="Edytuj wykonanie"
            onPress={() =>
              router.push({ pathname: '/completions/form', params: { id: completion.id } })
            }
          />
          <PrimaryButton
            label="Pokaż obowiązek"
            variant="secondary"
            onPress={() =>
              router.push({ pathname: '/chores/[id]', params: { id: completion.choreId } })
            }
          />
        </View>
        <View style={styles.danger}>
          {deleteError ? <Notice tone="error" message={deleteError} /> : null}
          <PrimaryButton
            label={deleting ? 'Usuwanie...' : 'Usuń wykonanie'}
            variant="danger"
            disabled={deleting}
            onPress={() => confirmDelete(completion)}
          />
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Szczegóły wykonania' }} />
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
  danger: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
});
