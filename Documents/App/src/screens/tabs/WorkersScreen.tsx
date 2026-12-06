import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  ImageBackground,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../components/AppButton';
import { AppInput } from '../../components/AppInput';
import { Card } from '../../components/Card';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DatePickerModal } from '../../components/DatePickerModal';
import { EmptyState } from '../../components/EmptyState';
import { StatusBanner } from '../../components/StatusBanner';
import { ALL_WORK_DAY_KEYS, WORK_DAYS } from '../../constants/farm';
import { COLORS, RADII, SHADOWS, SPACING } from '../../constants/theme';
import { useAuth } from '../../hooks/useAuth';
import {
  createWorker,
  listWorkers,
  softDeleteWorker,
  toggleWorkerActive,
  updateWorker,
} from '../../services/workers.service';
import { Worker, WorkDayKey } from '../../types/models';
import { formatNumericDate, getTodayISO } from '../../utils/date';
import { formatWorkDaysShort } from '../../utils/format';
import { translateAppError } from '../../utils/validation';

type FilterMode = 'all' | 'active' | 'inactive';

export function WorkersScreen() {
  const { user } = useAuth();
  const params = useLocalSearchParams<{ openNew?: string }>();

  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<FilterMode>('all');
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modal de formulario (crear / editar)
  const [formVisible, setFormVisible] = useState(false);
  const [editingWorker, setEditingWorker] = useState<Worker | null>(null);
  const [fullName, setFullName] = useState('');
  const [identityNumber, setIdentityNumber] = useState('');
  const [phone, setPhone] = useState('');
  const [hireDate, setHireDate] = useState(getTodayISO());
  const [workDays, setWorkDays] = useState<WorkDayKey[]>(ALL_WORK_DAY_KEYS);
  const [active, setActive] = useState(true);
  const [formErrors, setFormErrors] = useState<{ fullName?: string; workDays?: string }>({});
  const [formErrorBanner, setFormErrorBanner] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  // Diálogo de confirmación para eliminación lógica
  const [deleteTarget, setDeleteTarget] = useState<Worker | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const loadWorkers = useCallback(
    async (isRefresh = false) => {
      if (!user) return;
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);
        const list = await listWorkers(user.id, { includeDeleted: false });
        setWorkers(list);
      } catch (err) {
        setBanner({
          type: 'error',
          text: translateAppError(err, 'No se pudo cargar la lista de trabajadores.'),
        });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user]
  );

  useFocusEffect(
    useCallback(() => {
      loadWorkers(false);
    }, [loadWorkers])
  );

  const openCreateModal = useCallback(() => {
    setEditingWorker(null);
    setFullName('');
    setIdentityNumber('');
    setPhone('');
    setHireDate(getTodayISO());
    setWorkDays([...ALL_WORK_DAY_KEYS]);
    setActive(true);
    setFormErrors({});
    setFormErrorBanner(null);
    setFormVisible(true);
  }, []);

  useEffect(() => {
    if (params.openNew === '1') {
      const frame = requestAnimationFrame(() => {
        openCreateModal();
        router.setParams({ openNew: undefined });
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [params.openNew, openCreateModal]);

  const openEditModal = (worker: Worker) => {
    setEditingWorker(worker);
    setFullName(worker.full_name);
    setIdentityNumber(worker.identity_number ?? '');
    setPhone(worker.phone ?? '');
    setHireDate(worker.hire_date);
    setWorkDays(worker.work_days.length ? [...worker.work_days] : [...ALL_WORK_DAY_KEYS]);
    setActive(worker.active);
    setFormErrors({});
    setFormErrorBanner(null);
    setFormVisible(true);
  };

  const toggleDay = (dayKey: WorkDayKey) => {
    setWorkDays((prev) =>
      prev.includes(dayKey) ? prev.filter((d) => d !== dayKey) : [...prev, dayKey]
    );
    if (formErrors.workDays) {
      setFormErrors((prev) => ({ ...prev, workDays: undefined }));
    }
  };

  const handleSaveWorker = async () => {
    if (!user) return;
    setFormErrorBanner(null);

    const errors: { fullName?: string; workDays?: string } = {};
    if (fullName.trim().length < 2) {
      errors.fullName = 'Ingresa el nombre completo (mínimo 2 caracteres).';
    }
    if (workDays.length === 0) {
      errors.workDays = 'Selecciona al menos un día laboral (lunes a sábado).';
    }

    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }

    try {
      setSaving(true);
      const orderedDays = WORK_DAYS.filter((d) => workDays.includes(d.key)).map((d) => d.key);

      if (editingWorker) {
        const updated = await updateWorker(user.id, editingWorker.id, {
          full_name: fullName,
          identity_number: identityNumber,
          phone,
          hire_date: hireDate,
          work_days: orderedDays,
          active,
        });
        setWorkers((prev) => prev.map((w) => (w.id === updated.id ? updated : w)));
        setBanner({ type: 'success', text: `Trabajador "${updated.full_name}" actualizado.` });
      } else {
        const created = await createWorker(user.id, {
          full_name: fullName,
          identity_number: identityNumber,
          phone,
          hire_date: hireDate,
          work_days: orderedDays,
          active,
        });
        setWorkers((prev) => [created, ...prev]);
        setBanner({ type: 'success', text: `Trabajador "${created.full_name}" registrado.` });
      }
      setFormVisible(false);
    } catch (err) {
      setFormErrorBanner(translateAppError(err, 'No se pudo guardar el trabajador.'));
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (worker: Worker) => {
    if (!user) return;
    try {
      setTogglingId(worker.id);
      const updated = await toggleWorkerActive(user.id, worker.id, !worker.active);
      setWorkers((prev) => prev.map((w) => (w.id === updated.id ? updated : w)));
      setBanner({
        type: 'success',
        text: updated.active
          ? `"${updated.full_name}" fue activado.`
          : `"${updated.full_name}" fue desactivado.`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: translateAppError(err, 'No se pudo cambiar el estado del trabajador.'),
      });
    } finally {
      setTogglingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!user || !deleteTarget) return;
    try {
      setDeleting(true);
      await softDeleteWorker(user.id, deleteTarget.id);
      setWorkers((prev) => prev.filter((w) => w.id !== deleteTarget.id));
      setBanner({
        type: 'success',
        text: `Trabajador "${deleteTarget.full_name}" retirado. Su historial de asistencias y pagos se conservó intacto.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      setBanner({
        type: 'error',
        text: translateAppError(err, 'No se pudo eliminar el trabajador.'),
      });
    } finally {
      setDeleting(false);
    }
  };

  const filteredWorkers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workers.filter((w) => {
      if (filterMode === 'active' && !w.active) return false;
      if (filterMode === 'inactive' && w.active) return false;
      if (q && !w.full_name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [workers, search, filterMode]);

  const activeCount = useMemo(() => workers.filter((w) => w.active).length, [workers]);

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadWorkers(true)}
            colors={[COLORS.primaryGreen]}
          />
        }
      >
        <ImageBackground
          source={require('../../assets/harvest-workers.jpg')}
          style={styles.bannerCard}
          imageStyle={styles.bannerImage}
        >
          <View style={styles.bannerOverlay}>
            <Text style={styles.bannerEyebrow}>PERSONAL DE FINCA</Text>
            <Text style={styles.bannerTitle}>TRABAJADORES</Text>
            <Text style={styles.bannerSubtitle}>
              {activeCount} activos de {workers.length} registrados
            </Text>
          </View>
        </ImageBackground>

        {banner ? (
          <StatusBanner
            type={banner.type}
            message={banner.text}
            onDismiss={() => setBanner(null)}
          />
        ) : null}

        <AppButton
          title="Registrar nuevo trabajador"
          icon="person-add-outline"
          variant="dark"
          onPress={openCreateModal}
          style={styles.addBtn}
        />

        {/* Buscador y filtros */}
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={20} color={COLORS.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Buscar trabajador por nombre..."
            placeholderTextColor={COLORS.textMuted}
            style={styles.searchInput}
          />
          {search ? (
            <Pressable onPress={() => setSearch('')} hitSlop={8}>
              <Ionicons name="close-circle" size={20} color={COLORS.textMuted} />
            </Pressable>
          ) : null}
        </View>

        <View style={styles.filterRow}>
          {(
            [
              { key: 'all', label: `Todos (${workers.length})` },
              { key: 'active', label: `Activos (${activeCount})` },
              { key: 'inactive', label: `Inactivos (${workers.length - activeCount})` },
            ] as const
          ).map((tab) => {
            const selected = filterMode === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setFilterMode(tab.key)}
                style={[styles.filterChip, selected ? styles.filterChipActive : null]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    selected ? styles.filterChipTextActive : null,
                  ]}
                >
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {loading && workers.length === 0 ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={COLORS.primaryGreen} />
            <Text style={styles.loadingText}>Cargando trabajadores...</Text>
          </View>
        ) : filteredWorkers.length === 0 ? (
          <EmptyState
            icon="people-outline"
            title={
              workers.length === 0
                ? 'Aún no hay trabajadores registrados'
                : 'No hay coincidencias'
            }
            subtitle={
              workers.length === 0
                ? 'Agrega a tu primer trabajador para llevar su asistencia y producción semanal.'
                : 'Prueba con otro nombre o cambia el filtro de estado.'
            }
            actionLabel={workers.length === 0 ? 'Agregar trabajador' : undefined}
            onAction={workers.length === 0 ? openCreateModal : undefined}
          />
        ) : (
          <View style={styles.list}>
            {filteredWorkers.map((worker) => (
              <Card key={worker.id} style={styles.workerCard}>
                <View style={styles.workerHeader}>
                  <View style={styles.avatar}>
                    <Text style={styles.avatarText}>
                      {worker.full_name.charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.workerMain}>
                    <View style={styles.nameRow}>
                      <Text style={styles.workerName}>{worker.full_name}</Text>
                      <View
                        style={[
                          styles.statusBadge,
                          worker.active ? styles.badgeActive : styles.badgeInactive,
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusBadgeText,
                            worker.active ? styles.badgeActiveText : styles.badgeInactiveText,
                          ]}
                        >
                          {worker.active ? 'Activo' : 'Inactivo'}
                        </Text>
                      </View>
                    </View>
                    <Text style={styles.workerMeta}>
                      Días: {formatWorkDaysShort(worker.work_days)}
                    </Text>
                    <Text style={styles.workerMeta}>
                      Ingreso: {formatNumericDate(worker.hire_date)}
                      {worker.phone ? `  •  Tel: ${worker.phone}` : ''}
                    </Text>
                    {worker.identity_number ? (
                      <Text style={styles.workerMeta}>ID: {worker.identity_number}</Text>
                    ) : null}
                  </View>
                </View>

                <View style={styles.cardActions}>
                  <Pressable
                    onPress={() => handleToggleActive(worker)}
                    disabled={togglingId === worker.id}
                    style={styles.cardActionBtn}
                  >
                    <Ionicons
                      name={worker.active ? 'pause-circle-outline' : 'play-circle-outline'}
                      size={18}
                      color={worker.active ? COLORS.coffee : COLORS.primaryGreen}
                    />
                    <Text
                      style={[
                        styles.cardActionText,
                        { color: worker.active ? COLORS.coffee : COLORS.primaryGreen },
                      ]}
                    >
                      {worker.active ? 'Desactivar' : 'Activar'}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => openEditModal(worker)}
                    style={styles.cardActionBtn}
                  >
                    <Ionicons name="create-outline" size={18} color={COLORS.darkGreen} />
                    <Text style={[styles.cardActionText, { color: COLORS.darkGreen }]}>
                      Editar
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => setDeleteTarget(worker)}
                    style={[styles.cardActionBtn, styles.cardDeleteBtn]}
                  >
                    <Ionicons name="trash-outline" size={18} color={COLORS.softRed} />
                    <Text style={[styles.cardActionText, { color: COLORS.softRed }]}>
                      Eliminar
                    </Text>
                  </Pressable>
                </View>
              </Card>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Modal Formulario Trabajador */}
      <Modal
        visible={formVisible}
        animationType="slide"
        transparent
        onRequestClose={() => (saving ? undefined : setFormVisible(false))}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {editingWorker ? 'Editar trabajador' : 'Nuevo trabajador'}
              </Text>
              <Pressable
                onPress={() => (saving ? undefined : setFormVisible(false))}
                hitSlop={10}
              >
                <Ionicons name="close" size={26} color={COLORS.textSecondary} />
              </Pressable>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              {formErrorBanner ? (
                <StatusBanner
                  type="error"
                  message={formErrorBanner}
                  onDismiss={() => setFormErrorBanner(null)}
                />
              ) : null}

              <AppInput
                label="Nombre completo *"
                placeholder="Ej. Juan Carlos Méndez"
                value={fullName}
                onChangeText={(t) => {
                  setFullName(t);
                  if (formErrors.fullName) {
                    setFormErrors((prev) => ({ ...prev, fullName: undefined }));
                  }
                }}
                leftIcon="person-outline"
                error={formErrors.fullName}
              />

              <AppInput
                label="Número de identidad (opcional)"
                placeholder="Ej. 0801-1990-12345"
                value={identityNumber}
                onChangeText={setIdentityNumber}
                leftIcon="card-outline"
              />

              <AppInput
                label="Teléfono (opcional)"
                placeholder="Ej. 9988-7766"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                leftIcon="call-outline"
              />

              {/* Fecha de ingreso */}
              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Fecha de ingreso *</Text>
                <Pressable
                  onPress={() => setDatePickerOpen(true)}
                  style={styles.dateButton}
                >
                  <Ionicons name="calendar-outline" size={20} color={COLORS.primaryGreen} />
                  <Text style={styles.dateButtonText}>{formatNumericDate(hireDate)}</Text>
                  <Ionicons name="chevron-down" size={18} color={COLORS.textMuted} />
                </Pressable>
              </View>

              {/* Días de trabajo */}
              <View style={styles.fieldGroup}>
                <View style={styles.daysLabelRow}>
                  <Text style={styles.fieldLabel}>Días de trabajo (Lun a Sáb) *</Text>
                  <Pressable onPress={() => setWorkDays([...ALL_WORK_DAY_KEYS])}>
                    <Text style={styles.selectAllLink}>Todos</Text>
                  </Pressable>
                </View>

                <View style={styles.daysGrid}>
                  {WORK_DAYS.map((day) => {
                    const selected = workDays.includes(day.key);
                    return (
                      <Pressable
                        key={day.key}
                        onPress={() => toggleDay(day.key)}
                        style={[
                          styles.dayChip,
                          selected ? styles.dayChipSelected : null,
                        ]}
                      >
                        <Ionicons
                          name={selected ? 'checkbox' : 'square-outline'}
                          size={18}
                          color={selected ? COLORS.white : COLORS.textSecondary}
                        />
                        <Text
                          style={[
                            styles.dayChipText,
                            selected ? styles.dayChipTextSelected : null,
                          ]}
                        >
                          {day.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {formErrors.workDays ? (
                  <Text style={styles.fieldError}>{formErrors.workDays}</Text>
                ) : null}
              </View>

              {/* Estado activo */}
              <View style={styles.switchRow}>
                <View style={styles.switchInfo}>
                  <Text style={styles.switchTitle}>Trabajador activo</Text>
                  <Text style={styles.switchSub}>
                    Los trabajadores inactivos conservan su historial pero no aparecen en asistencia diaria.
                  </Text>
                </View>
                <Switch
                  value={active}
                  onValueChange={setActive}
                  trackColor={{ false: COLORS.border, true: COLORS.primaryGreen }}
                  thumbColor={COLORS.white}
                />
              </View>

              <View style={styles.modalFooter}>
                <AppButton
                  title="Cancelar"
                  variant="outline"
                  onPress={() => setFormVisible(false)}
                  disabled={saving}
                  style={styles.modalBtn}
                />
                <AppButton
                  title={editingWorker ? 'Guardar cambios' : 'Registrar'}
                  variant="dark"
                  onPress={handleSaveWorker}
                  loading={saving}
                  style={styles.modalBtn}
                />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      <DatePickerModal
        visible={datePickerOpen}
        value={hireDate}
        title="Fecha de ingreso"
        onSelect={setHireDate}
        onClose={() => setDatePickerOpen(false)}
      />

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="¿Eliminar trabajador?"
        message={`Se retirará a "${deleteTarget?.full_name ?? ''}" de tu lista de trabajadores. Sus registros históricos de asistencia y pagos se conservarán intactos para reportes.`}
        confirmLabel="Sí, eliminar"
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
  bannerCard: {
    borderRadius: RADII.lg,
    overflow: 'hidden',
    marginBottom: SPACING.md,
    ...SHADOWS.card,
  },
  bannerImage: {
    borderRadius: RADII.lg,
  },
  bannerOverlay: {
    backgroundColor: 'rgba(23, 77, 50, 0.72)',
    padding: SPACING.lg,
  },
  bannerEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
    color: COLORS.lightGreen,
  },
  bannerTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.white,
    marginTop: 2,
  },
  bannerSubtitle: {
    fontSize: 13.5,
    color: COLORS.cream,
    marginTop: 4,
  },
  addBtn: {
    marginBottom: SPACING.md,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    minHeight: 48,
    marginBottom: SPACING.md,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.textPrimary,
  },
  filterRow: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  filterChip: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
  },
  filterChipActive: {
    backgroundColor: COLORS.darkGreen,
    borderColor: COLORS.darkGreen,
  },
  filterChipText: {
    fontSize: 12.5,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  filterChipTextActive: {
    color: COLORS.white,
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
  workerHeader: {
    flexDirection: 'row',
    gap: 12,
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: COLORS.lightGreen,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.darkGreen,
  },
  workerMain: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 4,
  },
  workerName: {
    flex: 1,
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: RADII.pill,
  },
  badgeActive: {
    backgroundColor: COLORS.lightGreen,
  },
  badgeInactive: {
    backgroundColor: COLORS.surfaceAlt,
  },
  statusBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  badgeActiveText: {
    color: COLORS.darkGreen,
  },
  badgeInactiveText: {
    color: COLORS.textMuted,
  },
  workerMeta: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  cardActions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceAlt,
    marginTop: SPACING.md,
    paddingTop: SPACING.sm,
    gap: 8,
  },
  cardActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.cream,
  },
  cardDeleteBtn: {
    backgroundColor: COLORS.softRedBg,
  },
  cardActionText: {
    fontSize: 13,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 77, 50, 0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: COLORS.cream,
    borderTopLeftRadius: RADII.xl,
    borderTopRightRadius: RADII.xl,
    padding: SPACING.lg,
    maxHeight: '92%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.darkGreen,
  },
  fieldGroup: {
    marginBottom: SPACING.md,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: 6,
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: 14,
    minHeight: 50,
    gap: 10,
  },
  dateButtonText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  daysLabelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  selectAllLink: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primaryGreen,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  dayChip: {
    width: '48.5%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: COLORS.white,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  dayChipSelected: {
    backgroundColor: COLORS.primaryGreen,
    borderColor: COLORS.primaryGreen,
  },
  dayChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  dayChipTextSelected: {
    color: COLORS.white,
  },
  fieldError: {
    fontSize: 13,
    color: COLORS.softRed,
    fontWeight: '500',
    marginTop: 6,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: SPACING.md,
    marginBottom: SPACING.lg,
    gap: 12,
  },
  switchInfo: {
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
    lineHeight: 16,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: SPACING.md,
    paddingBottom: SPACING.lg,
  },
  modalBtn: {
    flex: 1,
  },
});
