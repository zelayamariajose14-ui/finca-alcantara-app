# Finca Alcántara – Gestión de Café

Aplicación móvil profesional desarrollada con **React Native**, **Expo (Expo Router)**, **TypeScript** y **Supabase** para la administración integral de una finca de café.

## Funcionalidades principales

- **Autenticación segura con Supabase Auth + AsyncStorage**: registro con validación estricta, inicio de sesión, recuperación de contraseña y persistencia de sesión.
- **Aislamiento por propietario (RLS)**: cada propietario visualiza y modifica únicamente los datos de su propia finca.
- **Panel Principal (Dashboard)**: resumen diario y semanal en tiempo real y accesos rápidos.
- **Trabajadores**: registro, búsqueda por nombre, filtros de estado, días laborales de lunes a sábado, activación/desactivación y eliminación lógica conservando el historial.
- **Control de Asistencia**: registro diario único de lunes a sábado (Presente / Ausente) con restricción `UNIQUE(worker_id, work_date)` para evitar duplicados.
- **Producción de Café**: registro de libras recolectadas con cálculo automático de pago a tarifa fija inicial de **L. 3.00** por libra (`Pago = Libras × 3`), edición, eliminación e historial por trabajador.
- **Reportes Semanales y Exportación**: resumen de lunes a sábado por trabajador, consulta de semanas anteriores, exportación a **Excel (.xlsx)** con 3 hojas (`RESUMEN SEMANAL`, `ASISTENCIA`, `PRODUCCIÓN Y PAGOS`) y exportación a **PDF**.
- **Configuración**: consulta de correo del propietario, cambio seguro de contraseña, autorización controlada del precio por libra y cierre de sesión.

---

## Cómo conectar Supabase

1. Crea un proyecto en [Supabase](https://supabase.com/).
2. En tu proyecto de Supabase, ve a **SQL Editor -> New query**.
3. Copia todo el contenido de [`supabase/schema.sql`](supabase/schema.sql) y presiona **Run**.
   - Esto crea las tablas `profiles`, `workers`, `attendance` y `production`, sus restricciones (`UNIQUE(worker_id, work_date)`), índices, triggers automáticos y políticas **Row Level Security (RLS)**.
4. En Supabase, ve a **Project Settings -> API** y copia:
   - **Project URL** (`EXPO_PUBLIC_SUPABASE_URL`)
   - **anon / publishable key** (`EXPO_PUBLIC_SUPABASE_ANON_KEY`)
   > ⚠️ **Seguridad**: Nunca coloques la clave `service_role` en la aplicación móvil.
5. En la raíz del proyecto, copia `.env.example` a `.env` y completa tus credenciales:

```env
EXPO_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=tu-clave-publica-anon-key
```

---

## Cómo ejecutar en Android con Expo Go

1. Instala dependencias (si clonaste el proyecto):
   ```bash
   npm install
   ```
2. Inicia el servidor de desarrollo de Expo:
   ```bash
   npx expo start
   ```
3. Abre **Expo Go** en tu teléfono Android y escanea el código QR mostrado en la terminal.

## Comandos de verificación

```bash
npx tsc --noEmit
npx expo lint
```
