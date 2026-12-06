import { Worker, WorkerInput } from '../types/models';
import { assertSupabaseConfigured, supabase } from './supabase';

export async function listWorkers(
  ownerId: string,
  options?: { includeDeleted?: boolean }
): Promise<Worker[]> {
  assertSupabaseConfigured();

  let query = supabase
    .from('workers')
    .select('*')
    .eq('owner_id', ownerId)
    .order('active', { ascending: false })
    .order('full_name', { ascending: true });

  if (!options?.includeDeleted) {
    query = query.is('deleted_at', null);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []) as Worker[];
}

export async function createWorker(ownerId: string, input: WorkerInput): Promise<Worker> {
  assertSupabaseConfigured();

  const { data, error } = await supabase
    .from('workers')
    .insert({
      owner_id: ownerId,
      full_name: input.full_name.trim(),
      identity_number: input.identity_number?.trim() || null,
      phone: input.phone?.trim() || null,
      hire_date: input.hire_date,
      work_days: input.work_days,
      active: input.active ?? true,
    })
    .select('*')
    .single();

  if (error) throw error;
  return data as Worker;
}

export async function updateWorker(
  ownerId: string,
  workerId: string,
  input: Partial<WorkerInput>
): Promise<Worker> {
  assertSupabaseConfigured();

  const payload: Record<string, unknown> = {};
  if (input.full_name !== undefined) payload.full_name = input.full_name.trim();
  if (input.identity_number !== undefined) {
    payload.identity_number = input.identity_number.trim() || null;
  }
  if (input.phone !== undefined) payload.phone = input.phone.trim() || null;
  if (input.hire_date !== undefined) payload.hire_date = input.hire_date;
  if (input.work_days !== undefined) payload.work_days = input.work_days;
  if (input.active !== undefined) payload.active = input.active;

  const { data, error } = await supabase
    .from('workers')
    .update(payload)
    .eq('id', workerId)
    .eq('owner_id', ownerId)
    .select('*')
    .single();

  if (error) throw error;
  return data as Worker;
}

export async function toggleWorkerActive(
  ownerId: string,
  workerId: string,
  active: boolean
): Promise<Worker> {
  return updateWorker(ownerId, workerId, { active });
}

export async function softDeleteWorker(ownerId: string, workerId: string): Promise<void> {
  assertSupabaseConfigured();

  const { error } = await supabase
    .from('workers')
    .update({
      active: false,
      deleted_at: new Date().toISOString(),
    })
    .eq('id', workerId)
    .eq('owner_id', ownerId);

  if (error) throw error;
}
