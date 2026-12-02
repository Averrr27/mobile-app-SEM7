import { Pressable, StyleSheet, Text } from 'react-native';

import { formatInterval } from '../features/chores/format';
import { describeDue, isOverdue } from '../features/chores/rules';
import type { ChoreSummary } from '../features/chores/types';
import type { CompletionWithChore } from '../features/completions/types';
import { formatRange } from '../features/dates';
import { colors, fontSize, spacing } from './theme';

type ChoreProps = {
  chore: ChoreSummary;
  today: Date;
  onPress: () => void;
};

export function ChoreListItem({ chore, today, onPress }: ChoreProps) {
  const interval = formatInterval(chore.intervalDays);
  const due = describeDue(chore.nextDueDate, today);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${chore.name}, ${interval}, termin: ${due}`}
      accessibilityHint="Otwiera szczegóły obowiązku"
      onPress={onPress}
      style={({ pressed }) => [styles.item, pressed && styles.pressed]}
    >
      <Text style={styles.title} numberOfLines={2}>
        {chore.name}
      </Text>
      <Text style={styles.meta}>{interval}</Text>
      <Text style={[styles.meta, isOverdue(chore.nextDueDate, today) && styles.overdue]}>
        Termin: {due}
      </Text>
    </Pressable>
  );
}

type CompletionProps = {
  completion: CompletionWithChore;
  onPress: () => void;
  /** Na ekranie szczegółów obowiązku nazwa jest już widoczna, więc tytułem jest data. */
  showChoreName?: boolean;
};

export function CompletionListItem({ completion, onPress, showChoreName = true }: CompletionProps) {
  const range = formatRange(completion.startAt, completion.endAt);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={showChoreName ? `${completion.choreName}, ${range}` : range}
      accessibilityHint="Otwiera szczegóły wykonania"
      onPress={onPress}
      style={({ pressed }) => [styles.item, pressed && styles.pressed]}
    >
      <Text style={styles.title} numberOfLines={2}>
        {showChoreName ? completion.choreName : range}
      </Text>
      {showChoreName ? <Text style={styles.meta}>{range}</Text> : null}
      {completion.notes ? (
        <Text style={styles.meta} numberOfLines={1}>
          {completion.notes}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: {
    minHeight: 56,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
    backgroundColor: colors.surface,
    justifyContent: 'center',
    gap: spacing.xs,
  },
  pressed: {
    opacity: 0.7,
  },
  title: {
    fontSize: fontSize.title,
    fontWeight: '600',
    color: colors.text,
  },
  meta: {
    fontSize: fontSize.body,
    color: colors.muted,
  },
  overdue: {
    color: colors.danger,
    fontWeight: '600',
  },
});
