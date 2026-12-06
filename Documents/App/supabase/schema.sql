-- ============================================================================
-- FINCA ALCÁNTARA – SISTEMA DE GESTIÓN DE FINCA DE CAFÉ
-- Esquema completo de base de datos PostgreSQL / Supabase + RLS
-- ============================================================================
-- Instrucciones:
-- 1. Abre el SQL Editor en tu proyecto de Supabase.
-- 2. Copia y pega todo el contenido de este archivo y ejecútalo (Run).
-- 3. Verifica en Table Editor y Authentication -> Policies que todo se creó.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. FUNCIÓN AUXILIAR PARA TIMESTAMPS Y VALIDACIÓN
-- ============================================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 2. TABLA: profiles (Propietarios de finca vinculados a auth.users)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL,
  farm_name text NOT NULL DEFAULT 'Finca Alcántara',
  price_per_pound numeric(10, 2) NOT NULL DEFAULT 3.00 CHECK (price_per_pound > 0),
  allow_price_override boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- Crear perfil automáticamente cuando se registra un usuario en Supabase Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, farm_name, price_per_pound, allow_price_override)
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    COALESCE(NEW.raw_user_meta_data ->> 'farm_name', 'Finca Alcántara'),
    3.00,
    false
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 3. TABLA: workers (Trabajadores de la finca)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.workers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) >= 2),
  identity_number text,
  phone text,
  hire_date date NOT NULL DEFAULT CURRENT_DATE,
  work_days text[] NOT NULL DEFAULT ARRAY['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado']::text[]
    CHECK (
      cardinality(work_days) >= 1
      AND work_days <@ ARRAY['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado']::text[]
    ),
  active boolean NOT NULL DEFAULT true,
  deleted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_workers_updated_at ON public.workers;
CREATE TRIGGER trg_workers_updated_at
  BEFORE UPDATE ON public.workers
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_workers_owner_active
  ON public.workers (owner_id, active)
  WHERE deleted_at IS NULL;

CREATE INDEX IF NOT EXISTS idx_workers_owner_name
  ON public.workers (owner_id, full_name);

-- ============================================================================
-- 4. TABLA: attendance (Control de asistencia diaria de lunes a sábado)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  worker_id uuid NOT NULL REFERENCES public.workers(id) ON DELETE RESTRICT,
  work_date date NOT NULL,
  status text NOT NULL CHECK (status IN ('presente', 'ausente')),
  observations text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT attendance_worker_date_unique UNIQUE (worker_id, work_date)
);

DROP TRIGGER IF EXISTS trg_attendance_updated_at ON public.attendance;
CREATE TRIGGER trg_attendance_updated_at
  BEFORE UPDATE ON public.attendance
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_attendance_owner_date
  ON public.attendance (owner_id, work_date);

CREATE INDEX IF NOT EXISTS idx_attendance_worker_date
  ON public.attendance (worker_id, work_date);

-- ============================================================================
-- 5. TABLA: production (Registro de libras de café recolectadas y pago)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.production (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  worker_id uuid NOT NULL REFERENCES public.workers(id) ON DELETE RESTRICT,
  work_date date NOT NULL,
  pounds numeric(10, 2) NOT NULL CHECK (pounds > 0),
  price_per_pound numeric(10, 2) NOT NULL DEFAULT 3.00 CHECK (price_per_pound > 0),
  total_payment numeric(12, 2) NOT NULL CHECK (total_payment >= 0),
  observations text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Garantizar consistencia exacta del pago total = libras * precio_por_libra
CREATE OR REPLACE FUNCTION public.compute_production_total()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.total_payment = ROUND(NEW.pounds * NEW.price_per_pound, 2);
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_production_compute_total ON public.production;
CREATE TRIGGER trg_production_compute_total
  BEFORE INSERT OR UPDATE ON public.production
  FOR EACH ROW
  EXECUTE FUNCTION public.compute_production_total();

DROP TRIGGER IF EXISTS trg_production_updated_at ON public.production;
CREATE TRIGGER trg_production_updated_at
  BEFORE UPDATE ON public.production
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE INDEX IF NOT EXISTS idx_production_owner_date
  ON public.production (owner_id, work_date);

CREATE INDEX IF NOT EXISTS idx_production_worker_date
  ON public.production (worker_id, work_date);

-- ============================================================================
-- 6. SEGURIDAD: ROW LEVEL SECURITY (RLS) Y POLÍTICAS POR PROPIETARIO
-- ============================================================================

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.workers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.production ENABLE ROW LEVEL SECURITY;

-- --- Políticas para profiles ---
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- --- Políticas para workers ---
DROP POLICY IF EXISTS "workers_select_own" ON public.workers;
CREATE POLICY "workers_select_own"
  ON public.workers
  FOR SELECT
  TO authenticated
  USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "workers_insert_own" ON public.workers;
CREATE POLICY "workers_insert_own"
  ON public.workers
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "workers_update_own" ON public.workers;
CREATE POLICY "workers_update_own"
  ON public.workers
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "workers_delete_own" ON public.workers;
CREATE POLICY "workers_delete_own"
  ON public.workers
  FOR DELETE
  TO authenticated
  USING (auth.uid() = owner_id);

-- --- Políticas para attendance ---
DROP POLICY IF EXISTS "attendance_select_own" ON public.attendance;
CREATE POLICY "attendance_select_own"
  ON public.attendance
  FOR SELECT
  TO authenticated
  USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "attendance_insert_own" ON public.attendance;
CREATE POLICY "attendance_insert_own"
  ON public.attendance
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = owner_id
    AND EXISTS (
      SELECT 1 FROM public.workers w
      WHERE w.id = worker_id AND w.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "attendance_update_own" ON public.attendance;
CREATE POLICY "attendance_update_own"
  ON public.attendance
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = owner_id)
  WITH CHECK (
    auth.uid() = owner_id
    AND EXISTS (
      SELECT 1 FROM public.workers w
      WHERE w.id = worker_id AND w.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "attendance_delete_own" ON public.attendance;
CREATE POLICY "attendance_delete_own"
  ON public.attendance
  FOR DELETE
  TO authenticated
  USING (auth.uid() = owner_id);

-- --- Políticas para production ---
DROP POLICY IF EXISTS "production_select_own" ON public.production;
CREATE POLICY "production_select_own"
  ON public.production
  FOR SELECT
  TO authenticated
  USING (auth.uid() = owner_id);

DROP POLICY IF EXISTS "production_insert_own" ON public.production;
CREATE POLICY "production_insert_own"
  ON public.production
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = owner_id
    AND EXISTS (
      SELECT 1 FROM public.workers w
      WHERE w.id = worker_id AND w.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "production_update_own" ON public.production;
CREATE POLICY "production_update_own"
  ON public.production
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = owner_id)
  WITH CHECK (
    auth.uid() = owner_id
    AND EXISTS (
      SELECT 1 FROM public.workers w
      WHERE w.id = worker_id AND w.owner_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "production_delete_own" ON public.production;
CREATE POLICY "production_delete_own"
  ON public.production
  FOR DELETE
  TO authenticated
  USING (auth.uid() = owner_id);

-- ============================================================================
-- FIN DEL SCRIPT SQL - FINCA ALCÁNTARA
-- ============================================================================
