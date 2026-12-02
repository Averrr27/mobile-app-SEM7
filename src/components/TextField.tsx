import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';

import { formatDate, formatTime } from '../features/dates';
import { colors, fontSize, spacing } from './theme';

// Pola formularzy: tekst, data/godzina i wybór jednej opcji. Każde ma etykietę i miejsce na błąd.

function FieldError({ error }: { error?: string }) {
  return error ? (
    <Text style={styles.error} accessibilityLiveRegion="polite">
      {error}
    </Text>
  ) : null;
}

type TextFieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  error?: string;
};

export function TextField({ label, error, ...inputProps }: TextFieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        style={[styles.input, error ? styles.inputError : null]}
        {...inputProps}
      />
      <FieldError error={error} />
    </View>
  );
}

type DateTimeFieldProps = {
  label: string;
  mode: 'date' | 'time';
  value: Date;
  onChange: (value: Date) => void;
  maximumDate?: Date;
  error?: string;
};

/** iOS: wbudowany kompaktowy picker. Android: przycisk z wartością, który otwiera okno systemowe. */
export function DateTimeField({ label, mode, value, onChange, maximumDate, error }: DateTimeFieldProps) {
  const text = mode === 'date' ? formatDate(value) : formatTime(value);

  const openAndroidPicker = () => {
    DateTimePickerAndroid.open({
      value,
      mode,
      is24Hour: true,
      maximumDate,
      onValueChange: (_event, date) => onChange(date),
    });
  };

  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {Platform.OS === 'ios' ? (
        <View style={styles.iosPicker}>
          <DateTimePicker
            value={value}
            mode={mode}
            display="compact"
            locale="pl-PL"
            maximumDate={maximumDate}
            accessibilityLabel={label}
            onValueChange={(_event, date) => onChange(date)}
          />
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label}: ${text}`}
          accessibilityHint="Otwiera okno wyboru"
          onPress={openAndroidPicker}
          style={({ pressed }) => [
            styles.input,
            styles.pressableInput,
            error ? styles.inputError : null,
            pressed && styles.pressed,
          ]}
        >
          <Text style={styles.value}>{text}</Text>
        </Pressable>
      )}
      <FieldError error={error} />
    </View>
  );
}

type ChipGroupProps<T extends string> = {
  label: string;
  options: { value: T; label: string }[];
  selected: T | null;
  onChange: (value: T) => void;
  error?: string;
};

/** Wybór jednej wartości z kilku: filtr, sortowanie, obowiązek w formularzu wykonania. */
export function ChipGroup<T extends string>({ label, options, selected, onChange, error }: ChipGroupProps<T>) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.chips} accessibilityRole="radiogroup" accessibilityLabel={label}>
        {options.map((option) => {
          const isSelected = option.value === selected;
          return (
            <Pressable
              key={option.value}
              accessibilityRole="radio"
              accessibilityState={{ checked: isSelected }}
              onPress={() => onChange(option.value)}
              style={({ pressed }) => [
                styles.chip,
                isSelected && styles.chipSelected,
                error ? styles.inputError : null,
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.value, isSelected && styles.chipTextSelected]}>{option.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <FieldError error={error} />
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
  input: {
    minHeight: 48,
    paddingHorizontal: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 8,
    fontSize: fontSize.body,
    color: colors.text,
    backgroundColor: colors.background,
  },
  pressableInput: {
    justifyContent: 'center',
  },
  inputError: {
    borderColor: colors.danger,
  },
  iosPicker: {
    alignSelf: 'flex-start',
  },
  pressed: {
    opacity: 0.7,
  },
  value: {
    fontSize: fontSize.body,
    color: colors.text,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    justifyContent: 'center',
  },
  chipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  chipTextSelected: {
    color: colors.onPrimary,
    fontWeight: '600',
  },
  error: {
    fontSize: fontSize.body,
    color: colors.danger,
  },
});
