import { StyleSheet, Text, View } from 'react-native';

import { choreStatus, describeDue, shortDue, type ChoreStatus } from '../features/chores/rules';
import { colors, fontSize, spacing } from './theme';

const TONES: Record<ChoreStatus, { background: string; text: string }> = {
  overdue: { background: colors.dangerBackground, text: colors.danger },
  today: { background: colors.todayBackground, text: colors.todayText },
  upcoming: { background: colors.upcomingBackground, text: colors.upcomingText },
  new: { background: colors.newBackground, text: colors.newText },
};

export function StatusBadge({ nextDue, now }: { nextDue: Date | null; now: Date }) {
  const tone = TONES[choreStatus(nextDue, now)];
  return (
    <View style={[styles.badge, { backgroundColor: tone.background }]}>
      <Text style={[styles.badgeText, { color: tone.text }]} numberOfLines={1}>
        {shortDue(nextDue, now)}
      </Text>
    </View>
  );
}

export function DueCard({ nextDue, now }: { nextDue: Date | null; now: Date }) {
  const tone = TONES[choreStatus(nextDue, now)];
  return (
    <View
      style={[styles.card, { backgroundColor: tone.background }]}
      accessible
      accessibilityLabel={`Następny termin: ${describeDue(nextDue, now)}`}
    >
      <Text style={styles.cardLabel}>Następny termin</Text>
      <Text style={[styles.cardValue, { color: tone.text }]}>{describeDue(nextDue, now)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 14,
    fontWeight: '600',
  },
  card: {
    gap: spacing.xs,
    padding: spacing.md,
    borderRadius: 12,
  },
  cardLabel: {
    fontSize: fontSize.body,
    color: colors.muted,
  },
  cardValue: {
    fontSize: fontSize.title,
    fontWeight: '600',
  },
});
