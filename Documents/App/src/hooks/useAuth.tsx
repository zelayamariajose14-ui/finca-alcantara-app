import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Session, User } from '@supabase/supabase-js';
import { DEFAULT_PRICE_PER_POUND } from '../constants/farm';
import {
  getOrCreateProfile,
  signOutOwner,
  updateProfilePriceSettings,
} from '../services/auth.service';
import { isSupabaseConfigured, supabase } from '../services/supabase';
import { Profile } from '../types/models';
import { translateAppError } from '../utils/validation';

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  loading: boolean;
  profileError: string | null;
  pricePerPound: number;
  refreshProfile: () => Promise<void>;
  updatePriceConfig: (updates: {
    allow_price_override?: boolean;
    price_per_pound?: number;
    farm_name?: string;
  }) => Promise<Profile>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);

  const loadProfileForSession = useCallback(async (activeSession: Session | null) => {
    if (!activeSession?.user || !isSupabaseConfigured) {
      setProfile(null);
      setProfileError(null);
      return;
    }

    try {
      setProfileError(null);
      const userProfile = await getOrCreateProfile(
        activeSession.user.id,
        activeSession.user.email ?? ''
      );
      setProfile(userProfile);
    } catch (err) {
      setProfileError(
        translateAppError(err, 'No se pudo cargar el perfil del propietario.')
      );
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    async function init() {
      if (!isSupabaseConfigured) {
        if (mounted) {
          setSession(null);
          setProfile(null);
          setLoading(false);
        }
        return;
      }

      try {
        const { data } = await supabase.auth.getSession();
        if (!mounted) return;
        setSession(data.session ?? null);
        await loadProfileForSession(data.session ?? null);
      } catch (err) {
        if (mounted) {
          setProfileError(translateAppError(err, 'Error al verificar la sesión guardada.'));
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    init();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      loadProfileForSession(nextSession);
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadProfileForSession]);

  const refreshProfile = useCallback(async () => {
    await loadProfileForSession(session);
  }, [loadProfileForSession, session]);

  const updatePriceConfig = useCallback(
    async (updates: {
      allow_price_override?: boolean;
      price_per_pound?: number;
      farm_name?: string;
    }) => {
      if (!session?.user) {
        throw new Error('Debes iniciar sesión para actualizar la configuración.');
      }
      const updated = await updateProfilePriceSettings(session.user.id, updates);
      setProfile(updated);
      return updated;
    },
    [session]
  );

  const logout = useCallback(async () => {
    await signOutOwner();
    setSession(null);
    setProfile(null);
  }, []);

  const pricePerPound = profile?.price_per_pound ?? DEFAULT_PRICE_PER_POUND;

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        profile,
        loading,
        profileError,
        pricePerPound,
        refreshProfile,
        updatePriceConfig,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe utilizarse dentro de AuthProvider.');
  }
  return ctx;
}
