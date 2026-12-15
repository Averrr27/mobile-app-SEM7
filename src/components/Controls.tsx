import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, fontSize, spacing } from './theme';

type SelectButtonProps = {
  label: string;
  value: string;
  active?: boolean;
  onPress: () => void;
};

export function SelectButton({ label, value, active = false, onPress }: SelectButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      accessibilityHint="Otwiera listę opcji"
      onPress={onPress}
      style={({ pressed }) => [styles.select, active && styles.selectActive, pressed && styles.pressed]}
    >
      <Text style={[styles.selectText, active && styles.selectTextActive]} numberOfLines={1}>
        <Text style={styles.selectLabel}>{label}: </Text>
        {value}
      </Text>
      <Ionicons name="chevron-down" size={16} color={active ? colors.primary : colors.muted} />
    </Pressable>
  );
}

type SelectFieldProps = {
  label: string;
  value: string | null;
  placeholder: string;
  onPress: () => void;
  error?: string;
};

export function SelectField({ label, value, placeholder, onPress, error }: SelectFieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value ?? placeholder}`}
        accessibilityHint="Otwiera listę opcji"
        onPress={onPress}
        style={({ pressed }) => [
          styles.fieldBox,
          error ? styles.fieldBoxError : null,
          pressed && styles.pressed,
        ]}
      >
        <Text style={[styles.fieldValue, value === null && styles.placeholder]} numberOfLines={1}>
          {value ?? placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={colors.muted} />
      </Pressable>
      {error ? (
        <Text style={styles.fieldError} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : null}
    </View>
  );
}

type SearchFieldProps = {
  value: string;
  placeholder: string;
  onChangeText: (text: string) => void;
  autoFocus?: boolean;
};

export function SearchField({ value, placeholder, onChangeText, autoFocus }: SearchFieldProps) {
  return (
    <View style={styles.search}>
      <Ionicons name="search" size={18} color={colors.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        accessibilityLabel={placeholder}
        autoCorrect={false}
        autoFocus={autoFocus}
        returnKeyType="search"
        style={styles.searchInput}
      />
      {value.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Wyczyść wyszukiwanie"
          hitSlop={13}
          onPress={() => onChangeText('')}
        >
          <Ionicons name="close-circle" size={18} color={colors.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}

type ActiveFiltersBarProps = {
  summary: string;
  onClear: () => void;
};

export function ActiveFiltersBar({ summary, onClear }: ActiveFiltersBarProps) {
  return (
    <View style={styles.activeBar}>
      <Ionicons name="funnel" size={14} color={colors.primary} />
      <Text style={styles.activeText} numberOfLines={1}>
        {summary}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Wyczyść filtry"
        onPress={onClear}
        style={styles.clearButton}
      >
        <Text style={styles.clear}>Wyczyść</Text>
      </Pressable>
    </View>
  );
}

export function SectionHeader({ title, count }: { title: string; count?: number }) {
  return (
    <Text style={styles.section} accessibilityRole="header">
      {title.toUpperCase()}
      {count !== undefined ? ` (${count})` : ''}
    </Text>
  );
}

const styles = StyleSheet.create({
  select: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    backgroundColor: colors.background,
  },
  selectActive: {
    borderColor: colors.primary,
    backgroundColor: colors.primaryBackground,
  },
  selectText: {
    flexShrink: 1,
    fontSize: fontSize.body,
    color: colors.text,
  },
  selectTextActive: {
    color: colors.primary,
    fontWeight: '600',
  },
  selectLabel: {
    color: colors.muted,
    fontWeight: '400',
  },
  pressed: {
    opacity: 0.6,
  },
  field: {
    gap: spacing.xs,
  },
  fieldLabel: {
    fontSize: fontSize.body,
    fontWeight: '600',
    color: colors.text,
  },
  fieldBox: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.inputBorder,
    borderRadius: 8,
  },
  fieldBoxError: {
    borderColor: colors.danger,
  },
  fieldValue: {
    flex: 1,
    fontSize: fontSize.body,
    color: colors.text,
  },
  placeholder: {
    color: colors.muted,
  },
  fieldError: {
    fontSize: fontSize.body,
    color: colors.danger,
  },
  search: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 10,
    backgroundColor: colors.surface,
  },
  searchInput: {
    flex: 1,
    minHeight: 44,
    fontSize: fontSize.body,
    color: colors.text,
  },
  activeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
    backgroundColor: colors.primaryBackground,
  },
  activeText: {
    flex: 1,
    fontSize: fontSize.body,
    color: colors.text,
  },
  clearButton: {
    minHeight: 44,
    paddingHorizontal: spacing.sm,
    justifyContent: 'center',
  },
  clear: {
    fontSize: fontSize.body,
    fontWeight: '600',
    color: colors.primary,
  },
  section: {
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
    fontSize: 13,
    fontWeight: '600',
    letterSpacing: 0.5,
    color: colors.muted,
  },
});
