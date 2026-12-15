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
    borderColor: colors.inputBorder,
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
  error: {
    fontSize: fontSize.body,
    color: colors.danger,
  },
});
