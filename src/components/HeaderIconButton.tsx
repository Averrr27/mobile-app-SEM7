import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps, ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fontSize, spacing } from './theme';

type IconProps = {
  icon: ComponentProps<typeof Ionicons>['name'];
  accessibilityLabel: string;
  onPress: () => void;
  selected?: boolean;
};

export function HeaderIconButton({ icon, accessibilityLabel, onPress, selected }: IconProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={selected === undefined ? undefined : { expanded: selected }}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [styles.icon, pressed && styles.pressed]}
    >
      <Ionicons name={icon} size={26} color={colors.primary} />
    </Pressable>
  );
}

type TextProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  bold?: boolean;
};

export function HeaderTextButton({ label, onPress, disabled = false, bold = false }: TextProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [styles.text, (pressed || disabled) && styles.pressed]}
    >
      <Text style={[styles.label, bold && styles.bold]}>{label}</Text>
    </Pressable>
  );
}

export function HeaderButtons({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

const styles = StyleSheet.create({
  icon: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    minHeight: 36,
    paddingHorizontal: spacing.xs,
    justifyContent: 'center',
  },
  label: {
    fontSize: fontSize.body,
    color: colors.primary,
  },
  bold: {
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});
