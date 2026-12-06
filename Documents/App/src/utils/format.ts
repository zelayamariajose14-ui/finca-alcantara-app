import { CURRENCY_SYMBOL, WORK_DAYS } from '../constants/farm';
import { ReportDayState, WorkDayKey } from '../types/models';

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${CURRENCY_SYMBOL} ${safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatPounds(pounds: number): string {
  const safe = Number.isFinite(pounds) ? pounds : 0;
  return `${safe.toLocaleString('en-US', {
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })} lb`;
}

export function formatNumber2(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return safe.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatWorkDaysShort(days: WorkDayKey[]): string {
  const ordered = WORK_DAYS.filter((d) => days.includes(d.key)).map((d) => d.shortLabel);
  if (ordered.length === 6) return 'Lun a Sáb';
  return ordered.join(', ');
}

export function getReportStateLabel(state: ReportDayState): string {
  switch (state) {
    case 'presente':
      return 'Presente';
    case 'ausente':
      return 'Ausente';
    case 'sin_registro':
      return 'Sin registro';
    case 'no_programado':
      return 'Día no programado';
  }
}

export function getReportStateShort(state: ReportDayState): string {
  switch (state) {
    case 'presente':
      return 'P';
    case 'ausente':
      return 'A';
    case 'sin_registro':
      return 'S/R';
    case 'no_programado':
      return 'N/P';
  }
}
