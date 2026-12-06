import React, { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../components/AppButton';
import { AppInput } from '../../components/AppInput';
import { Card } from '../../components/Card';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { StatusBanner } from '../../components/StatusBanner';
import { APP_INFO, DEFAULT_PRICE_PER_POUND } from '../../constants/farm';
import { COLORS, RADII, SPACING } from '../../constants/theme';
import { useAuth } from '../../hooks/useAuth';
import { updateOwnerPassword } from '../../services/auth.service';
import { formatCurrency } from '../../utils/format';
import {
  parsePositiveDecimal,
  translateAppError,
  validateStrongPassword,
} from '../../utils/validation';

export function SettingsScreen() {
  const { user, profile, pricePerPound, updatePriceConfig, logout } = useAuth();

  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Configuración de precio por libra
  const [pendingOverride, setPendingOverride] = useState<boolean | null>(null);
  const [editedPriceInput, setEditedPriceInput] = useState<string | null>(null);
  const [savingPrice, setSavingPrice] = useState(false);

  const allowOverride = pendingOverride ?? profile?.allow_price_override ?? false;
  const priceInput =
    editedPriceInput ?? String(profile?.price_per_pound ?? DEFAULT_PRICE_PER_POUND);

  // Cambio de contraseña
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [confirmPwdError, setConfirmPwdError] = useState<string | null>(null);
  const [savingPassword, setSavingPassword] = useState(false);

  // Cerrar sesión
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const handleToggleOverride = async (nextValue: boolean) => {
    setBanner(null);
    setPendingOverride(nextValue);
    try {
      const updates: { allow_price_override: boolean; price_per_pound?: number } = {
        allow_price_override: nextValue,
      };
      if (!nextValue) {
        // Al desactivar la autorización, restablecer al precio fijo oficial L. 3.00
        updates.price_per_pound = DEFAULT_PRICE_PER_POUND;
        setEditedPriceInput(null);
      }
      await updatePriceConfig(updates);
      setPendingOverride(null);
      setBanner({
        type: 'success',
        text: nextValue
          ? 'Autorización habilitada para modificar el precio por libra.'
          : `Precio restablecido al valor oficial fijo (${formatCurrency(
              DEFAULT_PRICE_PER_POUND
            )}).`,
      });
    } catch (err) {
      setPendingOverride(null);
      setBanner({
        type: 'error',
        text: translateAppError(err, 'No se pudo actualizar la autorización de precio.'),
      });
    }
  };

  const handleSavePrice = async () => {
    if (!allowOverride) return;
    setBanner(null);

    const parsed = parsePositiveDecimal(priceInput);
    if (parsed === null) {
      setBanner({
        type: 'error',
        text: 'Ingresa un precio por libra válido mayor a cero.',
      });
      return;
    }

    try {
      setSavingPrice(true);
      await updatePriceConfig({
        allow_price_override: true,
        price_per_pound: parsed,
      });
      setEditedPriceInput(null);
      setBanner({
        type: 'success',
        text: `Precio por libra actualizado a ${formatCurrency(parsed)}.`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: translateAppError(err, 'No se pudo guardar el precio por libra.'),
      });
    } finally {
      setSavingPrice(false);
    }
  };

  const handleChangePassword = async () => {
    setBanner(null);
    setPwdError(null);
    setConfirmPwdError(null);

    const check = validateStrongPassword(newPassword);
    if (!check.valid) {
      setPwdError(check.message);
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setConfirmPwdError('Las contraseñas no coinciden.');
      return;
    }

    try {
      setSavingPassword(true);
      await updateOwnerPassword(newPassword);
      setNewPassword('');
      setConfirmNewPassword('');
      setBanner({
        type: 'success',
        text: 'Contraseña actualizada correctamente mediante Supabase Auth.',
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: translateAppError(err, 'No se pudo actualizar la contraseña.'),
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      await logout();
      setLogoutModalOpen(false);
      router.replace('/(auth)/welcome');
    } catch (err) {
      setLogoutModalOpen(false);
      setBanner({
        type: 'error',
        text: translateAppError(err, 'No se pudo cerrar la sesión.'),
      });
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Text style={styles.headerEyebrow}>CUENTA Y PARÁMETROS</Text>
            <Text style={styles.headerTitle}>CONFIGURACIÓN</Text>
          </View>

          {banner ? (
            <StatusBanner
              type={banner.type}
              message={banner.text}
              onDismiss={() => setBanner(null)}
            />
          ) : null}

          {/* Cuenta del propietario */}
          <Card style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="person-circle-outline" size={24} color={COLORS.darkGreen} />
              <Text style={styles.sectionTitle}>Propietario de la finca</Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Finca</Text>
              <Text style={styles.infoValue}>
                {profile?.farm_name ?? 'Finca Alcántara'}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Text style={styles.infoLabel}>Correo registrado</Text>
              <Text style={styles.infoValue}>
                {user?.email ?? profile?.email ?? '-'}
              </Text>
            </View>
          </Card>

          {/* Precio por libra */}
          <Card style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="pricetag-outline" size={22} color={COLORS.coffee} />
              <Text style={styles.sectionTitle}>Precio por libra de café</Text>
            </View>

            <View style={styles.priceDisplayBox}>
              <Text style={styles.priceDisplayLabel}>Tarifa vigente:</Text>
              <Text style={styles.priceDisplayValue}>
                {formatCurrency(pricePerPound)} / libra
              </Text>
            </View>

            <View style={styles.switchRow}>
              <View style={styles.switchTextBox}>
                <Text style={styles.switchTitle}>
                  Autorizar cambio de precio por libra
                </Text>
                <Text style={styles.switchSub}>
                  El precio inicial oficial es L. 3.00. Activa esta opción solo si autorizas modificar la tarifa.
                </Text>
              </View>
              <Switch
                value={allowOverride}
                onValueChange={handleToggleOverride}
                trackColor={{ false: COLORS.border, true: COLORS.primaryGreen }}
                thumbColor={COLORS.white}
              />
            </View>

            {allowOverride ? (
              <View style={styles.overrideBox}>
                <AppInput
                  label="Nuevo precio por libra (L.)"
                  placeholder="3.00"
                  value={priceInput}
                  onChangeText={(t) => setEditedPriceInput(t.replace(/[^0-9.,]/g, ''))}
                  keyboardType="decimal-pad"
                  leftIcon="cash-outline"
                />
                <AppButton
                  title="Guardar precio autorizado"
                  icon="save-outline"
                  variant="coffee"
                  onPress={handleSavePrice}
                  loading={savingPrice}
                  compact
                />
              </View>
            ) : null}
          </Card>

          {/* Cambio seguro de contraseña */}
          <Card style={styles.sectionCard}>
            <View style={styles.sectionHeaderRow}>
              <Ionicons name="lock-closed-outline" size={22} color={COLORS.darkGreen} />
              <Text style={styles.sectionTitle}>Seguridad y contraseña</Text>
            </View>

            <AppInput
              label="Nueva contraseña"
              placeholder="Mínimo 8 caracteres, mayúscula, minúscula y número"
              value={newPassword}
              onChangeText={(t) => {
                setNewPassword(t);
                if (pwdError) setPwdError(null);
              }}
              isPassword
              leftIcon="key-outline"
              error={pwdError}
            />

            <AppInput
              label="Confirmar nueva contraseña"
              placeholder="Repite la nueva contraseña"
              value={confirmNewPassword}
              onChangeText={(t) => {
                setConfirmNewPassword(t);
                if (confirmPwdError) setConfirmPwdError(null);
              }}
              isPassword
              leftIcon="shield-checkmark-outline"
              error={confirmPwdError}
            />

            <AppButton
              title="Actualizar contraseña"
              icon="shield-outline"
              variant="outline"
              onPress={handleChangePassword}
              loading={savingPassword}
            />
          </Card>

          {/* Información de la aplicación */}
          <Card style={styles.sectionCard}>
            <View style={styles.appInfoHeader}>
              <Image
                source={require('../../assets/logo.jpg')}
                style={styles.appLogo}
              />
              <View style={styles.appInfoMeta}>
                <Text style={styles.appName}>{APP_INFO.name}</Text>
                <Text style={styles.appVersion}>Versión {APP_INFO.version}</Text>
              </View>
            </View>
            <Text style={styles.appDesc}>{APP_INFO.description}</Text>
          </Card>

          <AppButton
            title="Cerrar sesión"
            icon="log-out-outline"
            variant="danger"
            onPress={() => setLogoutModalOpen(true)}
            style={styles.logoutBtn}
          />
        </ScrollView>
      </KeyboardAvoidingView>

      <ConfirmDialog
        visible={logoutModalOpen}
        title="¿Cerrar sesión?"
        message="Tendrás que iniciar sesión nuevamente con tu correo y contraseña para acceder a los datos de tu finca."
        confirmLabel="Cerrar sesión"
        cancelLabel="Cancelar"
        destructive
        loading={loggingOut}
        onConfirm={handleLogout}
        onCancel={() => setLogoutModalOpen(false)}
      />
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
  header: {
    marginBottom: SPACING.md,
  },
  headerEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
    color: COLORS.primaryGreen,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.darkGreen,
  },
  sectionCard: {
    marginBottom: SPACING.lg,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.darkGreen,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceAlt,
    gap: 10,
  },
  infoLabel: {
    fontSize: 13.5,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  infoValue: {
    fontSize: 14,
    color: COLORS.textPrimary,
    fontWeight: '700',
    flexShrink: 1,
    textAlign: 'right',
  },
  priceDisplayBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.lightGreen,
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  priceDisplayLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.darkGreen,
  },
  priceDisplayValue: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.darkGreen,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  switchTextBox: {
    flex: 1,
  },
  switchTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  switchSub: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
    lineHeight: 17,
  },
  overrideBox: {
    marginTop: SPACING.md,
    paddingTop: SPACING.md,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceAlt,
  },
  appInfoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: SPACING.sm,
  },
  appLogo: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  appInfoMeta: {
    flex: 1,
  },
  appName: {
    fontSize: 15.5,
    fontWeight: '800',
    color: COLORS.darkGreen,
  },
  appVersion: {
    fontSize: 12.5,
    color: COLORS.textMuted,
  },
  appDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    lineHeight: 19,
  },
  logoutBtn: {
    marginTop: SPACING.xs,
  },
});
