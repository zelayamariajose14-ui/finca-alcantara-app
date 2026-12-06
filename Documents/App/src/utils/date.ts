import { WORK_DAYS } from '../constants/farm';
import { WorkDayKey } from '../types/models';

const MONTH_NAMES_SHORT = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

const DAY_NAMES_FULL = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
];

export function formatDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateISO(dateISO: string): Date {
  const parts = dateISO.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return new Date();
  }
  const [year, month, day] = parts;
  return new Date(year, month - 1, day);
}

export function getTodayISO(): string {
  return formatDateISO(new Date());
}

export function addDaysISO(dateISO: string, days: number): string {
  const d = parseDateISO(dateISO);
  d.setDate(d.getDate() + days);
  return formatDateISO(d);
}

export function getMondayOfWeekISO(referenceISO: string): string {
  const date = parseDateISO(referenceISO);
  const day = date.getDay(); // 0=Dom, 1=Lun, ..., 6=Sab
  const diffToMonday = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diffToMonday);
  return formatDateISO(date);
}

export function getSaturdayOfWeekISO(mondayISO: string): string {
  return addDaysISO(mondayISO, 5);
}

export function addWeeksToMondayISO(mondayISO: string, weeksDelta: number): string {
  return addDaysISO(mondayISO, weeksDelta * 7);
}

export interface WeekDayInfo {
  key: WorkDayKey;
  label: string;
  shortLabel: string;
  dateISO: string;
}

export function getWeekDaysMondayToSaturday(mondayISO: string): WeekDayInfo[] {
  const normalizedMonday = getMondayOfWeekISO(mondayISO);
  return WORK_DAYS.map((day, index) => ({
    key: day.key,
    label: day.label,
    shortLabel: day.shortLabel,
    dateISO: addDaysISO(normalizedMonday, index),
  }));
}

export function getWorkDayKeyFromDateISO(dateISO: string): WorkDayKey | null {
  const dayIndex = parseDateISO(dateISO).getDay();
  const found = WORK_DAYS.find((d) => d.jsDayIndex === dayIndex);
  return found ? found.key : null;
}

export function isSundayISO(dateISO: string): boolean {
  return parseDateISO(dateISO).getDay() === 0;
}

export function getDayNameFull(dateISO: string): string {
  const dayIndex = parseDateISO(dateISO).getDay();
  return DAY_NAMES_FULL[dayIndex] ?? '';
}

export function formatDisplayDate(dateISO: string): string {
  const d = parseDateISO(dateISO);
  const dayName = DAY_NAMES_FULL[d.getDay()] ?? '';
  const dayNum = String(d.getDate()).padStart(2, '0');
  const monthName = MONTH_NAMES_SHORT[d.getMonth()] ?? '';
  const year = d.getFullYear();
  return `${dayName}, ${dayNum} ${monthName} ${year}`;
}

export function formatShortDate(dateISO: string): string {
  const d = parseDateISO(dateISO);
  const dayNum = String(d.getDate()).padStart(2, '0');
  const monthName = MONTH_NAMES_SHORT[d.getMonth()] ?? '';
  return `${dayNum} ${monthName}`;
}

export function formatNumericDate(dateISO: string): string {
  const d = parseDateISO(dateISO);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

export function getCalendarDaysGrid(year: number, monthIndex: number): (string | null)[] {
  const firstDay = new Date(year, monthIndex, 1);
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  // Monday-first grid (0 = Lun ... 6 = Dom)
  const jsDay = firstDay.getDay();
  const offset = jsDay === 0 ? 6 : jsDay - 1;

  const cells: (string | null)[] = [];
  for (let i = 0; i < offset; i++) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(formatDateISO(new Date(year, monthIndex, day)));
  }
  return cells;
}

export const SPANISH_MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];
