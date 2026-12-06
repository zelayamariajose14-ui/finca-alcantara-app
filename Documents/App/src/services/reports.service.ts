import { DEFAULT_PRICE_PER_POUND } from '../constants/farm';
import {
  AttendanceRecord,
  DashboardMetrics,
  ProductionRecord,
  ReportDayState,
  WeeklyReportData,
  WeeklyWorkerDayCell,
  WeeklyWorkerReportRow,
  WorkDayKey,
} from '../types/models';
import {
  getMondayOfWeekISO,
  getSaturdayOfWeekISO,
  getTodayISO,
  getWeekDaysMondayToSaturday,
  getWorkDayKeyFromDateISO,
} from '../utils/date';
import { getReportStateLabel, round2 } from '../utils/format';
import { getAttendanceByDateRange } from './attendance.service';
import { getProductionByDateRange } from './production.service';
import { listWorkers } from './workers.service';

export async function getDashboardMetrics(ownerId: string): Promise<DashboardMetrics> {
  const todayISO = getTodayISO();
  const weekStartISO = getMondayOfWeekISO(todayISO);
  const weekEndISO = getSaturdayOfWeekISO(weekStartISO);
  const todayDayKey = getWorkDayKeyFromDateISO(todayISO);

  const [workers, todayAttendance, weekProduction] = await Promise.all([
    listWorkers(ownerId, { includeDeleted: false }),
    getAttendanceByDateRange(ownerId, todayISO, todayISO),
    getProductionByDateRange(ownerId, weekStartISO, weekEndISO),
  ]);

  const activeWorkers = workers.filter((w) => w.active);
  const scheduledToday = todayDayKey
    ? activeWorkers.filter((w) => w.work_days.includes(todayDayKey))
    : [];

  const presentTodayCount = todayAttendance.filter((a) => a.status === 'presente').length;
  const absentTodayCount = todayAttendance.filter((a) => a.status === 'ausente').length;

  const weeklyPounds = round2(weekProduction.reduce((acc, item) => acc + item.pounds, 0));
  const weeklyPayments = round2(
    weekProduction.reduce((acc, item) => acc + item.total_payment, 0)
  );

  return {
    activeWorkersCount: activeWorkers.length,
    presentTodayCount,
    absentTodayCount,
    scheduledTodayCount: scheduledToday.length,
    weeklyPounds,
    weeklyPayments,
    todayISO,
    weekStartISO,
    weekEndISO,
  };
}

export async function getWeeklyReport(
  ownerId: string,
  referenceDateISO: string,
  pricePerPound = DEFAULT_PRICE_PER_POUND
): Promise<WeeklyReportData> {
  const weekStartISO = getMondayOfWeekISO(referenceDateISO);
  const weekEndISO = getSaturdayOfWeekISO(weekStartISO);
  const weekDays = getWeekDaysMondayToSaturday(weekStartISO);

  const [allWorkers, attendanceList, productionList] = await Promise.all([
    listWorkers(ownerId, { includeDeleted: true }),
    getAttendanceByDateRange(ownerId, weekStartISO, weekEndISO),
    getProductionByDateRange(ownerId, weekStartISO, weekEndISO),
  ]);

  const workerIdsWithHistory = new Set<string>([
    ...attendanceList.map((a) => a.worker_id),
    ...productionList.map((p) => p.worker_id),
  ]);

  // Mostrar trabajadores activos (no eliminados) y también trabajadores inactivos/eliminados que tengan historial en esta semana
  const relevantWorkers = allWorkers.filter(
    (w) => (w.deleted_at === null && w.active) || workerIdsWithHistory.has(w.id)
  );

  const attendanceMap = new Map<string, AttendanceRecord>();
  for (const att of attendanceList) {
    attendanceMap.set(`${att.worker_id}_${att.work_date}`, att);
  }

  const productionByWorker = new Map<string, ProductionRecord[]>();
  for (const prod of productionList) {
    const arr = productionByWorker.get(prod.worker_id) ?? [];
    arr.push(prod);
    productionByWorker.set(prod.worker_id, arr);
  }

  const workerNameMap = new Map<string, string>(
    allWorkers.map((w) => [w.id, w.full_name])
  );

  const rows: WeeklyWorkerReportRow[] = relevantWorkers.map((worker) => {
    const days = {} as Record<WorkDayKey, WeeklyWorkerDayCell>;
    let presentCount = 0;
    let absentCount = 0;

    for (const dayInfo of weekDays) {
      const att = attendanceMap.get(`${worker.id}_${dayInfo.dateISO}`);
      let state: ReportDayState;

      if (att) {
        state = att.status;
        if (att.status === 'presente') presentCount += 1;
        if (att.status === 'ausente') absentCount += 1;
      } else if (worker.work_days.includes(dayInfo.key)) {
        state = 'sin_registro';
      } else {
        state = 'no_programado';
      }

      days[dayInfo.key] = {
        dayKey: dayInfo.key,
        dateISO: dayInfo.dateISO,
        state,
        observations: att?.observations ?? null,
      };
    }

    const workerProd = productionByWorker.get(worker.id) ?? [];
    const totalPounds = round2(workerProd.reduce((sum, p) => sum + p.pounds, 0));
    const totalPayment = round2(workerProd.reduce((sum, p) => sum + p.total_payment, 0));

    return {
      workerId: worker.id,
      workerName: worker.full_name,
      active: worker.active && worker.deleted_at === null,
      days,
      presentCount,
      absentCount,
      totalPounds,
      totalPayment,
    };
  });

  const attendanceDetails = attendanceList
    .map((att) => ({
      workerName: workerNameMap.get(att.worker_id) ?? 'Trabajador',
      workDate: att.work_date,
      status: getReportStateLabel(att.status),
      observations: att.observations ?? '',
    }))
    .sort((a, b) => a.workDate.localeCompare(b.workDate) || a.workerName.localeCompare(b.workerName));

  const productionDetails = productionList
    .map((prod) => ({
      workerName: prod.worker?.full_name ?? workerNameMap.get(prod.worker_id) ?? 'Trabajador',
      workDate: prod.work_date,
      pounds: round2(prod.pounds),
      pricePerPound: round2(prod.price_per_pound),
      totalPayment: round2(prod.total_payment),
      observations: prod.observations ?? '',
    }))
    .sort((a, b) => a.workDate.localeCompare(b.workDate) || a.workerName.localeCompare(b.workerName));

  const totalPresent = rows.reduce((sum, r) => sum + r.presentCount, 0);
  const totalAbsent = rows.reduce((sum, r) => sum + r.absentCount, 0);
  const totalPounds = round2(rows.reduce((sum, r) => sum + r.totalPounds, 0));
  const totalPayment = round2(rows.reduce((sum, r) => sum + r.totalPayment, 0));

  return {
    weekStartISO,
    weekEndISO,
    pricePerPound,
    rows,
    attendanceDetails,
    productionDetails,
    summary: {
      totalWorkers: rows.length,
      totalPresent,
      totalAbsent,
      totalPounds,
      pricePerPound,
      totalPayment,
    },
  };
}
