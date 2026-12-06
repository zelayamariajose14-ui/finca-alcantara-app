import { DEFAULT_FARM_NAME, DEFAULT_PRICE_PER_POUND } from '../constants/farm';
import { Profile } from '../types/models';
import { assertSupabaseConfigured, supabase } from './supabase';

export async function signUpOwner(email: string, password: string) {
  assertSupabaseConfigured();
  const cleanEmail = email.trim().toLowerCase();

  const { data, error } = await supabase.auth.signUp({
    email: cleanEmail,
    password,
    options: {
      data: {
        farm_name: DEFAULT_FARM_NAME,
      },
    },
  });

  if (error) throw error;
  return data;
}

export async function signInOwner(email: string, password: string) {
  assertSupabaseConfigured();
  const cleanEmail = email.trim().toLowerCase();

  const { data, error } = await supabase.auth.signInWithPassword({
    email: cleanEmail,
    password,
  });

  if (error) throw error;
  return data;
}

export async function sendPasswordResetEmail(email: string) {
  assertSupabaseConfigured();
  const cleanEmail = email.trim().toLowerCase();

  const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail);
  if (error) throw error;
}

export async function updateOwnerPassword(newPassword: string) {
  assertSupabaseConfigured();
  const { error } = await supabase.auth.updateUser({
    password: newPassword,
  });
  if (error) throw error;
}

export async function signOutOwner() {
  assertSupabaseConfigured();
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getOrCreateProfile(userId: string, email: string): Promise<Profile> {
  assertSupabaseConfigured();

  const { data: existing, error: selectError } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (selectError) throw selectError;

  if (existing) {
    return {
      ...existing,
      price_per_pound: Number(existing.price_per_pound ?? DEFAULT_PRICE_PER_POUND),
    } as Profile;
  }

  const { data: created, error: insertError } = await supabase
    .from('profiles')
    .insert({
      id: userId,
      email: email.trim().toLowerCase(),
      farm_name: DEFAULT_FARM_NAME,
      price_per_pound: DEFAULT_PRICE_PER_POUND,
      allow_price_override: false,
    })
    .select('*')
    .single();

  if (insertError) throw insertError;

  return {
    ...created,
    price_per_pound: Number(created.price_per_pound ?? DEFAULT_PRICE_PER_POUND),
  } as Profile;
}

export async function updateProfilePriceSettings(
  userId: string,
  updates: {
    allow_price_override?: boolean;
    price_per_pound?: number;
    farm_name?: string;
  }
): Promise<Profile> {
  assertSupabaseConfigured();

  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select('*')
    .single();

  if (error) throw error;

  return {
    ...data,
    price_per_pound: Number(data.price_per_pound ?? DEFAULT_PRICE_PER_POUND),
  } as Profile;
}
