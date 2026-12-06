import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Card } from '../../components/Card';
import { StatusBanner } from '../../components/StatusBanner';
import { COLORS, RADII, SHADOWS, SPACING } from '../../constants/theme';
import { useAuth } from '../../hooks/useAuth';
import { getDashboardMetrics } from '../../services/reports.service';
import { DashboardMetrics } from '../../types/models';
import { formatDisplayDate, formatShortDate, getTodayISO } from '../../utils/date';
import { formatCurrency, formatPounds } from '../../utils/format';
import { translateAppError } from '../../utils/validation';

export function DashboardScreen() {
  const { user, profile, pricePerPound } = useAuth();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!user) return;
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        setError(null);
        const data = await getDashboardMetrics(user.id);
        setMetrics(data);
      } catch (err) {
        setError(translateAppError(err, 'No se pudo cargar el resumen de la finca.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user]
  );

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const todayISO = metrics?.todayISO ?? getTodayISO();

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadData(true)}
            colors={[COLORS.primaryGreen]}
            tintColor={COLORS.primaryGreen}
          />
        }
      >
        {/* Hero Header */}
        <ImageBackground
          source={require('../../assets/hero-plantation.jpg')}
          style={styles.hero}
          imageStyle={styles.heroImg}
        >
          <View style={styles.heroOverlay}>
            <View style={styles.heroTopRow}>
              <View>
                <Text style={styles.heroEyebrow}>PANEL PRINCIPAL</Text>
                <Text style={styles.heroTitle}>
                  {profile?.farm_name || 'Finca Alcántara'}
                </Text>
              </View>
              <View style={styles.priceBadge}>
                <Text style={styles.priceBadgeLabel}>Tarifa/lb</Text>
                <Text style={styles.priceBadgeValue}>{formatCurrency(pricePerPound)}</Text>
              </View>
            </View>

            <View style={styles.datePill}>
              <Ionicons name="calendar-outline" size={16} color={COLORS.darkGreen} />
              <Text style={styles.datePillText}>{formatDisplayDate(todayISO)}</Text>
            </View>
          </View>
        </ImageBackground>

        {error ? (
          <StatusBanner type="error" message={error} onDismiss={() => setError(null)} />
        ) : null}

        {loading && !metrics ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={COLORS.primaryGreen} />
            <Text style={styles.loadingText}>Cargando indicadores de la finca...</Text>
          </View>
        ) : (
          <>
            {/* KPI Grid */}
            <Text style={styles.sectionTitle}>Resumen de hoy y la semana</Text>

            <View style={styles.kpiGrid}>
              <MetricCard
                icon="people"
                label="Trabajadores activos"
                value={String(metrics?.activeWorkersCount ?? 0)}
                sub={`${metrics?.scheduledTodayCount ?? 0} programados hoy`}
                bg={COLORS.lightGreen}
                accent={COLORS.darkGreen}
              />
              <MetricCard
                icon="checkmark-circle"
                label="Presentes hoy"
                value={String(metrics?.presentTodayCount ?? 0)}
                sub="Asistencia registrada"
                bg="#E1F5EA"
                accent={COLORS.primaryGreen}
              />
              <MetricCard
                icon="close-circle"
                label="Ausentes hoy"
                value={String(metrics?.absentTodayCount ?? 0)}
                sub="Sin asistencia hoy"
                bg={COLORS.softRedBg}
                accent={COLORS.softRed}
              />
              <MetricCard
                icon="leaf"
                label="Libras de la semana"
                value={formatPounds(metrics?.weeklyPounds ?? 0)}
                sub={
                  metrics
                    ? `${formatShortDate(metrics.weekStartISO)} – ${formatShortDate(metrics.weekEndISO)}`
                    : 'Lun a Sáb'
                }
                bg={COLORS.coffeeLight}
                accent={COLORS.coffee}
              />
            </View>

            {/* Weekly Total Payments Highlight */}
            <Card style={styles.paymentCard}>
              <View style={styles.paymentRow}>
                <View style={styles.paymentIconBox}>
                  <Ionicons name="cash-outline" size={26} color={COLORS.white} />
                </View>
                <View style={styles.paymentInfo}>
                  <Text style={styles.paymentLabel}>Total de pagos de la semana</Text>
                  <Text style={styles.paymentValue}>
                    {formatCurrency(metrics?.weeklyPayments ?? 0)}
                  </Text>
                  <Text style={styles.paymentHint}>
                    Calculado sobre las libras recolectadas de lunes a sábado
                  </Text>
                </View>
              </View>
            </Card>

            {/* Quick Actions */}
            <Text style={styles.sectionTitle}>Accesos rápidos</Text>
            <View style={styles.actionsGrid}>
              <QuickActionButton
                icon="person-add"
                title="Agregar trabajador"
                subtitle="Registrar nuevo personal"
                color={COLORS.darkGreen}
                bg={COLORS.lightGreen}
                onPress={() =>
                  router.push({ pathname: '/(tabs)/workers', params: { openNew: '1' } })
                }
              />
              <QuickActionButton
                icon="checkbox"
                title="Registrar asistencia"
                subtitle="Control de lunes a sábado"
                color={COLORS.primaryGreen}
                bg="#E1F5EA"
                onPress={() => router.push('/(tabs)/attendance')}
              />
              <QuickActionButton
                icon="scale"
                title="Registrar libras"
                subtitle={`A ${formatCurrency(pricePerPound)} por libra`}
                color={COLORS.coffee}
                bg={COLORS.coffeeLight}
                onPress={() =>
                  router.push({ pathname: '/(tabs)/production', params: { openNew: '1' } })
                }
              />
              <QuickActionButton
                icon="document-text"
                title="Consultar reportes"
                subtitle="Resumen semanal y Excel"
                color={COLORS.darkGreen}
                bg={COLORS.surfaceAlt}
                onPress={() => router.push('/(tabs)/reports')}
              />
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function MetricCard({
  icon,
  label,
  value,
  sub,
  bg,
  accent,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  value: string;
  sub: string;
  bg: string;
  accent: string;
}) {
  return (
    <View style={styles.metricCard}>
      <View style={[styles.metricIcon, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={22} color={accent} />
      </View>
      <Text style={[styles.metricValue, { color: accent }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricSub}>{sub}</Text>
    </View>
  );
}

function QuickActionButton({
  icon,
  title,
  subtitle,
  color,
  bg,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle: string;
  color: string;
  bg: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.actionCard, pressed ? styles.actionPressed : null]}
    >
      <View style={[styles.actionIconBox, { backgroundColor: bg }]}>
        <Ionicons name={icon} size={24} color={color} />
      </View>
      <Text style={styles.actionTitle}>{title}</Text>
      <Text style={styles.actionSubtitle}>{subtitle}</Text>
    </Pressable>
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
  },
  hero: {
    borderRadius: RADII.xl,
    overflow: 'hidden',
    marginBottom: SPACING.lg,
    ...SHADOWS.card,
  },
  heroImg: {
    borderRadius: RADII.xl,
  },
  heroOverlay: {
    backgroundColor: 'rgba(23, 77, 50, 0.78)',
    padding: SPACING.lg,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: SPACING.md,
  },
  heroEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
    color: COLORS.lightGreen,
  },
  heroTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.white,
    marginTop: 2,
  },
  priceBadge: {
    backgroundColor: 'rgba(255,255,255,0.16)',
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: 'flex-end',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
  },
  priceBadgeLabel: {
    fontSize: 10,
    color: COLORS.lightGreen,
    fontWeight: '600',
  },
  priceBadgeValue: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.white,
  },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: COLORS.cream,
    borderRadius: RADII.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    gap: 6,
  },
  datePillText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.darkGreen,
  },
  loadingBox: {
    paddingVertical: 48,
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: COLORS.textSecondary,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.darkGreen,
    marginBottom: SPACING.md,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
    marginBottom: SPACING.md,
  },
  metricCard: {
    width: '47.5%',
    flexGrow: 1,
    backgroundColor: COLORS.white,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.subtle,
  },
  metricIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  metricValue: {
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 2,
  },
  metricLabel: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  metricSub: {
    fontSize: 11.5,
    color: COLORS.textMuted,
    marginTop: 2,
  },
  paymentCard: {
    backgroundColor: COLORS.darkGreen,
    borderColor: COLORS.darkGreen,
    marginBottom: SPACING.xl,
  },
  paymentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  paymentIconBox: {
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: COLORS.primaryGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  paymentInfo: {
    flex: 1,
  },
  paymentLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.lightGreen,
  },
  paymentValue: {
    fontSize: 26,
    fontWeight: '800',
    color: COLORS.white,
    marginTop: 2,
  },
  paymentHint: {
    fontSize: 11.5,
    color: '#CBE2D0',
    marginTop: 2,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  actionCard: {
    width: '47.5%',
    flexGrow: 1,
    backgroundColor: COLORS.white,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.subtle,
  },
  actionPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.99 }],
  },
  actionIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  actionTitle: {
    fontSize: 14.5,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  actionSubtitle: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 3,
  },
});
