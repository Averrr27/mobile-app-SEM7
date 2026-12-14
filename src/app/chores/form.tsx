import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from 'react-native';

import { HeaderTextButton } from '../../components/HeaderIconButton';
import { LoadingView, Notice, StateMessage } from '../../components/StateMessage';
import { Stepper } from '../../components/Stepper';
import { TextField } from '../../components/TextField';
import { colors, spacing } from '../../components/theme';
import { saveChore } from '../../features/chores/saveChore';
import { useChore } from '../../features/chores/useChores';
import type { ChoreErrors, ChoreInput } from '../../features/chores/validation';
import { setFlash } from '../../lib/useFocusQuery';

const DEFAULT_INTERVAL = '7';

export default function ChoreFormScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id?: string }>();

  return (
    <>
      <Stack.Screen
        options={{
          title: id ? 'Edycja obowiązku' : 'Nowy obowiązek',
          headerLeft: () => <HeaderTextButton label="Anuluj" onPress={() => router.back()} />,
        }}
      />
      {id ? (
        <EditChore id={id} />
      ) : (
        <ChoreForm
          id={null}
          initialValues={{ name: '', intervalDays: DEFAULT_INTERVAL }}
          onSaved={(name) => {
            setFlash(`Dodano obowiązek „${name}”.`);
            router.back();
          }}
        />
      )}
    </>
  );
}

function EditChore({ id }: { id: string }) {
  const router = useRouter();
  const { state, retry } = useChore(id);

  if (state.status === 'loading') {
    return <LoadingView />;
  }
  if (state.status === 'error') {
    return (
      <StateMessage
        tone="error"
        message="Nie udało się wczytać obowiązku."
        actionLabel="Spróbuj ponownie"
        onAction={retry}
      />
    );
  }
  if (state.data === null) {
    return (
      <StateMessage
        message="Nie znaleziono obowiązku."
        actionLabel="Wróć do listy"
        onAction={() => router.dismissTo('/')}
      />
    );
  }
  return (
    <ChoreForm
      id={id}
      initialValues={{ name: state.data.name, intervalDays: String(state.data.intervalDays) }}
      onSaved={() => {
        setFlash('Zapisano zmiany.');
        router.back();
      }}
    />
  );
}

type FormProps = {
  id: string | null;
  initialValues: ChoreInput;
  onSaved: (name: string) => void;
};

function ChoreForm({ id, initialValues, onSaved }: FormProps) {
  const db = useSQLiteContext();
  const [name, setName] = useState(initialValues.name);
  const [intervalDays, setIntervalDays] = useState(initialValues.intervalDays);
  const [errors, setErrors] = useState<ChoreErrors>({});
  const [formError, setFormError] = useState<string>();
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    setFormError(undefined);
    const result = await saveChore(db, { name, intervalDays }, id);
    if (result.ok) {
      onSaved(result.chore.name);
      return;
    }
    setErrors(result.errors);
    setFormError(result.formError);
    setSaving(false);
  };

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
        <TextField
          label="Nazwa"
          placeholder="np. Odkurzanie"
          value={name}
          onChangeText={(text) => {
            setName(text);
            setErrors((prev) => ({ ...prev, name: undefined }));
          }}
          error={errors.name}
          autoFocus={id === null}
          returnKeyType="done"
        />
        <Stepper
          label="Powtarzaj co"
          suffix="dni"
          value={intervalDays}
          onChange={(value) => {
            setIntervalDays(value);
            setErrors((prev) => ({ ...prev, intervalDays: undefined }));
          }}
          error={errors.intervalDays}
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
    gap: spacing.lg,
  },
});
