import { DEFAULT_PRICE_PER_POUND } from '../constants/farm';
import { ProductionRecord } from '../types/models';
import { round2 } from '../utils/format';
import { assertSupabaseConfigured, supabase } from './supabase';

function mapProductionRow(row: Record<string, unknown>): ProductionRecord {
  const workerRaw = row.worker as
    | { id: string; full_name: string; active: boolean }
    | { id: string; full_name: string; active: boolean }[]
    | null
    | undefined;
  const worker = Array.isArray(workerRaw) ? (workerRaw[0] ?? null) : (workerRaw ?? null);

  return {
    id: String(row.id),
    owner_id: String(row.owner_id),
    worker_id: String(row.worker_id),
    work_date: String(row.work_date),
    pounds: Number(row.pounds ?? 0),
    price_per_pound: Number(row.price_per_pound ?? DEFAULT_PRICE_PER_POUND),
    total_payment: Number(row.total_payment ?? 0),
    observations: row.observations ? String(row.observations) : null,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
    worker,
  };
}

export async function getProductionByDateRange(
  ownerId: string,
  startDate: string,
  endDate: string
): Promise<ProductionRecord[]> {
  assertSupabaseConfigured();

  const { data, error } = await supabase
    .from('production')
    .select('*, worker:workers(id, full_name, active)')
    .eq('owner_id', ownerId)
    .gte('work_date', startDate)
    .lte('work_date', endDate)
    .order('work_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []).map((row) => mapProductionRow(row as Record<string, unknown>));
}

export async function getProductionByWorker(
  ownerId: string,
  workerId: string
): Promise<ProductionRecord[]> {
  assertSupabaseConfigured();

  const { data, error } = await supabase
    .from('production')
    .select('*, worker:workers(id, full_name, active)')
    .eq('owner_id', ownerId)
    .eq('worker_id', workerId)
    .order('work_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (error) throw error;
  return (data ?? []).map((row) => mapProductionRow(row as Record<string, unknown>));
}

export async function getRecentProduction(
  ownerId: string,
  limit = 40
): Promise<ProductionRecord[]> {
  assertSupabaseConfigured();

  const { data, error } = await supabase
    .from('production')
    .select('*, worker:workers(id, full_name, active)')
    .eq('owner_id', ownerId)
    .order('work_date', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return (data ?? []).map((row) => mapProductionRow(row as Record<string, unknown>));
}

export async function createProduction(params: {
  ownerId: string;
  workerId: string;
  workDate: string;
  pounds: number;
  pricePerPound?: number;
  observations?: string | null;
}): Promise<ProductionRecord> {
  assertSupabaseConfigured();

  const price = params.pricePerPound ?? DEFAULT_PRICE_PER_POUND;
  const total = round2(params.pounds * price);

  const { data, error } = await supabase
    .from('production')
    .insert({
      owner_id: params.ownerId,
      worker_id: params.workerId,
      work_date: params.workDate,
      pounds: round2(params.pounds),
      price_per_pound: round2(price),
      total_payment: total,
      observations: params.observations?.trim() || null,
    })
    .select('*, worker:workers(id, full_name, active)')
    .single();

  if (error) throw error;
  return mapProductionRow(data as Record<string, unknown>);
}

export async function updateProduction(
  ownerId: string,
  productionId: string,
  params: {
    workerId: string;
    workDate: string;
    pounds: number;
    pricePerPound?: number;
    observations?: string | null;
  }
): Promise<ProductionRecord> {
  assertSupabaseConfigured();

  const price = params.pricePerPound ?? DEFAULT_PRICE_PER_POUND;
  const total = round2(params.pounds * price);

  const { data, error } = await supabase
    .from('production')
    .update({
      worker_id: params.workerId,
      work_date: params.workDate,
      pounds: round2(params.pounds),
      price_per_pound: round2(price),
      total_payment: total,
      observations: params.observations?.trim() || null,
    })
    .eq('id', productionId)
    .eq('owner_id', ownerId)
    .select('*, worker:workers(id, full_name, active)')
    .single();

  if (error) throw error;
  return mapProductionRow(data as Record<string, unknown>);
}

export async function deleteProduction(ownerId: string, productionId: string): Promise<void> {
  assertSupabaseConfigured();

  const { error } = await supabase
    .from('production')
    .delete()
    .eq('id', productionId)
    .eq('owner_id', ownerId);

  if (error) throw error;
}
