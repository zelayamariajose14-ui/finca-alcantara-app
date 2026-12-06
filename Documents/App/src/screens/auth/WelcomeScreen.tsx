import React from 'react';
import { Image, ImageBackground, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../components/AppButton';
import { StatusBanner } from '../../components/StatusBanner';
import { COLORS, RADII, SHADOWS, SPACING } from '../../constants/theme';
import { isSupabaseConfigured } from '../../services/supabase';

export function WelcomeScreen() {
  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <ImageBackground
          source={require('../../assets/hero-plantation.jpg')}
          style={styles.heroCard}
          imageStyle={styles.heroImage}
        >
          <View style={styles.heroOverlay}>
            <View style={styles.logoContainer}>
              <Image
                source={require('../../assets/logo.jpg')}
                style={styles.logo}
                resizeMode="cover"
              />
            </View>
            <Text style={styles.badgeText}>GESTIÓN DE CAFÉ</Text>
            <Text style={styles.title}>Finca Alcántara</Text>
            <Text style={styles.subtitle}>
              Control profesional de trabajadores, asistencia de lunes a sábado,
              libras recolectadas y reportes semanales.
            </Text>
          </View>
        </ImageBackground>

        {!isSupabaseConfigured ? (
          <StatusBanner
            type="warning"
            message="Configuración pendiente: agrega EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY en el archivo .env y ejecuta supabase/schema.sql en tu proyecto Supabase."
          />
        ) : null}

        <View style={styles.featuresCard}>
          <FeatureItem
            icon="people-outline"
            title="Control de Trabajadores"
            desc="Gestiona tu equipo, días programados y estado activo."
          />
          <FeatureItem
            icon="calendar-outline"
            title="Asistencia Lunes a Sábado"
            desc="Registro diario único sin duplicados y con historial."
          />
          <FeatureItem
            icon="cash-outline"
            title="Pagos y Exportación Excel"
            desc="Cálculo automático por libra (L. 3.00) y exportación .xlsx y PDF."
            isLast
          />
        </View>

        <View style={styles.actions}>
          <AppButton
            title="Iniciar sesión"
            icon="log-in-outline"
            variant="dark"
            onPress={() => router.push('/(auth)/login')}
          />
          <AppButton
            title="Registrarse como propietario"
            icon="person-add-outline"
            variant="outline"
            onPress={() => router.push('/(auth)/register')}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function FeatureItem({
  icon,
  title,
  desc,
  isLast = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  desc: string;
  isLast?: boolean;
}) {
  return (
    <View style={[styles.featureRow, !isLast ? styles.featureBorder : null]}>
      <View style={styles.featureIconBox}>
        <Ionicons name={icon} size={22} color={COLORS.darkGreen} />
      </View>
      <View style={styles.featureText}>
        <Text style={styles.featureTitle}>{title}</Text>
        <Text style={styles.featureDesc}>{desc}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.cream,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxl,
    flexGrow: 1,
    justifyContent: 'space-between',
    gap: SPACING.lg,
  },
  heroCard: {
    borderRadius: RADII.xl,
    overflow: 'hidden',
    minHeight: 280,
    ...SHADOWS.card,
  },
  heroImage: {
    borderRadius: RADII.xl,
  },
  heroOverlay: {
    flex: 1,
    backgroundColor: 'rgba(23, 77, 50, 0.72)',
    padding: SPACING.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoContainer: {
    width: 94,
    height: 94,
    borderRadius: 47,
    backgroundColor: COLORS.cream,
    padding: 4,
    marginBottom: SPACING.md,
    ...SHADOWS.card,
  },
  logo: {
    width: '100%',
    height: '100%',
    borderRadius: 44,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.8,
    color: COLORS.lightGreen,
    marginBottom: 4,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: COLORS.white,
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.cream,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 320,
  },
  featuresCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.subtle,
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  featureBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceAlt,
  },
  featureIconBox: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: COLORS.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  featureDesc: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  actions: {
    gap: SPACING.md,
  },
});
