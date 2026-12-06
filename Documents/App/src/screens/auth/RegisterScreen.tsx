import React, { useState } from 'react';
import {
  Image,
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
import { signUpOwner } from '../../services/auth.service';
import {
  isValidEmail,
  translateAppError,
  validateStrongPassword,
} from '../../utils/validation';

export function RegisterScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [confirmError, setConfirmError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const hasMinLen = password.length >= 8;
  const hasUpper = /[A-Z]/.test(password);
  const hasLower = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);

  const handleRegister = async () => {
    setFormError(null);
    setSuccessMsg(null);
    setEmailError(null);
    setPasswordError(null);
    setConfirmError(null);

    let hasError = false;
    if (!email.trim()) {
      setEmailError('Ingresa tu correo electrónico.');
      hasError = true;
    } else if (!isValidEmail(email)) {
      setEmailError('El formato del correo electrónico no es válido.');
      hasError = true;
    }

    const pwdCheck = validateStrongPassword(password);
    if (!pwdCheck.valid) {
      setPasswordError(pwdCheck.message);
      hasError = true;
    }

    if (!confirmPassword) {
      setConfirmError('Confirma tu contraseña.');
      hasError = true;
    } else if (password !== confirmPassword) {
      setConfirmError('Las contraseñas no coinciden.');
      hasError = true;
    }

    if (hasError) return;

    try {
      setLoading(true);
      // Solo enviamos email y password a Supabase Auth; nunca guardamos confirmPassword.
      const result = await signUpOwner(email, password);
      setConfirmPassword('');

      if (result.session) {
        router.replace('/(tabs)');
      } else {
        setSuccessMsg(
          'Cuenta creada correctamente. Revisa tu correo electrónico para confirmar tu cuenta y luego inicia sesión.'
        );
        setPassword('');
      }
    } catch (err) {
      setFormError(translateAppError(err, 'No se pudo completar el registro.'));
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
          showsVerticalScrollIndicator={false}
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
            <Image
              source={require('../../assets/logo.jpg')}
              style={styles.logo}
            />
            <Text style={styles.title}>Crear cuenta</Text>
            <Text style={styles.subtitle}>
              Registra tu finca para gestionar tus trabajadores y cosechas de café.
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

            <AppInput
              label="Contraseña"
              placeholder="Mínimo 8 caracteres"
              value={password}
              onChangeText={(t) => {
                setPassword(t);
                if (passwordError) setPasswordError(null);
              }}
              isPassword
              leftIcon="lock-closed-outline"
              error={passwordError}
            />

            <View style={styles.rulesBox}>
              <PasswordRule ok={hasMinLen} label="Mínimo 8 caracteres" />
              <PasswordRule ok={hasUpper} label="Al menos 1 letra mayúscula" />
              <PasswordRule ok={hasLower} label="Al menos 1 letra minúscula" />
              <PasswordRule ok={hasNumber} label="Al menos 1 número" />
            </View>

            <AppInput
              label="Confirmar contraseña"
              placeholder="Repite tu contraseña"
              value={confirmPassword}
              onChangeText={(t) => {
                setConfirmPassword(t);
                if (confirmError) setConfirmError(null);
              }}
              isPassword
              leftIcon="shield-checkmark-outline"
              error={confirmError}
            />

            <AppButton
              title="Registrarse"
              icon="person-add-outline"
              onPress={handleRegister}
              loading={loading}
              variant="primary"
            />
          </Card>

          <View style={styles.footer}>
            <Text style={styles.footerText}>¿Ya tienes una cuenta?</Text>
            <Pressable onPress={() => router.replace('/(auth)/login')}>
              <Text style={styles.footerLink}>Iniciar sesión</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function PasswordRule({ ok, label }: { ok: boolean; label: string }) {
  return (
    <View style={styles.ruleRow}>
      <Ionicons
        name={ok ? 'checkmark-circle' : 'ellipse-outline'}
        size={15}
        color={ok ? COLORS.primaryGreen : COLORS.textMuted}
      />
      <Text style={[styles.ruleText, ok ? styles.ruleOk : null]}>{label}</Text>
    </View>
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
    paddingBottom: SPACING.xxl,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    marginBottom: SPACING.md,
  },
  backText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.darkGreen,
  },
  header: {
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  logo: {
    width: 72,
    height: 72,
    borderRadius: 36,
    marginBottom: SPACING.md,
  },
  title: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.darkGreen,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 6,
    maxWidth: 300,
    lineHeight: 20,
  },
  rulesBox: {
    backgroundColor: COLORS.cream,
    borderRadius: 10,
    padding: 10,
    marginBottom: SPACING.md,
    gap: 4,
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  ruleText: {
    fontSize: 12.5,
    color: COLORS.textMuted,
  },
  ruleOk: {
    color: COLORS.darkGreen,
    fontWeight: '600',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: SPACING.xl,
    gap: 6,
  },
  footerText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  footerLink: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.darkGreen,
  },
});
