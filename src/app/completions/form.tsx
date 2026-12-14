import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { SelectField } from '../../components/Controls';
import { HeaderTextButton } from '../../components/HeaderIconButton';
import { OptionSheet } from '../../components/OptionSheet';
import { LoadingView, Notice, StateMessage } from '../../components/StateMessage';
import { DateTimeField, TextField } from '../../components/TextField';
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
        onSaved={() => {
          setFlash('Dodano wykonanie.');
          router.back();
        }}
      />
    );
  }

  return (
    <>
      <Stack.Screen
        options={{
          title: id ? 'Edycja wykonania' : 'Nowe wykonanie',
          headerLeft: () => <HeaderTextButton label="Anuluj" onPress={() => router.back()} />,
        }}
      />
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
        onAction={() => router.dismissTo('/history')}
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
  onSaved: () => void;
};

function CompletionForm({ id, chores, initialValues, onSaved }: FormProps) {
  const db = useSQLiteContext();
  const [values, setValues] = useState<CompletionInput>(initialValues);
  const [errors, setErrors] = useState<CompletionErrors>({});
  const [formError, setFormError] = useState<string>();
  const [saving, setSaving] = useState(false);
  const [choreSheetOpen, setChoreSheetOpen] = useState(false);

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
      onSaved();
      return;
    }
    setErrors(result.errors);
    setFormError(result.formError);
    setSaving(false);
  };

  const choreOptions = chores.map((chore) => ({ value: chore.id, label: chore.name }));
  const selectedChore = chores.find((chore) => chore.id === values.choreId);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Stack.Screen
        options={{
          headerRight: () => (
            <HeaderTextButton
              label={saving ? 'Zapisywanie...' : 'Zapisz'}
              bold
              disabled={saving}
              onPress={handleSave}
            />
          ),
        }}
      />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        {formError ? <Notice tone="error" message={formError} /> : null}
        <SelectField
          label="Obowiązek"
          value={selectedChore?.name ?? null}
          placeholder="Wybierz obowiązek"
          onPress={() => setChoreSheetOpen(true)}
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
        <View style={styles.row}>
          <View style={styles.half}>
            <DateTimeField
              label="Początek"
              mode="time"
              value={values.startTime}
              onChange={(time) => update('startTime', time, ['date', 'time'])}
            />
          </View>
          <View style={styles.half}>
            <DateTimeField
              label="Koniec"
              mode="time"
              value={values.endTime}
              onChange={(time) => update('endTime', time, ['date', 'time'])}
            />
          </View>
        </View>
        {errors.time ? <Notice tone="error" message={errors.time} /> : null}
        <TextField
          label="Uwagi (opcjonalnie)"
          placeholder="np. zabrakło worków"
          value={values.notes}
          onChangeText={(notes) => update('notes', notes, ['notes'])}
          error={errors.notes}
          multiline
          textAlignVertical="top"
        />
      </ScrollView>
      <OptionSheet
        visible={choreSheetOpen}
        title="Obowiązek"
        options={choreOptions}
        selected={values.choreId}
        onSelect={(choreId) => update('choreId', choreId, ['choreId', 'date', 'time'])}
        onClose={() => setChoreSheetOpen(false)}
      />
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
  row: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  half: {
    flex: 1,
  },
});
