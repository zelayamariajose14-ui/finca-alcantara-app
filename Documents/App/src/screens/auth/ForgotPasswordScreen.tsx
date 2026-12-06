import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../components/AppButton';
import { AppInput } from '../../components/AppInput';
import { Card } from '../../components/Card';
import { StatusBanner } from '../../components/StatusBanner';
import { COLORS, SPACING } from '../../constants/theme';
import { sendPasswordResetEmail } from '../../services/auth.service';
import { isValidEmail, translateAppError } from '../../utils/validation';

export function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleReset = async () => {
    setFormError(null);
    setSuccessMsg(null);
    setEmailError(null);

    if (!email.trim()) {
      setEmailError('Ingresa tu correo electrónico.');
      return;
    }
    if (!isValidEmail(email)) {
      setEmailError('Ingresa un correo electrónico válido.');
      return;
    }

    try {
      setLoading(true);
      await sendPasswordResetEmail(email);
      setSuccessMsg(
        'Hemos enviado un enlace de recuperación a tu correo electrónico. Revisa tu bandeja de entrada.'
      );
    } catch (err) {
      setFormError(translateAppError(err, 'No se pudo enviar el correo de recuperación.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <Pressable
            onPress={() => router.back()}
            style={styles.backBtn}
            hitSlop={10}
          >
            <Ionicons name="arrow-back" size={22} color={COLORS.darkGreen} />
            <Text style={styles.backText}>Volver</Text>
          </Pressable>

          <View style={styles.header}>
            <View style={styles.iconCircle}>
              <Ionicons name="key-outline" size={32} color={COLORS.darkGreen} />
            </View>
            <Text style={styles.title}>Recuperar contraseña</Text>
            <Text style={styles.subtitle}>
              Ingresa el correo registrado y te enviaremos instrucciones para restablecer tu contraseña.
            </Text>
          </View>

          {formError ? (
            <StatusBanner
              type="error"
              message={formError}
              onDismiss={() => setFormError(null)}
            />
          ) : null}

          {successMsg ? (
            <StatusBanner type="success" message={successMsg} />
          ) : null}

          <Card>
            <AppInput
              label="Correo electrónico"
              placeholder="propietario@finca.com"
              value={email}
              onChangeText={(t) => {
                setEmail(t);
                if (emailError) setEmailError(null);
              }}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              leftIcon="mail-outline"
              error={emailError}
            />

            <AppButton
              title="Enviar correo de recuperación"
              icon="send-outline"
              onPress={handleReset}
              loading={loading}
              variant="dark"
            />
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.cream,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.lg,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginBottom: SPACING.lg,
  },
  backText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.darkGreen,
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  iconCircle: {
    width: 68,
    height: 68,
    borderRadius: 34,
    backgroundColor: COLORS.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.md,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.darkGreen,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    maxWidth: 310,
    lineHeight: 20,
  },
});
