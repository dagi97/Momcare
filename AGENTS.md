# MomCare

Next.js App Router application using React, TypeScript, and Tailwind CSS v4. Preserve the existing visual design when modifying the UI.

## Project structure

- `src/app/layout.tsx` - Root HTML layout, global stylesheet import, and metadata.
- `src/app/globals.css` - Global styles, Tailwind import, and design system.
- `src/app/page.tsx` - Landing page at `/` (renders `MomCareLanding`).
- `src/app/care/[stage]/[section]/page.tsx` - Caregiver routes such as `/care/pregnancy/today` and `/care/postpartum/baby-care`.
- `src/app/provider/[providerType]/[section]/page.tsx` - Healthcare professional and business-owner workspace routes.
- `src/app/admin/[section]/page.tsx` - Admin workspace routes.
- `src/app/auth/[[...slug]]/` - Login, signup, and password-recovery routes; admins have no public signup.
- `src/components/landing/` - Landing page (`landing-page.tsx`) and its router wrapper (`momcare-landing.tsx`).
- `src/components/care/` - Caregiver workspace pages and shared care UI (`ui.tsx`).
- `src/components/provider/provider-workspace.tsx` - Provider dashboard sections and interactions.
- `src/components/admin/` - Admin workspace shell and dashboard.
- `src/components/auth/momcare-auth.tsx` - Login, account selection, and tailored registration steps.
- `src/components/guide/` - Guided onboarding/guide feature components.
- `src/components/shared/momcare-ui.tsx` - Shared primitives (`Icon`, `Logo`, `Pill`).
- `src/components/ui/` - Reusable UI components (shadcn-style primitives, calendars, pickers, `app-1` dashboard).
- `src/components/workspace-shell.tsx` - Shared workspace shell used by provider and admin routes.
- `src/lib/app-routes.ts` - Shared route labels, slugs, and URL builder.
- `src/lib/momcare/` - Domain types, seed data, and store logic.
- `src/lib/mocks/` - Centralized mock data (`provider.ts`, `app1.ts`).
- `src/lib/api/client.ts` - Typed fetch wrapper for the backend; honors `NEXT_PUBLIC_API_URL` (see `.env.example`).
- `src/assets/` - Local photography and illustration assets.
- `package.json` - Next development, production build/start, and formatting scripts.
- `next.config.ts` - Next.js configuration; `@/*` aliases `src/*` through `tsconfig.json`.

## Commands

- `npm run dev` - Start Next.js on port 8443.
- `npm run build` - Create a production build.
- `npm run start` - Serve the production build.
- `npx tsc --noEmit` - Typecheck without emitting.

## Styling and components

Tailwind CSS v4 is imported by `src/app/globals.css` and compiled through `@tailwindcss/postcss`. Keep the existing custom design styles in that file and preserve their appearance. Prefer reusable, typed components in `src/components/`; interactive components using hooks or browser APIs must be client components.

## Theme

Design tokens live in the `@theme` block of `src/app/globals.css`:

- **Font**: Manrope (Google Fonts import at top of `globals.css`) for both `--font-sans` and `--font-display`.
- **Palette**: soft pink/cream background (`#FDF4F8`), deep plum foreground (`#3A1430`), berry primary (`#DB2777`), pink secondary (`#FCE7F3`), blue accent (`#2563EB`), muted mauve text (`#96708C`), pink-tinted borders (`#FBCFE8`).
- **Body background**: fixed radial/linear gradient wash defined in the `@layer base` `body` rule.
- **Component classes**: custom classes like `.panel`, `.metric-card`, `.eyebrow`, `.section-head`, `.nav-item`, `.nav-active` are defined in `@layer components` — reuse them instead of duplicating styles.
- When adding UI, use the semantic tokens (`bg-primary`, `text-foreground`, `border-border`, etc.) or the existing custom classes rather than hardcoding new colors.

## Code quality

- Use TypeScript for React components and application code.
- Keep JSX tags closed and types explicit where needed.
- Export reusable components as default exports unless a named export is more appropriate.
- Keep mock/demo data in `src/lib/mocks/` or `src/lib/momcare/` rather than inline in components.
- Backend calls go through `src/lib/api/client.ts`; the app currently runs on local mock/localStorage data when `NEXT_PUBLIC_API_URL` is unset.
