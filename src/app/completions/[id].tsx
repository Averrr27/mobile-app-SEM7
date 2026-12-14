import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '../../components/PrimaryButton';
import { DetailRow, LoadingView, Notice, StateMessage } from '../../components/StateMessage';
import { colors, spacing } from '../../components/theme';
import { deleteCompletion } from '../../features/completions/saveCompletion';
import type { CompletionWithChore } from '../../features/completions/types';
import { useCompletion } from '../../features/completions/useCompletions';
import { formatDate, formatDuration, formatRange, formatTimeRange } from '../../features/dates';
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
        onAction={() => router.dismissTo('/history')}
      />
    );
  } else {
    const completion = state.data;
    content = (
      <ScrollView contentContainerStyle={styles.content}>
        {flash ? <Notice message={flash} /> : null}
        <Pressable
          accessibilityRole="link"
          accessibilityHint="Otwiera szczegóły obowiązku"
          onPress={() => router.push({ pathname: '/chores/[id]', params: { id: completion.choreId } })}
          style={({ pressed }) => [styles.chore, pressed && styles.pressed]}
        >
          <Text style={styles.choreName} numberOfLines={2}>
            {completion.choreName}
          </Text>
          <Ionicons name="chevron-forward" size={22} color={colors.primary} />
        </Pressable>

        <View style={styles.details}>
          <DetailRow label="Data" value={formatDate(new Date(completion.startAt))} />
          <DetailRow label="Godziny" value={formatTimeRange(completion.startAt, completion.endAt)} />
          <DetailRow label="Czas trwania" value={formatDuration(completion.startAt, completion.endAt)} />
          <DetailRow label="Uwagi" value={completion.notes ?? 'Brak'} />
        </View>

        <View style={styles.footer}>
          {deleteError ? <Notice tone="error" message={deleteError} /> : null}
          <View style={styles.footerRow}>
            <View style={styles.footerButton}>
              <PrimaryButton
                label="Edytuj"
                variant="secondary"
                onPress={() =>
                  router.push({ pathname: '/completions/form', params: { id: completion.id } })
                }
              />
            </View>
            <View style={styles.footerButton}>
              <PrimaryButton
                label={deleting ? 'Usuwanie...' : 'Usuń'}
                variant="danger"
                disabled={deleting}
                onPress={() => confirmDelete(completion)}
              />
            </View>
          </View>
        </View>
      </ScrollView>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Wykonanie' }} />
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
  chore: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  pressed: {
    opacity: 0.6,
  },
  choreName: {
    flexShrink: 1,
    fontSize: 26,
    fontWeight: '700',
    color: colors.primary,
  },
  details: {
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: 12,
    backgroundColor: colors.surface,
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
