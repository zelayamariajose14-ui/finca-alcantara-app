import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../components/AppButton';
import { Card } from '../../components/Card';
import { DatePickerModal } from '../../components/DatePickerModal';
import { EmptyState } from '../../components/EmptyState';
import { StatusBanner } from '../../components/StatusBanner';
import { WORK_DAYS } from '../../constants/farm';
import { COLORS, RADII, SHADOWS, SPACING } from '../../constants/theme';
import { useAuth } from '../../hooks/useAuth';
import {
  exportWeeklyReportToExcel,
  exportWeeklyReportToPdf,
} from '../../services/export.service';
import { getWeeklyReport } from '../../services/reports.service';
import { ReportDayState, WeeklyReportData } from '../../types/models';
import {
  addWeeksToMondayISO,
  formatNumericDate,
  formatShortDate,
  getMondayOfWeekISO,
  getSaturdayOfWeekISO,
  getTodayISO,
} from '../../utils/date';
import {
  formatCurrency,
  formatNumber2,
  formatPounds,
  getReportStateLabel,
  getReportStateShort,
} from '../../utils/format';
import { translateAppError } from '../../utils/validation';

export function ReportsScreen() {
  const { user, profile, pricePerPound } = useAuth();

  const currentWeekMonday = useMemo(() => getMondayOfWeekISO(getTodayISO()), []);
  const [selectedMondayISO, setSelectedMondayISO] = useState<string>(currentWeekMonday);
  const [report, setReport] = useState<WeeklyReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [exportingExcel, setExportingExcel] = useState(false);
  const [exportingPdf, setExportingPdf] = useState(false);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const selectedSaturdayISO = useMemo(
    () => getSaturdayOfWeekISO(selectedMondayISO),
    [selectedMondayISO]
  );

  const loadReport = useCallback(
    async (isRefresh = false) => {
      if (!user) return;
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        const data = await getWeeklyReport(user.id, selectedMondayISO, pricePerPound);
        setReport(data);
      } catch (err) {
        setBanner({
          type: 'error',
          text: translateAppError(err, 'No se pudo generar el reporte semanal.'),
        });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user, selectedMondayISO, pricePerPound]
  );

  useFocusEffect(
    useCallback(() => {
      loadReport(false);
    }, [loadReport])
  );

  const handleExportExcel = async () => {
    if (!report) return;
    try {
      setExportingExcel(true);
      setBanner(null);
      await exportWeeklyReportToExcel(report, profile?.farm_name);
      setBanner({
        type: 'success',
        text: 'Archivo Excel (.xlsx) generado con 3 hojas y listo para guardar o compartir.',
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: translateAppError(err, 'No se pudo exportar el reporte a Excel.'),
      });
    } finally {
      setExportingExcel(false);
    }
  };

  const handleExportPdf = async () => {
    if (!report) return;
    try {
      setExportingPdf(true);
      setBanner(null);
      await exportWeeklyReportToPdf(report, profile?.farm_name);
      setBanner({
        type: 'success',
        text: 'Archivo PDF generado y listo para guardar o compartir.',
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: translateAppError(err, 'No se pudo exportar el reporte a PDF.'),
      });
    } finally {
      setExportingPdf(false);
    }
  };

  const isCurrentWeek = selectedMondayISO === currentWeekMonday;

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadReport(true)}
            colors={[COLORS.primaryGreen]}
          />
        }
      >
        {/* Cabecera y selector de semana */}
        <View style={styles.headerCard}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.headerEyebrow}>RESUMEN LUNES A SÁBADO</Text>
              <Text style={styles.headerTitle}>REPORTES</Text>
            </View>
            <Pressable
              onPress={() => setDatePickerOpen(true)}
              style={styles.calendarBtn}
            >
              <Ionicons name="calendar-outline" size={18} color={COLORS.darkGreen} />
              <Text style={styles.calendarBtnText}>Otra semana</Text>
            </Pressable>
          </View>

          <View style={styles.weekNav}>
            <Pressable
              onPress={() =>
                setSelectedMondayISO((prev) => addWeeksToMondayISO(prev, -1))
              }
              style={styles.weekArrow}
            >
              <Ionicons name="chevron-back" size={22} color={COLORS.white} />
            </Pressable>

            <View style={styles.weekCenter}>
              <Text style={styles.weekLabel}>
                Inicio: {formatNumericDate(selectedMondayISO)}  •  Fin:{' '}
                {formatNumericDate(selectedSaturdayISO)}
              </Text>
              <Text style={styles.weekSub}>
                {formatShortDate(selectedMondayISO)} al {formatShortDate(selectedSaturdayISO)}
                {isCurrentWeek ? ' (Semana actual)' : ''}
              </Text>
            </View>

            <Pressable
              onPress={() =>
                setSelectedMondayISO((prev) => addWeeksToMondayISO(prev, 1))
              }
              style={styles.weekArrow}
            >
              <Ionicons name="chevron-forward" size={22} color={COLORS.white} />
            </Pressable>
          </View>

          {!isCurrentWeek ? (
            <Pressable
              onPress={() => setSelectedMondayISO(currentWeekMonday)}
              style={styles.currentWeekBtn}
            >
              <Text style={styles.currentWeekBtnText}>Volver a la semana actual</Text>
            </Pressable>
          ) : null}
        </View>

        {banner ? (
          <StatusBanner
            type={banner.type}
            message={banner.text}
            onDismiss={() => setBanner(null)}
          />
        ) : null}

        {/* Botones de Exportación */}
        <View style={styles.exportRow}>
          <AppButton
            title="EXPORTAR A EXCEL"
            icon="document-attach-outline"
            variant="primary"
            onPress={handleExportExcel}
            loading={exportingExcel}
            disabled={!report || loading}
            style={styles.exportExcelBtn}
          />
          <AppButton
            title="PDF"
            icon="print-outline"
            variant="outline"
            onPress={handleExportPdf}
            loading={exportingPdf}
            disabled={!report || loading}
            style={styles.exportPdfBtn}
          />
        </View>

        {/* Leyenda de estados */}
        <View style={styles.legendRow}>
          <LegendBadge state="presente" />
          <LegendBadge state="ausente" />
          <LegendBadge state="sin_registro" />
          <LegendBadge state="no_programado" />
        </View>

        {loading && !report ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={COLORS.primaryGreen} />
            <Text style={styles.loadingText}>Calculando reporte semanal...</Text>
          </View>
        ) : !report || report.rows.length === 0 ? (
          <EmptyState
            icon="bar-chart-outline"
            title="Sin datos en esta semana"
            subtitle="No hay trabajadores activos ni registros históricos de asistencia o producción en el rango seleccionado."
          />
        ) : (
          <>
            {/* Tarjetas por trabajador */}
            <Text style={styles.sectionTitle}>
              Detalle por trabajador ({report.rows.length})
            </Text>

            <View style={styles.workerList}>
              {report.rows.map((row) => (
                <Card key={row.workerId} style={styles.workerCard}>
                  <View style={styles.workerTop}>
                    <View style={styles.workerTitleWrap}>
                      <Text style={styles.workerName}>{row.workerName}</Text>
                      {!row.active ? (
                        <Text style={styles.inactiveTag}>Inactivo / Retirado</Text>
                      ) : null}
                    </View>
                    <View style={styles.workerPayPill}>
                      <Text style={styles.workerPayText}>
                        {formatCurrency(row.totalPayment)}
                      </Text>
                    </View>
                  </View>

                  {/* Grilla Lun - Sáb */}
                  <View style={styles.daysGrid}>
                    {WORK_DAYS.map((d) => {
                      const cell = row.days[d.key];
                      const styleCfg = getStateStyle(cell.state);
                      return (
                        <View
                          key={d.key}
                          style={[
                            styles.dayCell,
                            { backgroundColor: styleCfg.bg, borderColor: styleCfg.border },
                          ]}
                        >
                          <Text style={styles.dayCellHeader}>{d.shortLabel}</Text>
                          <Text style={[styles.dayCellState, { color: styleCfg.text }]}>
                            {getReportStateShort(cell.state)}
                          </Text>
                        </View>
                      );
                    })}
                  </View>

                  <View style={styles.workerStatsRow}>
                    <Text style={styles.workerStat}>
                      Presente: <Text style={styles.bold}>{row.presentCount}</Text>
                    </Text>
                    <Text style={styles.workerStat}>
                      Ausente: <Text style={styles.bold}>{row.absentCount}</Text>
                    </Text>
                    <Text style={styles.workerStat}>
                      Libras: <Text style={styles.bold}>{formatPounds(row.totalPounds)}</Text>
                    </Text>
                  </View>
                </Card>
              ))}
            </View>

            {/* Totales Generales */}
            <Text style={styles.sectionTitle}>Totales generales de la semana</Text>
            <Card style={styles.summaryCard}>
              <SummaryRow
                label="Inicio de semana"
                value={formatNumericDate(report.weekStartISO)}
              />
              <SummaryRow
                label="Finalización de semana"
                value={formatNumericDate(report.weekEndISO)}
              />
              <SummaryRow
                label="Total de trabajadores"
                value={String(report.summary.totalWorkers)}
              />
              <SummaryRow
                label="Total de asistencias"
                value={String(report.summary.totalPresent)}
                valueColor={COLORS.primaryGreen}
              />
              <SummaryRow
                label="Total de ausencias"
                value={String(report.summary.totalAbsent)}
                valueColor={COLORS.softRed}
              />
              <SummaryRow
                label="Total de libras recolectadas"
                value={`${formatNumber2(report.summary.totalPounds)} lb`}
                valueColor={COLORS.coffee}
              />
              <SummaryRow
                label="Precio por libra"
                value={formatCurrency(report.summary.pricePerPound)}
              />
              <View style={styles.grandTotalRow}>
                <Text style={styles.grandTotalLabel}>TOTAL GENERAL A PAGAR</Text>
                <Text style={styles.grandTotalValue}>
                  {formatCurrency(report.summary.totalPayment)}
                </Text>
              </View>
            </Card>
          </>
        )}
      </ScrollView>

      <DatePickerModal
        visible={datePickerOpen}
        value={selectedMondayISO}
        title="Elegir cualquier día de la semana"
        onSelect={(dateISO) => setSelectedMondayISO(getMondayOfWeekISO(dateISO))}
        onClose={() => setDatePickerOpen(false)}
      />
    </SafeAreaView>
  );
}

function getStateStyle(state: ReportDayState) {
  switch (state) {
    case 'presente':
      return { bg: COLORS.lightGreen, border: '#B4D8B6', text: COLORS.darkGreen };
    case 'ausente':
      return { bg: COLORS.softRedBg, border: COLORS.softRedBorder, text: COLORS.softRed };
    case 'sin_registro':
      return { bg: COLORS.warningBg, border: '#F0D098', text: COLORS.warning };
    case 'no_programado':
      return { bg: COLORS.surfaceAlt, border: COLORS.border, text: COLORS.textMuted };
  }
}

function LegendBadge({ state }: { state: ReportDayState }) {
  const cfg = getStateStyle(state);
  return (
    <View
      style={[
        styles.legendBadge,
        { backgroundColor: cfg.bg, borderColor: cfg.border },
      ]}
    >
      <Text style={[styles.legendShort, { color: cfg.text }]}>
        {getReportStateShort(state)}:
      </Text>
      <Text style={[styles.legendLabel, { color: cfg.text }]}>
        {getReportStateLabel(state)}
      </Text>
    </View>
  );
}

function SummaryRow({
  label,
  value,
  valueColor = COLORS.textPrimary,
}: {
  label: string;
  value: string;
  valueColor?: string;
}) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.summaryLabel}>{label}</Text>
      <Text style={[styles.summaryValue, { color: valueColor }]}>{value}</Text>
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
  },
  headerCard: {
    backgroundColor: COLORS.darkGreen,
    borderRadius: RADII.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    ...SHADOWS.card,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
    color: COLORS.lightGreen,
  },
  headerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.white,
  },
  calendarBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.cream,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.pill,
  },
  calendarBtnText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.darkGreen,
  },
  weekNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
    gap: 8,
  },
  weekArrow: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekCenter: {
    flex: 1,
    alignItems: 'center',
  },
  weekLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.white,
    textAlign: 'center',
  },
  weekSub: {
    fontSize: 12,
    color: COLORS.lightGreen,
    marginTop: 2,
  },
  currentWeekBtn: {
    alignSelf: 'center',
    marginTop: SPACING.sm,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: RADII.pill,
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  currentWeekBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.cream,
  },
  exportRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  exportExcelBtn: {
    flex: 2,
  },
  exportPdfBtn: {
    flex: 1,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: SPACING.lg,
  },
  legendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderWidth: 1,
    borderRadius: RADII.pill,
    paddingHorizontal: 9,
    paddingVertical: 4,
  },
  legendShort: {
    fontSize: 11,
    fontWeight: '800',
  },
  legendLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  loadingBox: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 10,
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
  workerList: {
    gap: SPACING.md,
    marginBottom: SPACING.xl,
  },
  workerCard: {
    padding: SPACING.md,
  },
  workerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: SPACING.sm,
  },
  workerTitleWrap: {
    flex: 1,
  },
  workerName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  inactiveTag: {
    fontSize: 11.5,
    color: COLORS.textMuted,
    marginTop: 1,
  },
  workerPayPill: {
    backgroundColor: COLORS.lightGreen,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  workerPayText: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.darkGreen,
  },
  daysGrid: {
    flexDirection: 'row',
    gap: 5,
    marginBottom: SPACING.sm,
  },
  dayCell: {
    flex: 1,
    borderWidth: 1,
    borderRadius: RADII.sm,
    paddingVertical: 6,
    alignItems: 'center',
  },
  dayCellHeader: {
    fontSize: 10.5,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  dayCellState: {
    fontSize: 12,
    fontWeight: '800',
    marginTop: 2,
  },
  workerStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceAlt,
    paddingTop: SPACING.sm,
  },
  workerStat: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  bold: {
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  summaryCard: {
    padding: SPACING.lg,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.surfaceAlt,
  },
  summaryLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  summaryValue: {
    fontSize: 15,
    fontWeight: '700',
  },
  grandTotalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.lightGreen,
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginTop: SPACING.md,
  },
  grandTotalLabel: {
    fontSize: 13.5,
    fontWeight: '800',
    color: COLORS.darkGreen,
  },
  grandTotalValue: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.darkGreen,
  },
});
