import { WorkDayKey } from '../types/models';

export const DEFAULT_PRICE_PER_POUND = 3.0;
export const CURRENCY_SYMBOL = 'L.';
export const DEFAULT_FARM_NAME = 'Finca Alcántara';

export interface WorkDayOption {
  key: WorkDayKey;
  label: string;
  shortLabel: string;
  jsDayIndex: number; // 1 = Lunes ... 6 = Sábado
}

export const WORK_DAYS: WorkDayOption[] = [
  { key: 'lunes', label: 'Lunes', shortLabel: 'Lun', jsDayIndex: 1 },
  { key: 'martes', label: 'Martes', shortLabel: 'Mar', jsDayIndex: 2 },
  { key: 'miercoles', label: 'Miércoles', shortLabel: 'Mié', jsDayIndex: 3 },
  { key: 'jueves', label: 'Jueves', shortLabel: 'Jue', jsDayIndex: 4 },
  { key: 'viernes', label: 'Viernes', shortLabel: 'Vie', jsDayIndex: 5 },
  { key: 'sabado', label: 'Sábado', shortLabel: 'Sáb', jsDayIndex: 6 },
];

export const ALL_WORK_DAY_KEYS: WorkDayKey[] = WORK_DAYS.map((d) => d.key);

export const APP_INFO = {
  name: 'Finca Alcántara – Gestión de Café',
  shortName: 'Finca Alcántara',
  version: '1.0.0',
  description:
    'Sistema móvil integral para la administración de fincas de café: control de trabajadores, asistencia de lunes a sábado, producción por libra y reportes semanales.',
};
