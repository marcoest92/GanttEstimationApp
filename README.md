# Estimaciones

Herramienta de estimación de proyectos con Gantt interactivo.

**Stack:** React 19, TypeScript, Vite, Tailwind CSS v4, Supabase JS v2.

## Requisitos

- Node.js 20+
- Proyecto en [Supabase](https://supabase.com) con esquema y RLS configurados
- Proveedor Google habilitado en Supabase Auth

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

En Supabase → **Authentication → URL Configuration**, añade la URL de desarrollo en **Redirect URLs** (por ejemplo `http://localhost:5173`).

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

La app usa **Google OAuth** vía Supabase Auth. No hay registro manual con email/password.

## Estructura principal

```
src/
  components/   # UI, Gantt, paneles, layout
  context/      # AuthContext
  hooks/        # useProject, useProjectMembers, …
  lib/          # Supabase client, fechas, geometría Gantt
  pages/        # Login
```
