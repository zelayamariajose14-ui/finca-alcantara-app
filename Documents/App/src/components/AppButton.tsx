import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADII, SHADOWS } from '../constants/theme';

export type ButtonVariant = 'primary' | 'dark' | 'coffee' | 'outline' | 'danger' | 'ghost';

interface AppButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: keyof typeof Ionicons.glyphMap;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  compact?: boolean;
}

export function AppButton({
  title,
  onPress,
  variant = 'primary',
  icon,
  loading = false,
  disabled = false,
  style,
  compact = false,
}: AppButtonProps) {
  const isDisabled = disabled || loading;

  const palette = getVariantStyles(variant);

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        styles.base,
        compact ? styles.compact : styles.regular,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
          borderWidth: palette.border ? 1.5 : 0,
        },
        variant !== 'ghost' && variant !== 'outline' ? SHADOWS.subtle : null,
        pressed && !isDisabled ? styles.pressed : null,
        isDisabled ? styles.disabled : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={palette.text} />
      ) : (
        <View style={styles.content}>
          {icon ? (
            <Ionicons
              name={icon}
              size={compact ? 18 : 20}
              color={palette.text}
              style={styles.icon}
            />
          ) : null}
          <Text
            style={[
              styles.label,
              compact ? styles.labelCompact : null,
              { color: palette.text },
            ]}
            numberOfLines={1}
          >
            {title}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

function getVariantStyles(variant: ButtonVariant): {
  bg: string;
  text: string;
  border?: string;
} {
  switch (variant) {
    case 'dark':
      return { bg: COLORS.darkGreen, text: COLORS.white };
    case 'coffee':
      return { bg: COLORS.coffee, text: COLORS.white };
    case 'danger':
      return { bg: COLORS.softRed, text: COLORS.white };
    case 'outline':
      return { bg: COLORS.white, text: COLORS.darkGreen, border: COLORS.primaryGreen };
    case 'ghost':
      return { bg: 'transparent', text: COLORS.darkGreen };
    case 'primary':
    default:
      return { bg: COLORS.primaryGreen, text: COLORS.white };
  }
}

const styles = StyleSheet.create({
  base: {
    borderRadius: RADII.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  regular: {
    minHeight: 52,
    paddingHorizontal: 18,
    paddingVertical: 12,
  },
  compact: {
    minHeight: 42,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    marginRight: 8,
  },
  label: {
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  labelCompact: {
    fontSize: 14,
  },
  pressed: {
    opacity: 0.86,
    transform: [{ scale: 0.99 }],
  },
  disabled: {
    opacity: 0.55,
  },
});
