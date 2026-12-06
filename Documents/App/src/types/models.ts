export type WorkDayKey =
  | 'lunes'
  | 'martes'
  | 'miercoles'
  | 'jueves'
  | 'viernes'
  | 'sabado';

export type AttendanceStatus = 'presente' | 'ausente';

export type ReportDayState =
  | 'presente'
  | 'ausente'
  | 'sin_registro'
  | 'no_programado';

export interface Profile {
  id: string;
  email: string;
  farm_name: string;
  price_per_pound: number;
  allow_price_override: boolean;
  created_at: string;
  updated_at: string;
}

export interface Worker {
  id: string;
  owner_id: string;
  full_name: string;
  identity_number: string | null;
  phone: string | null;
  hire_date: string;
  work_days: WorkDayKey[];
  active: boolean;
  deleted_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AttendanceRecord {
  id: string;
  owner_id: string;
  worker_id: string;
  work_date: string;
  status: AttendanceStatus;
  observations: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProductionRecord {
  id: string;
  owner_id: string;
  worker_id: string;
  work_date: string;
  pounds: number;
  price_per_pound: number;
  total_payment: number;
  observations: string | null;
  created_at: string;
  updated_at: string;
  worker?: Pick<Worker, 'id' | 'full_name' | 'active'> | null;
}

export interface WorkerInput {
  full_name: string;
  identity_number?: string;
  phone?: string;
  hire_date: string;
  work_days: WorkDayKey[];
  active?: boolean;
}

export interface DashboardMetrics {
  activeWorkersCount: number;
  presentTodayCount: number;
  absentTodayCount: number;
  scheduledTodayCount: number;
  weeklyPounds: number;
  weeklyPayments: number;
  todayISO: string;
  weekStartISO: string;
  weekEndISO: string;
}

export interface WeeklyWorkerDayCell {
  dayKey: WorkDayKey;
  dateISO: string;
  state: ReportDayState;
  observations: string | null;
}

export interface WeeklyWorkerReportRow {
  workerId: string;
  workerName: string;
  active: boolean;
  days: Record<WorkDayKey, WeeklyWorkerDayCell>;
  presentCount: number;
  absentCount: number;
  totalPounds: number;
  totalPayment: number;
}

export interface WeeklyReportData {
  weekStartISO: string;
  weekEndISO: string;
  pricePerPound: number;
  rows: WeeklyWorkerReportRow[];
  attendanceDetails: {
    workerName: string;
    workDate: string;
    status: string;
    observations: string;
  }[];
  productionDetails: {
    workerName: string;
    workDate: string;
    pounds: number;
    pricePerPound: number;
    totalPayment: number;
    observations: string;
  }[];
  summary: {
    totalWorkers: number;
    totalPresent: number;
    totalAbsent: number;
    totalPounds: number;
    pricePerPound: number;
    totalPayment: number;
  };
}
