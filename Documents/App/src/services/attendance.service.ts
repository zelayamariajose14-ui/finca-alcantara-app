import { AttendanceRecord, AttendanceStatus } from '../types/models';
import { assertSupabaseConfigured, supabase } from './supabase';

export async function getAttendanceByDate(
  ownerId: string,
  workDate: string
): Promise<AttendanceRecord[]> {
  assertSupabaseConfigured();

  const { data, error } = await supabase
    .from('attendance')
    .select('*')
    .eq('owner_id', ownerId)
    .eq('work_date', workDate)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return (data ?? []) as AttendanceRecord[];
}

export async function getAttendanceByDateRange(
  ownerId: string,
  startDate: string,
  endDate: string
): Promise<AttendanceRecord[]> {
  assertSupabaseConfigured();

  const { data, error } = await supabase
    .from('attendance')
    .select('*')
    .eq('owner_id', ownerId)
    .gte('work_date', startDate)
    .lte('work_date', endDate)
    .order('work_date', { ascending: true });

  if (error) throw error;
  return (data ?? []) as AttendanceRecord[];
}

export async function saveAttendance(params: {
  ownerId: string;
  workerId: string;
  workDate: string;
  status: AttendanceStatus;
  observations?: string | null;
}): Promise<AttendanceRecord> {
  assertSupabaseConfigured();

  const { data, error } = await supabase
    .from('attendance')
    .upsert(
      {
        owner_id: params.ownerId,
        worker_id: params.workerId,
        work_date: params.workDate,
        status: params.status,
        observations: params.observations?.trim() || null,
      },
      {
        onConflict: 'worker_id,work_date',
      }
    )
    .select('*')
    .single();

  if (error) throw error;
  return data as AttendanceRecord;
}

export async function deleteAttendance(ownerId: string, attendanceId: string): Promise<void> {
  assertSupabaseConfigured();

  const { error } = await supabase
    .from('attendance')
    .delete()
    .eq('id', attendanceId)
    .eq('owner_id', ownerId);

  if (error) throw error;
}
