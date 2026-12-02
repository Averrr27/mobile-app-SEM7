import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from './PrimaryButton';
import { colors, fontSize, spacing } from './theme';

type Props = {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: 'neutral' | 'error';
};

/** Stan całego ekranu: pusta lista, brak wyników, błąd odczytu, brak rekordu. */
export function StateMessage({ message, actionLabel, onAction, tone = 'neutral' }: Props) {
  return (
    <View style={styles.container}>
      <Text
        accessibilityRole={tone === 'error' ? 'alert' : 'text'}
        style={[styles.message, tone === 'error' && styles.error]}
      >
        {message}
      </Text>
      {actionLabel && onAction ? <PrimaryButton label={actionLabel} onPress={onAction} /> : null}
    </View>
  );
}

export function LoadingView() {
  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.primary} accessibilityLabel="Wczytywanie" />
    </View>
  );
}

/** Komunikat po operacji: „Zapisano…”, „Usunięto…” albo błąd operacji. */
export function Notice({ message, tone = 'success' }: { message: string; tone?: 'success' | 'error' }) {
  return (
    <Text
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      style={[styles.notice, tone === 'error' ? styles.noticeError : styles.noticeSuccess]}
    >
      {message}
    </Text>
  );
}

/** Para etykieta–wartość na ekranach szczegółów. */
export function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row} accessible accessibilityLabel={`${label}: ${value}`}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text style={styles.rowValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  message: {
    fontSize: fontSize.title,
    color: colors.muted,
    textAlign: 'center',
  },
  error: {
    color: colors.danger,
  },
  notice: {
    padding: spacing.md,
    borderRadius: 8,
    fontSize: fontSize.body,
  },
  noticeSuccess: {
    backgroundColor: colors.successBackground,
    color: colors.successText,
  },
  noticeError: {
    backgroundColor: colors.surface,
    color: colors.danger,
  },
  row: {
    gap: spacing.xs,
  },
  rowLabel: {
    fontSize: fontSize.body,
    color: colors.muted,
  },
  rowValue: {
    fontSize: fontSize.heading,
    fontWeight: '600',
    color: colors.text,
  },
});
