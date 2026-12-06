import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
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
import { AppInput } from '../../components/AppInput';
import { Card } from '../../components/Card';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DatePickerModal } from '../../components/DatePickerModal';
import { EmptyState } from '../../components/EmptyState';
import { StatusBanner } from '../../components/StatusBanner';
import { COLORS, RADII, SHADOWS, SPACING } from '../../constants/theme';
import { useAuth } from '../../hooks/useAuth';
import {
  deleteAttendance,
  getAttendanceByDate,
  saveAttendance,
} from '../../services/attendance.service';
import { listWorkers } from '../../services/workers.service';
import { AttendanceRecord, AttendanceStatus, Worker } from '../../types/models';
import {
  addDaysISO,
  addWeeksToMondayISO,
  formatDisplayDate,
  formatNumericDate,
  getMondayOfWeekISO,
  getTodayISO,
  getWeekDaysMondayToSaturday,
  getWorkDayKeyFromDateISO,
  isSundayISO,
} from '../../utils/date';
import { translateAppError } from '../../utils/validation';

function getInitialWorkDate(): string {
  const today = getTodayISO();
  if (isSundayISO(today)) {
    return addDaysISO(today, -1); // Sábado más reciente
  }
  return today;
}

export function AttendanceScreen() {
  const { user } = useAuth();

  const [selectedDate, setSelectedDate] = useState<string>(getInitialWorkDate);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [savingWorkerId, setSavingWorkerId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  // Modal de observaciones para editar nota de asistencia
  const [noteTarget, setNoteTarget] = useState<{
    worker: Worker;
    record: AttendanceRecord;
  } | null>(null);
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  // Confirmación para eliminar asistencia
  const [deleteTarget, setDeleteTarget] = useState<{
    workerName: string;
    record: AttendanceRecord;
  } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const mondayISO = useMemo(() => getMondayOfWeekISO(selectedDate), [selectedDate]);
  const weekDays = useMemo(() => getWeekDaysMondayToSaturday(mondayISO), [mondayISO]);
  const selectedDayKey = useMemo(() => getWorkDayKeyFromDateISO(selectedDate), [selectedDate]);

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!user) return;
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        const [workerList, attList] = await Promise.all([
          listWorkers(user.id, { includeDeleted: true }),
          getAttendanceByDate(user.id, selectedDate),
        ]);
        setWorkers(workerList);
        setRecords(attList);
      } catch (err) {
        setBanner({
          type: 'error',
          text: translateAppError(err, 'No se pudo cargar la asistencia de la fecha.'),
        });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user, selectedDate]
  );

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const recordByWorkerId = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    for (const r of records) {
      map.set(r.worker_id, r);
    }
    return map;
  }, [records]);

  // Trabajadores activos programados ese día + trabajadores que ya tengan registro guardado ese día
  const scheduledWorkers = useMemo(() => {
    if (!selectedDayKey) return [];
    return workers.filter((w) => {
      const hasRecord = recordByWorkerId.has(w.id);
      const isScheduledActive =
        w.deleted_at === null && w.active && w.work_days.includes(selectedDayKey);
      return isScheduledActive || hasRecord;
    });
  }, [workers, selectedDayKey, recordByWorkerId]);

  const handleMarkStatus = async (worker: Worker, nextStatus: AttendanceStatus) => {
    if (!user || !selectedDayKey) return;
    const existing = recordByWorkerId.get(worker.id);
    if (existing && existing.status === nextStatus) {
      return; // Ya tiene ese mismo estado seleccionado
    }

    try {
      setSavingWorkerId(worker.id);
      setBanner(null);
      const saved = await saveAttendance({
        ownerId: user.id,
        workerId: worker.id,
        workDate: selectedDate,
        status: nextStatus,
        observations: existing?.observations ?? null,
      });

      setRecords((prev) => {
        const exists = prev.some((r) => r.worker_id === worker.id);
        if (exists) {
          return prev.map((r) => (r.worker_id === worker.id ? saved : r));
        }
        return [...prev, saved];
      });

      setBanner({
        type: 'success',
        text: `${worker.full_name}: marcado como ${
          nextStatus === 'presente' ? 'Presente' : 'Ausente'
        }.`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: translateAppError(err, 'No se pudo guardar la asistencia.'),
      });
    } finally {
      setSavingWorkerId(null);
    }
  };

  const handleSaveObservation = async () => {
    if (!user || !noteTarget) return;
    try {
      setSavingNote(true);
      const saved = await saveAttendance({
        ownerId: user.id,
        workerId: noteTarget.worker.id,
        workDate: selectedDate,
        status: noteTarget.record.status,
        observations: noteText,
      });
      setRecords((prev) => prev.map((r) => (r.id === saved.id ? saved : r)));
      setNoteTarget(null);
      setBanner({
        type: 'success',
        text: `Observación guardada para ${noteTarget.worker.full_name}.`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: translateAppError(err, 'No se pudo actualizar la observación.'),
      });
    } finally {
      setSavingNote(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!user || !deleteTarget) return;
    try {
      setDeleting(true);
      await deleteAttendance(user.id, deleteTarget.record.id);
      setRecords((prev) => prev.filter((r) => r.id !== deleteTarget.record.id));
      setBanner({
        type: 'success',
        text: `Registro de asistencia de ${deleteTarget.workerName} eliminado.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      setBanner({
        type: 'error',
        text: translateAppError(err, 'No se pudo eliminar la asistencia.'),
      });
    } finally {
      setDeleting(false);
    }
  };

  const presentCount = records.filter((r) => r.status === 'presente').length;
  const absentCount = records.filter((r) => r.status === 'ausente').length;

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
          />
        }
      >
        <View style={styles.headerCard}>
          <View style={styles.headerTop}>
            <View>
              <Text style={styles.headerEyebrow}>CONTROL DIARIO</Text>
              <Text style={styles.headerTitle}>ASISTENCIA</Text>
            </View>
            <Pressable
              onPress={() => setDatePickerOpen(true)}
              style={styles.calendarBtn}
            >
              <Ionicons name="calendar-outline" size={18} color={COLORS.darkGreen} />
              <Text style={styles.calendarBtnText}>Elegir fecha</Text>
            </Pressable>
          </View>

          <Text style={styles.selectedDateText}>{formatDisplayDate(selectedDate)}</Text>

          {/* Navegación de semana Lunes a Sábado */}
          <View style={styles.weekNavRow}>
            <Pressable
              onPress={() => setSelectedDate(addWeeksToMondayISO(mondayISO, -1))}
              style={styles.weekArrow}
              hitSlop={8}
            >
              <Ionicons name="chevron-back" size={20} color={COLORS.white} />
            </Pressable>

            <Text style={styles.weekRangeLabel}>
              Semana {formatNumericDate(mondayISO)}
            </Text>

            <Pressable
              onPress={() => setSelectedDate(addWeeksToMondayISO(mondayISO, 1))}
              style={styles.weekArrow}
              hitSlop={8}
            >
              <Ionicons name="chevron-forward" size={20} color={COLORS.white} />
            </Pressable>
          </View>

          {/* Selector de días Lunes a Sábado */}
          <View style={styles.dayStrip}>
            {weekDays.map((day) => {
              const isSelected = day.dateISO === selectedDate;
              const dayNumber = day.dateISO.split('-')[2];
              return (
                <Pressable
                  key={day.key}
                  onPress={() => setSelectedDate(day.dateISO)}
                  style={[styles.dayPill, isSelected ? styles.dayPillSelected : null]}
                >
                  <Text
                    style={[
                      styles.dayPillShort,
                      isSelected ? styles.dayPillTextSelected : null,
                    ]}
                  >
                    {day.shortLabel}
                  </Text>
                  <Text
                    style={[
                      styles.dayPillNum,
                      isSelected ? styles.dayPillTextSelected : null,
                    ]}
                  >
                    {dayNumber}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <StatusBanner
          type="info"
          message="La asistencia registra presencia diaria (Lun–Sáb). El pago del trabajador depende exclusivamente de las libras registradas en Producción."
        />

        {banner ? (
          <StatusBanner
            type={banner.type}
            message={banner.text}
            onDismiss={() => setBanner(null)}
          />
        ) : null}

        {/* Contadores rápidos del día */}
        <View style={styles.summaryStrip}>
          <View style={styles.summaryPill}>
            <Text style={styles.summaryNum}>{scheduledWorkers.length}</Text>
            <Text style={styles.summaryLbl}>Programados</Text>
          </View>
          <View style={[styles.summaryPill, { backgroundColor: COLORS.lightGreen }]}>
            <Text style={[styles.summaryNum, { color: COLORS.darkGreen }]}>
              {presentCount}
            </Text>
            <Text style={[styles.summaryLbl, { color: COLORS.darkGreen }]}>Presentes</Text>
          </View>
          <View style={[styles.summaryPill, { backgroundColor: COLORS.softRedBg }]}>
            <Text style={[styles.summaryNum, { color: COLORS.softRed }]}>
              {absentCount}
            </Text>
            <Text style={[styles.summaryLbl, { color: COLORS.softRed }]}>Ausentes</Text>
          </View>
        </View>

        {loading && workers.length === 0 ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={COLORS.primaryGreen} />
            <Text style={styles.loadingText}>Cargando asistencia del día...</Text>
          </View>
        ) : scheduledWorkers.length === 0 ? (
          <EmptyState
            icon="calendar-clear-outline"
            title="Sin trabajadores programados"
            subtitle={`No hay trabajadores activos programados para ${formatDisplayDate(
              selectedDate
            )}.`}
          />
        ) : (
          <View style={styles.list}>
            {scheduledWorkers.map((worker) => {
              const record = recordByWorkerId.get(worker.id);
              const isPresent = record?.status === 'presente';
              const isAbsent = record?.status === 'ausente';
              const isBusy = savingWorkerId === worker.id;

              return (
                <Card key={worker.id} style={styles.workerCard}>
                  <View style={styles.workerTop}>
                    <View style={styles.workerInfo}>
                      <Text style={styles.workerName}>{worker.full_name}</Text>
                      <Text style={styles.workerDate}>
                        {formatDisplayDate(selectedDate)}
                      </Text>
                    </View>

                    {record ? (
                      <View
                        style={[
                          styles.badge,
                          isPresent ? styles.badgePresent : styles.badgeAbsent,
                        ]}
                      >
                        <Text
                          style={[
                            styles.badgeText,
                            isPresent ? styles.badgePresentText : styles.badgeAbsentText,
                          ]}
                        >
                          {isPresent ? 'Presente' : 'Ausente'}
                        </Text>
                      </View>
                    ) : (
                      <View style={styles.badgePending}>
                        <Text style={styles.badgePendingText}>Sin registro</Text>
                      </View>
                    )}
                  </View>

                  {record?.observations ? (
                    <Text style={styles.obsText}>Nota: {record.observations}</Text>
                  ) : null}

                  {/* Botones mutuamente excluyentes: Presente / Ausente */}
                  <View style={styles.toggleRow}>
                    <Pressable
                      disabled={isBusy}
                      onPress={() => handleMarkStatus(worker, 'presente')}
                      style={[
                        styles.statusBtn,
                        isPresent ? styles.presentBtnSelected : styles.unselectedBtn,
                      ]}
                    >
                      <Ionicons
                        name={isPresent ? 'checkmark-circle' : 'checkmark-circle-outline'}
                        size={20}
                        color={isPresent ? COLORS.white : COLORS.primaryGreen}
                      />
                      <Text
                        style={[
                          styles.statusBtnText,
                          isPresent ? styles.selectedBtnText : { color: COLORS.primaryGreen },
                        ]}
                      >
                        Presente
                      </Text>
                    </Pressable>

                    <Pressable
                      disabled={isBusy}
                      onPress={() => handleMarkStatus(worker, 'ausente')}
                      style={[
                        styles.statusBtn,
                        isAbsent ? styles.absentBtnSelected : styles.unselectedBtn,
                      ]}
                    >
                      <Ionicons
                        name={isAbsent ? 'close-circle' : 'close-circle-outline'}
                        size={20}
                        color={isAbsent ? COLORS.white : COLORS.softRed}
                      />
                      <Text
                        style={[
                          styles.statusBtnText,
                          isAbsent ? styles.selectedBtnText : { color: COLORS.softRed },
                        ]}
                      >
                        Ausente
                      </Text>
                    </Pressable>
                  </View>

                  {record ? (
                    <View style={styles.recordActions}>
                      <Pressable
                        onPress={() => {
                          setNoteTarget({ worker, record });
                          setNoteText(record.observations ?? '');
                        }}
                        style={styles.smallActionBtn}
                      >
                        <Ionicons
                          name="chatbox-ellipses-outline"
                          size={16}
                          color={COLORS.darkGreen}
                        />
                        <Text style={styles.smallActionText}>
                          {record.observations ? 'Editar nota' : 'Agregar nota'}
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() =>
                          setDeleteTarget({ workerName: worker.full_name, record })
                        }
                        style={styles.smallActionBtn}
                      >
                        <Ionicons name="trash-outline" size={16} color={COLORS.softRed} />
                        <Text style={[styles.smallActionText, { color: COLORS.softRed }]}>
                          Eliminar registro
                        </Text>
                      </Pressable>
                    </View>
                  ) : null}
                </Card>
              );
            })}
          </View>
        )}
      </ScrollView>

      <DatePickerModal
        visible={datePickerOpen}
        value={selectedDate}
        title="Seleccionar fecha (Lun a Sáb)"
        disableSundays
        onSelect={setSelectedDate}
        onClose={() => setDatePickerOpen(false)}
      />

      {/* Modal para editar observaciones de asistencia */}
      <Modal
        visible={Boolean(noteTarget)}
        transparent
        animationType="fade"
        onRequestClose={() => (savingNote ? undefined : setNoteTarget(null))}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              Observación – {noteTarget?.worker.full_name}
            </Text>
            <AppInput
              label="Observaciones (opcional)"
              placeholder="Ej. Llegó tarde por lluvia, permiso médico..."
              value={noteText}
              onChangeText={setNoteText}
              multiline
            />
            <View style={styles.modalActions}>
              <AppButton
                title="Cancelar"
                variant="outline"
                compact
                onPress={() => setNoteTarget(null)}
                disabled={savingNote}
                style={styles.modalBtn}
              />
              <AppButton
                title="Guardar nota"
                variant="dark"
                compact
                onPress={handleSaveObservation}
                loading={savingNote}
                style={styles.modalBtn}
              />
            </View>
          </View>
        </View>
      </Modal>

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="¿Eliminar asistencia?"
        message={`¿Seguro que deseas eliminar el registro de asistencia de "${
          deleteTarget?.workerName ?? ''
        }" para el ${formatNumericDate(selectedDate)}?`}
        confirmLabel="Eliminar"
        cancelLabel="Cancelar"
        destructive
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </SafeAreaView>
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
  selectedDateText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.lightGreen,
    marginTop: 8,
  },
  weekNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  weekArrow: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekRangeLabel: {
    fontSize: 13.5,
    fontWeight: '700',
    color: COLORS.white,
  },
  dayStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
  },
  dayPill: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
    borderRadius: RADII.md,
    paddingVertical: 8,
    alignItems: 'center',
  },
  dayPillSelected: {
    backgroundColor: COLORS.white,
  },
  dayPillShort: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.lightGreen,
  },
  dayPillNum: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.white,
    marginTop: 2,
  },
  dayPillTextSelected: {
    color: COLORS.darkGreen,
  },
  summaryStrip: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.md,
  },
  summaryPill: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  summaryNum: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.textPrimary,
  },
  summaryLbl: {
    fontSize: 11.5,
    fontWeight: '600',
    color: COLORS.textSecondary,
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
  list: {
    gap: SPACING.md,
  },
  workerCard: {
    padding: SPACING.md,
  },
  workerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: SPACING.sm,
  },
  workerInfo: {
    flex: 1,
  },
  workerName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  workerDate: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  badgePresent: {
    backgroundColor: COLORS.lightGreen,
  },
  badgeAbsent: {
    backgroundColor: COLORS.softRedBg,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
  },
  badgePresentText: {
    color: COLORS.darkGreen,
  },
  badgeAbsentText: {
    color: COLORS.softRed,
  },
  badgePending: {
    backgroundColor: COLORS.surfaceAlt,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  badgePendingText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textMuted,
  },
  obsText: {
    fontSize: 12.5,
    color: COLORS.coffee,
    backgroundColor: COLORS.coffeeLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.sm,
    marginBottom: SPACING.sm,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
  },
  statusBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 46,
    borderRadius: RADII.md,
    borderWidth: 1.5,
  },
  unselectedBtn: {
    backgroundColor: COLORS.white,
    borderColor: COLORS.border,
  },
  presentBtnSelected: {
    backgroundColor: COLORS.primaryGreen,
    borderColor: COLORS.primaryGreen,
  },
  absentBtnSelected: {
    backgroundColor: COLORS.softRed,
    borderColor: COLORS.softRed,
  },
  statusBtnText: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  selectedBtnText: {
    color: COLORS.white,
  },
  recordActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.sm,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceAlt,
  },
  smallActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingVertical: 4,
  },
  smallActionText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.darkGreen,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 77, 50, 0.45)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    ...SHADOWS.card,
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.darkGreen,
    marginBottom: SPACING.md,
  },
  modalActions: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  modalBtn: {
    flex: 1,
  },
});
