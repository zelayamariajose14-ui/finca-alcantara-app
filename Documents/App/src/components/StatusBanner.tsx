import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADII, SPACING } from '../constants/theme';

interface StatusBannerProps {
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  onDismiss?: () => void;
}

export function StatusBanner({ type, message, onDismiss }: StatusBannerProps) {
  const config = getConfig(type);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: config.bg,
          borderColor: config.border,
        },
      ]}
    >
      <Ionicons name={config.icon} size={20} color={config.color} style={styles.icon} />
      <Text style={[styles.text, { color: config.color }]}>{message}</Text>
      {onDismiss ? (
        <Pressable onPress={onDismiss} hitSlop={8}>
          <Ionicons name="close" size={18} color={config.color} />
        </Pressable>
      ) : null}
    </View>
  );
}

function getConfig(type: StatusBannerProps['type']) {
  switch (type) {
    case 'success':
      return {
        bg: COLORS.lightGreen,
        border: '#B8DAB9',
        color: COLORS.darkGreen,
        icon: 'checkmark-circle' as const,
      };
    case 'error':
      return {
        bg: COLORS.softRedBg,
        border: COLORS.softRedBorder,
        color: COLORS.softRed,
        icon: 'alert-circle' as const,
      };
    case 'warning':
      return {
        bg: COLORS.warningBg,
        border: '#F3D6A3',
        color: COLORS.warning,
        icon: 'warning' as const,
      };
    case 'info':
    default:
      return {
        bg: COLORS.coffeeLight,
        border: '#DFC9BA',
        color: COLORS.coffee,
        icon: 'information-circle' as const,
      };
  }
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 11,
    marginBottom: SPACING.md,
  },
  icon: {
    marginRight: 10,
  },
  text: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '600',
    lineHeight: 19,
  },
});
