import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, fontSize, spacing } from './theme';

type Props = {
  label: string;
  value: string;
  onChange: (value: string) => void;
  min?: number;
  suffix?: string;
  error?: string;
};

export function Stepper({ label, value, onChange, min = 1, suffix, error }: Props) {
  const parsed = Number.parseInt(value, 10);
  const current = Number.isNaN(parsed) ? null : parsed;

  const step = (delta: number) => {
    const base = current ?? min;
    onChange(String(Math.max(min, base + delta)));
  };

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={[styles.row, error ? styles.rowError : null]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Zmniejsz: ${label}`}
          disabled={current !== null && current <= min}
          onPress={() => step(-1)}
          style={({ pressed }) => [
            styles.button,
            (pressed || (current !== null && current <= min)) && styles.dimmed,
          ]}
        >
          <Ionicons name="remove" size={24} color={colors.primary} />
        </Pressable>
        <View style={styles.center}>
          <TextInput
            value={value}
            onChangeText={(text) => onChange(text.replace(/[^0-9]/g, ''))}
            keyboardType="number-pad"
            accessibilityLabel={label}
            selectTextOnFocus
            maxLength={4}
            style={styles.input}
          />
          {suffix ? <Text style={styles.suffix}>{suffix}</Text> : null}
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Zwiększ: ${label}`}
          onPress={() => step(1)}
          style={({ pressed }) => [styles.button, pressed && styles.dimmed]}
        >
          <Ionicons name="add" size={24} color={colors.primary} />
        </Pressable>
      </View>
      {error ? (
        <Text style={styles.error} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    gap: spacing.xs,
  },
  label: {
    fontSize: fontSize.body,
    fontWeight: '600',
    color: colors.text,
  },
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 8,
  },
  rowError: {
    borderColor: colors.danger,
  },
  button: {
    width: 56,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dimmed: {
    opacity: 0.35,
  },
  center: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
  },
  input: {
    minWidth: 40,
    fontSize: fontSize.heading,
    fontWeight: '600',
    textAlign: 'center',
    color: colors.text,
  },
  suffix: {
    fontSize: fontSize.body,
    color: colors.muted,
  },
  error: {
    fontSize: fontSize.body,
    color: colors.danger,
  },
});
