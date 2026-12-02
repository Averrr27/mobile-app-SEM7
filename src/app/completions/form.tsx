import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';

import { PrimaryButton } from '../../components/PrimaryButton';
import { LoadingView, Notice, StateMessage } from '../../components/StateMessage';
import { ChipGroup, DateTimeField, TextField } from '../../components/TextField';
import { colors, spacing } from '../../components/theme';
import type { Chore } from '../../features/chores/types';
import { useChores } from '../../features/chores/useChores';
import {
  completionToInput,
  defaultCompletionInput,
  type CompletionErrors,
  type CompletionInput,
} from '../../features/completions/rules';
import { saveCompletion } from '../../features/completions/saveCompletion';
import { useCompletion } from '../../features/completions/useCompletions';
import { setFlash } from '../../lib/useFocusQuery';

/**
 * Wspólny ekran dodawania (/completions/form, opcjonalnie ?choreId=...)
 * i edycji (/completions/form?id=...) wykonania.
 */
export default function CompletionFormScreen() {
  const router = useRouter();
  const { id, choreId } = useLocalSearchParams<{ id?: string; choreId?: string }>();
  const chores = useChores();

  let content;
  if (chores.state.status === 'loading') {
    content = <LoadingView />;
  } else if (chores.state.status === 'error') {
    content = (
      <StateMessage
        tone="error"
        message="Nie udało się wczytać obowiązków."
        actionLabel="Spróbuj ponownie"
        onAction={chores.retry}
      />
    );
  } else if (chores.state.data.length === 0) {
    content = (
      <StateMessage
        message="Najpierw dodaj obowiązek."
        actionLabel="Dodaj obowiązek"
        onAction={() => router.replace('/chores/form')}
      />
    );
  } else if (id) {
    content = <EditCompletion id={id} chores={chores.state.data} />;
  } else {
    const list = chores.state.data;
    // Obowiązek z parametru trasy, a gdy jest tylko jeden, wybieramy go od razu.
    const preselected = list.some((c) => c.id === choreId)
      ? (choreId ?? null)
      : list.length === 1
        ? list[0].id
        : null;
    content = (
      <CompletionForm
        id={null}
        chores={list}
        initialValues={defaultCompletionInput(new Date(), preselected)}
        onSaved={(completionId) => {
          setFlash('Zapisano wykonanie.');
          router.replace({ pathname: '/completions/[id]', params: { id: completionId } });
        }}
      />
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: id ? 'Edycja wykonania' : 'Nowe wykonanie' }} />
      {content}
    </>
  );
}

function EditCompletion({ id, chores }: { id: string; chores: Chore[] }) {
  const router = useRouter();
  const { state, retry } = useCompletion(id);

  if (state.status === 'loading') {
    return <LoadingView />;
  }
  if (state.status === 'error') {
    return (
      <StateMessage
        tone="error"
        message="Nie udało się wczytać wykonania."
        actionLabel="Spróbuj ponownie"
        onAction={retry}
      />
    );
  }
  if (state.data === null) {
    return (
      <StateMessage
        message="Nie znaleziono wykonania."
        actionLabel="Wróć do listy"
        onAction={() => router.dismissTo('/completions')}
      />
    );
  }
  return (
    <CompletionForm
      id={id}
      chores={chores}
      initialValues={completionToInput(state.data)}
      onSaved={() => {
        setFlash('Zapisano zmiany.');
        router.back();
      }}
    />
  );
}

type FormProps = {
  id: string | null;
  chores: Chore[];
  initialValues: CompletionInput;
  onSaved: (completionId: string) => void;
};

function CompletionForm({ id, chores, initialValues, onSaved }: FormProps) {
  const db = useSQLiteContext();
  const [values, setValues] = useState<CompletionInput>(initialValues);
  const [errors, setErrors] = useState<CompletionErrors>({});
  const [formError, setFormError] = useState<string>();
  const [saving, setSaving] = useState(false);

  /** Zmiana pola czyści jego błąd; zmiana obowiązku, daty lub godzin czyści też błędy konfliktów. */
  const update = <K extends keyof CompletionInput>(
    key: K,
    value: CompletionInput[K],
    clear: (keyof CompletionErrors)[],
  ) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => {
      const next = { ...prev };
      for (const field of clear) delete next[field];
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setFormError(undefined);
    const result = await saveCompletion(db, values, id);
    if (result.ok) {
      onSaved(result.completion.id);
      return;
    }
    setErrors(result.errors);
    setFormError(result.formError);
    setSaving(false);
  };

  const choreOptions = chores.map((chore) => ({ value: chore.id, label: chore.name }));

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <ChipGroup
          label="Obowiązek"
          options={choreOptions}
          selected={values.choreId}
          onChange={(choreId) => update('choreId', choreId, ['choreId', 'date', 'time'])}
          error={errors.choreId}
        />
        <DateTimeField
          label="Data"
          mode="date"
          value={values.date}
          maximumDate={new Date()}
          onChange={(date) => update('date', date, ['date', 'time'])}
          error={errors.date}
        />
        <DateTimeField
          label="Początek"
          mode="time"
          value={values.startTime}
          onChange={(time) => update('startTime', time, ['date', 'time'])}
        />
        <DateTimeField
          label="Koniec"
          mode="time"
          value={values.endTime}
          onChange={(time) => update('endTime', time, ['date', 'time'])}
          error={errors.time}
        />
        <TextField
          label="Uwagi (opcjonalnie)"
          placeholder="np. zabrakło worków"
          value={values.notes}
          onChangeText={(notes) => update('notes', notes, ['notes'])}
          error={errors.notes}
          multiline
          textAlignVertical="top"
        />
        {formError ? <Notice tone="error" message={formError} /> : null}
        <PrimaryButton
          label={saving ? 'Zapisywanie...' : 'Zapisz'}
          onPress={handleSave}
          disabled={saving}
        />
      </ScrollView>
    </KeyboardAvoidingView>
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
});
