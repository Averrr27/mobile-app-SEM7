import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { formatInterval } from '../features/chores/format';
import { describeDue } from '../features/chores/rules';
import type { ChoreSummary } from '../features/chores/types';
import type { CompletionWithChore } from '../features/completions/types';
import { formatDate, formatTimeRange } from '../features/dates';
import { StatusBadge } from './DueInfo';
import { colors, fontSize, spacing } from './theme';

type ChoreProps = {
  chore: ChoreSummary;
  today: Date;
  onPress: () => void;
};

export function ChoreListItem({ chore, today, onPress }: ChoreProps) {
  const interval = formatInterval(chore.intervalDays);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${chore.name}, ${interval}, termin: ${describeDue(chore.nextDueDate, today)}`}
      accessibilityHint="Otwiera szczegóły obowiązku"
      onPress={onPress}
      style={({ pressed }) => [styles.item, pressed && styles.pressed]}
    >
      <View style={styles.text}>
        <Text style={styles.title} numberOfLines={1}>
          {chore.name}
        </Text>
        <Text style={styles.meta}>{interval}</Text>
      </View>
      <StatusBadge nextDue={chore.nextDueDate} now={today} />
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );
}

type CompletionProps = {
  completion: CompletionWithChore;
  onPress: () => void;
  showChoreName?: boolean;
};

export function CompletionListItem({ completion, onPress, showChoreName = true }: CompletionProps) {
  const time = formatTimeRange(completion.startAt, completion.endAt);
  const title = showChoreName ? completion.choreName : formatDate(new Date(completion.startAt));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${time}`}
      accessibilityHint="Otwiera szczegóły wykonania"
      onPress={onPress}
      style={({ pressed }) => [styles.item, pressed && styles.pressed]}
    >
      <View style={styles.text}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {completion.notes ? (
          <Text style={styles.meta} numberOfLines={1}>
            {completion.notes}
          </Text>
        ) : null}
      </View>
      <Text style={styles.time}>{time}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.muted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 10,
    backgroundColor: colors.surface,
  },
  pressed: {
    opacity: 0.7,
  },
  text: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: fontSize.body + 1,
    fontWeight: '600',
    color: colors.text,
  },
  meta: {
    fontSize: 14,
    color: colors.muted,
  },
  time: {
    fontSize: fontSize.body,
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
});
