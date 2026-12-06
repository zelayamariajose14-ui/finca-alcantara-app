import React, { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADII, SHADOWS, SPACING } from '../constants/theme';
import {
  getCalendarDaysGrid,
  getTodayISO,
  isSundayISO,
  parseDateISO,
  SPANISH_MONTHS,
} from '../utils/date';
import { AppButton } from './AppButton';

interface DatePickerModalProps {
  visible: boolean;
  value: string; // YYYY-MM-DD
  title?: string;
  disableSundays?: boolean;
  onSelect: (dateISO: string) => void;
  onClose: () => void;
}

const WEEK_HEADERS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

export function DatePickerModal({
  visible,
  value,
  title = 'Seleccionar fecha',
  disableSundays = false,
  onSelect,
  onClose,
}: DatePickerModalProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        {visible ? (
          <DatePickerContent
            key={value}
            value={value}
            title={title}
            disableSundays={disableSundays}
            onSelect={onSelect}
            onClose={onClose}
          />
        ) : null}
      </Pressable>
    </Modal>
  );
}

function DatePickerContent({
  value,
  title,
  disableSundays,
  onSelect,
  onClose,
}: Omit<DatePickerModalProps, 'visible'>) {
  const initialDate = parseDateISO(value || getTodayISO());
  const [year, setYear] = useState(initialDate.getFullYear());
  const [month, setMonth] = useState(initialDate.getMonth());

  const cells = getCalendarDaysGrid(year, month);
  const todayISO = getTodayISO();

  const goPrevMonth = () => {
    if (month === 0) {
      setYear((y) => y - 1);
      setMonth(11);
    } else {
      setMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (month === 11) {
      setYear((y) => y + 1);
      setMonth(0);
    } else {
      setMonth((m) => m + 1);
    }
  };

  return (
    <Pressable style={styles.card} onPress={(e) => e.stopPropagation()}>
      <View style={styles.header}>
        <Text style={styles.title}>{title}</Text>
        <Pressable onPress={onClose} hitSlop={10}>
          <Ionicons name="close" size={24} color={COLORS.textSecondary} />
        </Pressable>
      </View>

      <View style={styles.monthBar}>
        <Pressable onPress={goPrevMonth} style={styles.navBtn} hitSlop={8}>
          <Ionicons name="chevron-back" size={22} color={COLORS.darkGreen} />
        </Pressable>
        <Text style={styles.monthTitle}>
          {SPANISH_MONTHS[month]} {year}
        </Text>
        <Pressable onPress={goNextMonth} style={styles.navBtn} hitSlop={8}>
          <Ionicons name="chevron-forward" size={22} color={COLORS.darkGreen} />
        </Pressable>
      </View>

      <View style={styles.weekHeaderRow}>
        {WEEK_HEADERS.map((h, idx) => (
          <View key={h} style={styles.dayCellWrapper}>
            <Text
              style={[
                styles.weekHeaderText,
                idx === 6 && disableSundays ? styles.sundayHeaderText : null,
              ]}
            >
              {h}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.grid}>
        {cells.map((dateISO, idx) => {
          if (!dateISO) {
            return <View key={`empty-${idx}`} style={styles.dayCellWrapper} />;
          }
          const dayNum = parseDateISO(dateISO).getDate();
          const isSelected = dateISO === value;
          const isToday = dateISO === todayISO;
          const sunday = isSundayISO(dateISO);
          const disabled = Boolean(disableSundays && sunday);

          return (
            <View key={dateISO} style={styles.dayCellWrapper}>
              <Pressable
                disabled={disabled}
                onPress={() => {
                  onSelect(dateISO);
                  onClose();
                }}
                style={[
                  styles.dayCell,
                  isToday && !isSelected ? styles.todayCell : null,
                  isSelected ? styles.selectedCell : null,
                  disabled ? styles.disabledCell : null,
                ]}
              >
                <Text
                  style={[
                    styles.dayText,
                    isSelected ? styles.selectedDayText : null,
                    disabled ? styles.disabledDayText : null,
                  ]}
                >
                  {dayNum}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>

      {disableSundays ? (
        <Text style={styles.note}>
          Jornada laboral de lunes a sábado (domingos deshabilitados).
        </Text>
      ) : null}

      <View style={styles.footer}>
        {!(disableSundays && isSundayISO(todayISO)) ? (
          <AppButton
            title="Hoy"
            variant="outline"
            compact
            onPress={() => {
              onSelect(todayISO);
              onClose();
            }}
            style={styles.footerBtn}
          />
        ) : null}
        <AppButton
          title="Cerrar"
          variant="ghost"
          compact
          onPress={onClose}
          style={styles.footerBtn}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 77, 50, 0.42)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  card: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: COLORS.white,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    ...SHADOWS.card,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.darkGreen,
  },
  monthBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.lightGreen,
    borderRadius: RADII.md,
    paddingVertical: 8,
    paddingHorizontal: 10,
    marginBottom: SPACING.md,
  },
  navBtn: {
    padding: 4,
  },
  monthTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.darkGreen,
  },
  weekHeaderRow: {
    flexDirection: 'row',
    marginBottom: 6,
  },
  weekHeaderText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  sundayHeaderText: {
    color: COLORS.softRed,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCellWrapper: {
    width: '14.2857%',
    alignItems: 'center',
    marginVertical: 3,
  },
  dayCell: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  todayCell: {
    borderWidth: 1.5,
    borderColor: COLORS.primaryGreen,
  },
  selectedCell: {
    backgroundColor: COLORS.primaryGreen,
  },
  disabledCell: {
    opacity: 0.35,
  },
  dayText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  selectedDayText: {
    color: COLORS.white,
    fontWeight: '700',
  },
  disabledDayText: {
    color: COLORS.textMuted,
  },
  note: {
    fontSize: 12,
    color: COLORS.textMuted,
    textAlign: 'center',
    marginTop: SPACING.sm,
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: SPACING.sm,
    marginTop: SPACING.md,
  },
  footerBtn: {
    minWidth: 90,
  },
});
