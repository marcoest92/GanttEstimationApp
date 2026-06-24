# Estimaciones

Herramienta de estimación de proyectos con Gantt interactivo.

**Stack:** React 19, TypeScript, Vite, Tailwind CSS v4, Supabase JS v2.

## Requisitos

- Node.js 20+
- Proyecto en [Supabase](https://supabase.com) con esquema y RLS configurados
- Email/password habilitado en Supabase Auth

## Configuración local

```bash
npm install
cp .env.example .env.local
```

Edita `.env.local` con tus credenciales de Supabase:

```env
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_ANON_KEY=tu-anon-key
```

En Supabase → **Authentication → Providers**, activa **Email** y desactiva la confirmación por correo si quieres acceso inmediato sin verificar email.

## Scripts

| Comando | Descripción |
|---------|-------------|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción |
| `npm run preview` | Vista previa del build |
| `npm run lint` | ESLint |

## Base de datos

El esquema inicial está en `supabase/schema.sql`. Ejecútalo en el SQL Editor de Supabase y ajusta las políticas RLS según tu modelo de autenticación (owner, `project_members`, `profiles`).

## Autenticación

La app usa **email y contraseña** vía Supabase Auth. Un solo formulario: si el usuario existe inicia sesión; si no, se crea la cuenta automáticamente.

## Estructura principal

```
src/
  components/   # UI, Gantt, paneles, layout
  context/      # AuthContext
  hooks/        # useProject, useProjectMembers, …
  lib/          # Supabase client, fechas, geometría Gantt
  pages/        # Login
```
