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
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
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
  createProduction,
  deleteProduction,
  getProductionByWorker,
  getRecentProduction,
  updateProduction,
} from '../../services/production.service';
import { listWorkers } from '../../services/workers.service';
import { ProductionRecord, Worker } from '../../types/models';
import { formatNumericDate, getTodayISO } from '../../utils/date';
import { formatCurrency, formatPounds, round2 } from '../../utils/format';
import { parsePositiveDecimal, translateAppError } from '../../utils/validation';

export function ProductionScreen() {
  const { user, pricePerPound } = useAuth();
  const params = useLocalSearchParams<{ openNew?: string }>();

  const [workers, setWorkers] = useState<Worker[]>([]);
  const [records, setRecords] = useState<ProductionRecord[]>([]);
  const [filterWorkerId, setFilterWorkerId] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modal de creación / edición
  const [formVisible, setFormVisible] = useState(false);
  const [editingRecord, setEditingRecord] = useState<ProductionRecord | null>(null);
  const [selectedWorkerId, setSelectedWorkerId] = useState<string>('');
  const [workDate, setWorkDate] = useState<string>(getTodayISO());
  const [poundsInput, setPoundsInput] = useState<string>('');
  const [observations, setObservations] = useState<string>('');
  const [formErrors, setFormErrors] = useState<{ worker?: string; pounds?: string }>({});
  const [formErrorBanner, setFormErrorBanner] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Modales auxiliares
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [workerPickerMode, setWorkerPickerMode] = useState<'form' | 'filter' | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProductionRecord | null>(null);
  const [deleting, setDeleting] = useState(false);

  const activeWorkers = useMemo(
    () => workers.filter((w) => w.active && w.deleted_at === null),
    [workers]
  );

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!user) return;
      try {
        if (isRefresh) setRefreshing(true);
        else setLoading(true);

        const [workerList, prodList] = await Promise.all([
          listWorkers(user.id, { includeDeleted: true }),
          filterWorkerId === 'ALL'
            ? getRecentProduction(user.id, 60)
            : getProductionByWorker(user.id, filterWorkerId),
        ]);

        setWorkers(workerList);
        setRecords(prodList);
      } catch (err) {
        setBanner({
          type: 'error',
          text: translateAppError(err, 'No se pudo cargar el historial de producción.'),
        });
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user, filterWorkerId]
  );

  useFocusEffect(
    useCallback(() => {
      loadData(false);
    }, [loadData])
  );

  const openCreateModal = useCallback(() => {
    setEditingRecord(null);
    setSelectedWorkerId(
      filterWorkerId !== 'ALL'
        ? filterWorkerId
        : activeWorkers[0]?.id ?? ''
    );
    setWorkDate(getTodayISO());
    setPoundsInput('');
    setObservations('');
    setFormErrors({});
    setFormErrorBanner(null);
    setFormVisible(true);
  }, [activeWorkers, filterWorkerId]);

  useEffect(() => {
    if (params.openNew === '1') {
      const frame = requestAnimationFrame(() => {
        openCreateModal();
        router.setParams({ openNew: undefined });
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [params.openNew, openCreateModal]);

  const openEditModal = (rec: ProductionRecord) => {
    setEditingRecord(rec);
    setSelectedWorkerId(rec.worker_id);
    setWorkDate(rec.work_date);
    setPoundsInput(String(rec.pounds));
    setObservations(rec.observations ?? '');
    setFormErrors({});
    setFormErrorBanner(null);
    setFormVisible(true);
  };

  const activePrice = editingRecord ? editingRecord.price_per_pound : pricePerPound;
  const parsedPoundsPreview = parsePositiveDecimal(poundsInput) ?? 0;
  const calculatedPaymentPreview = round2(parsedPoundsPreview * activePrice);

  const handleSaveProduction = async () => {
    if (!user) return;
    setFormErrorBanner(null);

    const errors: { worker?: string; pounds?: string } = {};
    if (!selectedWorkerId) {
      errors.worker = 'Selecciona un trabajador.';
    }
    const parsed = parsePositiveDecimal(poundsInput);
    if (parsed === null) {
      errors.pounds = 'Ingresa una cantidad válida de libras mayor a 0 (no negativa).';
    }

    if (Object.keys(errors).length > 0 || parsed === null) {
      setFormErrors(errors);
      return;
    }

    try {
      setSaving(true);
      if (editingRecord) {
        const updated = await updateProduction(user.id, editingRecord.id, {
          workerId: selectedWorkerId,
          workDate,
          pounds: parsed,
          pricePerPound: editingRecord.price_per_pound,
          observations,
        });
        setRecords((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
        setBanner({
          type: 'success',
          text: `Producción actualizada: ${formatPounds(updated.pounds)} = ${formatCurrency(
            updated.total_payment
          )}.`,
        });
      } else {
        const created = await createProduction({
          ownerId: user.id,
          workerId: selectedWorkerId,
          workDate,
          pounds: parsed,
          pricePerPound,
          observations,
        });
        setRecords((prev) => [created, ...prev]);
        setBanner({
          type: 'success',
          text: `Producción registrada: ${formatPounds(created.pounds)} = ${formatCurrency(
            created.total_payment
          )}.`,
        });
      }
      setFormVisible(false);
    } catch (err) {
      setFormErrorBanner(translateAppError(err, 'No se pudo guardar la producción.'));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!user || !deleteTarget) return;
    try {
      setDeleting(true);
      await deleteProduction(user.id, deleteTarget.id);
      setRecords((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      setBanner({
        type: 'success',
        text: 'Registro de producción eliminado.',
      });
      setDeleteTarget(null);
    } catch (err) {
      setBanner({
        type: 'error',
        text: translateAppError(err, 'No se pudo eliminar el registro.'),
      });
    } finally {
      setDeleting(false);
    }
  };

  const totals = useMemo(() => {
    const pounds = round2(records.reduce((sum, r) => sum + r.pounds, 0));
    const payment = round2(records.reduce((sum, r) => sum + r.total_payment, 0));
    return { pounds, payment };
  }, [records]);

  const filterWorkerName = useMemo(() => {
    if (filterWorkerId === 'ALL') return 'Todos los trabajadores';
    return workers.find((w) => w.id === filterWorkerId)?.full_name ?? 'Trabajador';
  }, [filterWorkerId, workers]);

  const formWorkerName = useMemo(() => {
    return workers.find((w) => w.id === selectedWorkerId)?.full_name ?? 'Seleccionar trabajador';
  }, [selectedWorkerId, workers]);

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
        <ImageBackground
          source={require('../../assets/coffee-beans.jpg')}
          style={styles.bannerCard}
          imageStyle={styles.bannerImage}
        >
          <View style={styles.bannerOverlay}>
            <Text style={styles.bannerEyebrow}>COSECHA Y PAGOS</Text>
            <Text style={styles.bannerTitle}>PRODUCCIÓN</Text>
            <Text style={styles.bannerSubtitle}>
              Tarifa fija actual: {formatCurrency(pricePerPound)} por libra recolectada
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
          title="Registrar libras recolectadas"
          icon="add-circle-outline"
          variant="coffee"
          onPress={openCreateModal}
          disabled={activeWorkers.length === 0}
          style={styles.addBtn}
        />

        {activeWorkers.length === 0 && !loading ? (
          <StatusBanner
            type="warning"
            message="Primero registra al menos un trabajador activo en la pestaña Trabajadores para poder anotar libras."
          />
        ) : null}

        {/* Filtro de historial por trabajador */}
        <Pressable
          onPress={() => setWorkerPickerMode('filter')}
          style={styles.filterSelector}
        >
          <Ionicons name="filter-outline" size={18} color={COLORS.darkGreen} />
          <Text style={styles.filterSelectorText}>Historial: {filterWorkerName}</Text>
          <Ionicons name="chevron-down" size={18} color={COLORS.textMuted} />
        </Pressable>

        {/* Totales del historial visible */}
        <View style={styles.totalsRow}>
          <View style={styles.totalCard}>
            <Text style={styles.totalLabel}>Total libras</Text>
            <Text style={[styles.totalValue, { color: COLORS.coffee }]}>
              {formatPounds(totals.pounds)}
            </Text>
          </View>
          <View style={styles.totalCard}>
            <Text style={styles.totalLabel}>Total acumulado</Text>
            <Text style={[styles.totalValue, { color: COLORS.darkGreen }]}>
              {formatCurrency(totals.payment)}
            </Text>
          </View>
        </View>

        {loading && records.length === 0 ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={COLORS.primaryGreen} />
            <Text style={styles.loadingText}>Cargando registros de producción...</Text>
          </View>
        ) : records.length === 0 ? (
          <EmptyState
            icon="leaf-outline"
            title="Sin registros de producción"
            subtitle="Registra las libras de café recolectadas por cada trabajador para calcular automáticamente su pago."
            actionLabel={activeWorkers.length > 0 ? 'Registrar libras' : undefined}
            onAction={activeWorkers.length > 0 ? openCreateModal : undefined}
          />
        ) : (
          <View style={styles.list}>
            {records.map((rec) => {
              const wName =
                rec.worker?.full_name ??
                workers.find((w) => w.id === rec.worker_id)?.full_name ??
                'Trabajador';

              return (
                <Card key={rec.id} style={styles.recordCard}>
                  <View style={styles.recordTop}>
                    <View style={styles.recordInfo}>
                      <Text style={styles.recordWorker}>{wName}</Text>
                      <Text style={styles.recordDate}>
                        {formatNumericDate(rec.work_date)}  •  {formatCurrency(rec.price_per_pound)}/lb
                      </Text>
                    </View>
                    <View style={styles.paymentPill}>
                      <Text style={styles.paymentPillText}>
                        {formatCurrency(rec.total_payment)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.poundsRow}>
                    <View style={styles.poundsBadge}>
                      <Ionicons name="scale-outline" size={16} color={COLORS.coffee} />
                      <Text style={styles.poundsText}>{formatPounds(rec.pounds)}</Text>
                    </View>
                    <Text style={styles.formulaText}>
                      {rec.pounds} × {formatCurrency(rec.price_per_pound)}
                    </Text>
                  </View>

                  {rec.observations ? (
                    <Text style={styles.obsText}>Obs.: {rec.observations}</Text>
                  ) : null}

                  <View style={styles.recordActions}>
                    <Pressable
                      onPress={() => openEditModal(rec)}
                      style={styles.actionBtn}
                    >
                      <Ionicons name="create-outline" size={17} color={COLORS.darkGreen} />
                      <Text style={[styles.actionBtnText, { color: COLORS.darkGreen }]}>
                        Editar
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setDeleteTarget(rec)}
                      style={[styles.actionBtn, styles.deleteBtn]}
                    >
                      <Ionicons name="trash-outline" size={17} color={COLORS.softRed} />
                      <Text style={[styles.actionBtnText, { color: COLORS.softRed }]}>
                        Eliminar
                      </Text>
                    </Pressable>
                  </View>
                </Card>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Modal Formulario de Producción */}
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
                {editingRecord ? 'Editar producción' : 'Registrar libras de café'}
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

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Trabajador *</Text>
                <Pressable
                  onPress={() => setWorkerPickerMode('form')}
                  style={[
                    styles.selectorBtn,
                    formErrors.worker ? styles.selectorBtnError : null,
                  ]}
                >
                  <Ionicons name="person-outline" size={20} color={COLORS.primaryGreen} />
                  <Text style={styles.selectorText}>{formWorkerName}</Text>
                  <Ionicons name="chevron-down" size={18} color={COLORS.textMuted} />
                </Pressable>
                {formErrors.worker ? (
                  <Text style={styles.fieldError}>{formErrors.worker}</Text>
                ) : null}
              </View>

              <View style={styles.fieldGroup}>
                <Text style={styles.fieldLabel}>Fecha *</Text>
                <Pressable
                  onPress={() => setDatePickerOpen(true)}
                  style={styles.selectorBtn}
                >
                  <Ionicons name="calendar-outline" size={20} color={COLORS.primaryGreen} />
                  <Text style={styles.selectorText}>{formatNumericDate(workDate)}</Text>
                  <Ionicons name="chevron-down" size={18} color={COLORS.textMuted} />
                </Pressable>
              </View>

              <AppInput
                label="Libras recolectadas *"
                placeholder="Ej. 100"
                value={poundsInput}
                onChangeText={(t) => {
                  // Permitir únicamente dígitos y separador decimal positivo
                  const sanitized = t.replace(/[^0-9.,]/g, '');
                  setPoundsInput(sanitized);
                  if (formErrors.pounds) {
                    setFormErrors((prev) => ({ ...prev, pounds: undefined }));
                  }
                }}
                keyboardType="decimal-pad"
                leftIcon="scale-outline"
                error={formErrors.pounds}
              />

              {/* Cálculo automático en vivo */}
              <View style={styles.calcBox}>
                <View style={styles.calcRow}>
                  <Text style={styles.calcLabel}>Precio por libra:</Text>
                  <Text style={styles.calcVal}>{formatCurrency(activePrice)}</Text>
                </View>
                <View style={styles.calcDivider} />
                <View style={styles.calcRow}>
                  <Text style={styles.calcTotalLabel}>Pago calculado:</Text>
                  <Text style={styles.calcTotalVal}>
                    {formatCurrency(calculatedPaymentPreview)}
                  </Text>
                </View>
              </View>

              <AppInput
                label="Observaciones (opcional)"
                placeholder="Ej. Lote El Mirador, café maduro"
                value={observations}
                onChangeText={setObservations}
                multiline
              />

              <View style={styles.modalFooter}>
                <AppButton
                  title="Cancelar"
                  variant="outline"
                  onPress={() => setFormVisible(false)}
                  disabled={saving}
                  style={styles.modalBtn}
                />
                <AppButton
                  title={editingRecord ? 'Guardar cambios' : 'Guardar registro'}
                  variant="coffee"
                  onPress={handleSaveProduction}
                  loading={saving}
                  style={styles.modalBtn}
                />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Selector de Trabajador (Modal) */}
      <Modal
        visible={workerPickerMode !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setWorkerPickerMode(null)}
      >
        <Pressable
          style={styles.pickerBackdrop}
          onPress={() => setWorkerPickerMode(null)}
        >
          <Pressable style={styles.pickerCard} onPress={(e) => e.stopPropagation()}>
            <Text style={styles.pickerTitle}>
              {workerPickerMode === 'filter'
                ? 'Filtrar historial por trabajador'
                : 'Seleccionar trabajador'}
            </Text>
            <ScrollView style={styles.pickerList}>
              {workerPickerMode === 'filter' ? (
                <Pressable
                  onPress={() => {
                    setFilterWorkerId('ALL');
                    setWorkerPickerMode(null);
                  }}
                  style={[
                    styles.pickerItem,
                    filterWorkerId === 'ALL' ? styles.pickerItemSelected : null,
                  ]}
                >
                  <Text
                    style={[
                      styles.pickerItemText,
                      filterWorkerId === 'ALL' ? styles.pickerItemTextSelected : null,
                    ]}
                  >
                    Todos los trabajadores
                  </Text>
                </Pressable>
              ) : null}

              {(workerPickerMode === 'filter' ? workers : activeWorkers).map((w) => {
                const selected =
                  workerPickerMode === 'filter'
                    ? filterWorkerId === w.id
                    : selectedWorkerId === w.id;
                return (
                  <Pressable
                    key={w.id}
                    onPress={() => {
                      if (workerPickerMode === 'filter') {
                        setFilterWorkerId(w.id);
                      } else {
                        setSelectedWorkerId(w.id);
                        setFormErrors((prev) => ({ ...prev, worker: undefined }));
                      }
                      setWorkerPickerMode(null);
                    }}
                    style={[
                      styles.pickerItem,
                      selected ? styles.pickerItemSelected : null,
                    ]}
                  >
                    <Text
                      style={[
                        styles.pickerItemText,
                        selected ? styles.pickerItemTextSelected : null,
                      ]}
                    >
                      {w.full_name}
                      {!w.active ? ' (Inactivo)' : ''}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <AppButton
              title="Cerrar"
              variant="ghost"
              compact
              onPress={() => setWorkerPickerMode(null)}
            />
          </Pressable>
        </Pressable>
      </Modal>

      <DatePickerModal
        visible={datePickerOpen}
        value={workDate}
        title="Fecha de recolección"
        onSelect={setWorkDate}
        onClose={() => setDatePickerOpen(false)}
      />

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="¿Eliminar registro de producción?"
        message={`Se eliminará el registro de ${formatPounds(
          deleteTarget?.pounds ?? 0
        )} (${formatCurrency(deleteTarget?.total_payment ?? 0)}).`}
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
    backgroundColor: 'rgba(112, 69, 43, 0.78)',
    padding: SPACING.lg,
  },
  bannerEyebrow: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
    color: COLORS.cream,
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
  filterSelector: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    minHeight: 46,
    gap: 8,
    marginBottom: SPACING.md,
  },
  filterSelectorText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.darkGreen,
  },
  totalsRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.lg,
  },
  totalCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  totalLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  totalValue: {
    fontSize: 20,
    fontWeight: '800',
    marginTop: 2,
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
  recordCard: {
    padding: SPACING.md,
  },
  recordTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  recordInfo: {
    flex: 1,
  },
  recordWorker: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  recordDate: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  paymentPill: {
    backgroundColor: COLORS.lightGreen,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.pill,
  },
  paymentPillText: {
    fontSize: 14.5,
    fontWeight: '800',
    color: COLORS.darkGreen,
  },
  poundsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.sm,
  },
  poundsBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.coffeeLight,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.sm,
  },
  poundsText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.coffee,
  },
  formulaText: {
    fontSize: 12.5,
    color: COLORS.textMuted,
    fontWeight: '600',
  },
  obsText: {
    fontSize: 12.5,
    color: COLORS.textSecondary,
    marginTop: 8,
  },
  recordActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.md,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.surfaceAlt,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 8,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.cream,
  },
  deleteBtn: {
    backgroundColor: COLORS.softRedBg,
  },
  actionBtnText: {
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
  selectorBtn: {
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
  selectorBtnError: {
    borderColor: COLORS.softRed,
  },
  selectorText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  fieldError: {
    fontSize: 13,
    color: COLORS.softRed,
    marginTop: 5,
  },
  calcBox: {
    backgroundColor: COLORS.lightGreen,
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: '#C5DFC7',
  },
  calcRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  calcLabel: {
    fontSize: 13.5,
    color: COLORS.darkGreen,
    fontWeight: '600',
  },
  calcVal: {
    fontSize: 14.5,
    color: COLORS.darkGreen,
    fontWeight: '700',
  },
  calcDivider: {
    height: 1,
    backgroundColor: '#C5DFC7',
    marginVertical: 8,
  },
  calcTotalLabel: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.darkGreen,
  },
  calcTotalVal: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.darkGreen,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: SPACING.md,
    paddingBottom: SPACING.lg,
  },
  modalBtn: {
    flex: 1,
  },
  pickerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 77, 50, 0.45)',
    justifyContent: 'center',
    padding: SPACING.lg,
  },
  pickerCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    maxHeight: '75%',
    ...SHADOWS.card,
  },
  pickerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.darkGreen,
    marginBottom: SPACING.md,
  },
  pickerList: {
    marginBottom: SPACING.md,
  },
  pickerItem: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: RADII.md,
    marginBottom: 6,
    backgroundColor: COLORS.cream,
  },
  pickerItemSelected: {
    backgroundColor: COLORS.primaryGreen,
  },
  pickerItemText: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  pickerItemTextSelected: {
    color: COLORS.white,
    fontWeight: '700',
  },
});
