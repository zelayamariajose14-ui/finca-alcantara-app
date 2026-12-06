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
import { signInOwner } from '../../services/auth.service';
import { isSupabaseConfigured } from '../../services/supabase';
import { isValidEmail, translateAppError } from '../../utils/validation';

export function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setFormError(null);
    setEmailError(null);
    setPasswordError(null);

    let hasError = false;
    if (!email.trim()) {
      setEmailError('Ingresa tu correo electrónico.');
      hasError = true;
    } else if (!isValidEmail(email)) {
      setEmailError('Ingresa un correo electrónico válido.');
      hasError = true;
    }

    if (!password) {
      setPasswordError('Ingresa tu contraseña.');
      hasError = true;
    }

    if (hasError) return;

    try {
      setLoading(true);
      await signInOwner(email, password);
      router.replace('/(tabs)');
    } catch (err) {
      setFormError(translateAppError(err, 'No se pudo iniciar sesión.'));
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
            <Text style={styles.title}>Iniciar sesión</Text>
            <Text style={styles.subtitle}>
              Accede a tu cuenta de Finca Alcántara para administrar tu finca.
            </Text>
          </View>

          {!isSupabaseConfigured ? (
            <StatusBanner
              type="warning"
              message="Configura EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY en .env para conectar con Supabase."
            />
          ) : null}

          {formError ? (
            <StatusBanner
              type="error"
              message={formError}
              onDismiss={() => setFormError(null)}
            />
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
              placeholder="Tu contraseña"
              value={password}
              onChangeText={(t) => {
                setPassword(t);
                if (passwordError) setPasswordError(null);
              }}
              isPassword
              leftIcon="lock-closed-outline"
              error={passwordError}
            />

            <Pressable
              onPress={() => router.push('/(auth)/forgot-password')}
              style={styles.forgotLink}
            >
              <Text style={styles.forgotText}>¿Olvidaste tu contraseña?</Text>
            </Pressable>

            <AppButton
              title="Iniciar sesión"
              icon="log-in-outline"
              onPress={handleLogin}
              loading={loading}
              variant="dark"
            />
          </Card>

          <View style={styles.footer}>
            <Text style={styles.footerText}>¿Aún no tienes cuenta?</Text>
            <Pressable onPress={() => router.replace('/(auth)/register')}>
              <Text style={styles.footerLink}>Registrarse aquí</Text>
            </Pressable>
          </View>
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
    marginBottom: SPACING.xl,
  },
  logo: {
    width: 76,
    height: 76,
    borderRadius: 38,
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
  forgotLink: {
    alignSelf: 'flex-end',
    marginBottom: SPACING.lg,
    marginTop: -4,
  },
  forgotText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: COLORS.primaryGreen,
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
