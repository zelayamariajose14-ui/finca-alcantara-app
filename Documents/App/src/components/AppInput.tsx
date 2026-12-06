import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADII, SPACING } from '../constants/theme';

interface AppInputProps extends TextInputProps {
  label: string;
  error?: string | null;
  helperText?: string;
  leftIcon?: keyof typeof Ionicons.glyphMap;
  isPassword?: boolean;
}

export function AppInput({
  label,
  error,
  helperText,
  leftIcon,
  isPassword = false,
  style,
  multiline,
  ...rest
}: AppInputProps) {
  const [hidden, setHidden] = useState(isPassword);
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>
      <View
        style={[
          styles.inputWrapper,
          multiline ? styles.multilineWrapper : null,
          focused ? styles.focused : null,
          error ? styles.errorBorder : null,
        ]}
      >
        {leftIcon ? (
          <Ionicons
            name={leftIcon}
            size={20}
            color={error ? COLORS.softRed : focused ? COLORS.primaryGreen : COLORS.textMuted}
            style={[styles.leftIcon, multiline ? styles.leftIconMultiline : null]}
          />
        ) : null}

        <TextInput
          placeholderTextColor={COLORS.textMuted}
          secureTextEntry={isPassword ? hidden : false}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          multiline={multiline}
          style={[
            styles.input,
            multiline ? styles.multilineInput : null,
            style,
          ]}
          {...rest}
        />

        {isPassword ? (
          <Pressable
            onPress={() => setHidden((prev) => !prev)}
            hitSlop={10}
            style={styles.eyeButton}
            accessibilityLabel={hidden ? 'Mostrar contraseña' : 'Ocultar contraseña'}
          >
            <Ionicons
              name={hidden ? 'eye-outline' : 'eye-off-outline'}
              size={20}
              color={COLORS.textSecondary}
            />
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <View style={styles.errorRow}>
          <Ionicons name="alert-circle" size={14} color={COLORS.softRed} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : helperText ? (
        <Text style={styles.helperText}>{helperText}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: SPACING.md,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: 14,
    minHeight: 50,
  },
  multilineWrapper: {
    alignItems: 'flex-start',
    paddingVertical: 10,
    minHeight: 88,
  },
  focused: {
    borderColor: COLORS.primaryGreen,
  },
  errorBorder: {
    borderColor: COLORS.softRed,
    backgroundColor: '#FFF9F9',
  },
  leftIcon: {
    marginRight: 10,
  },
  leftIconMultiline: {
    marginTop: 2,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textPrimary,
    paddingVertical: 10,
  },
  multilineInput: {
    textAlignVertical: 'top',
    minHeight: 68,
    paddingVertical: 0,
  },
  eyeButton: {
    paddingLeft: 10,
    paddingVertical: 6,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 5,
    gap: 5,
  },
  errorText: {
    fontSize: 13,
    color: COLORS.softRed,
    fontWeight: '500',
    flex: 1,
  },
  helperText: {
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: 5,
  },
});
