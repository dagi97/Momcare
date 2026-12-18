# MomCare

Next.js App Router application using React, TypeScript, and Tailwind CSS v4. Preserve the existing visual design when modifying the UI.

## Project structure

- `src/app/layout.tsx` - Root HTML layout, global stylesheet import, and metadata.
- `src/app/page.tsx` - Landing page at `/`.
- `src/app/care/[stage]/[section]/page.tsx` - Caregiver routes such as `/care/pregnancy/today` and `/care/postpartum/baby-care`.
- `src/app/provider/[providerType]/[section]/page.tsx` - Healthcare professional and business-owner workspace routes.
- `src/app/admin/[section]/page.tsx` - Admin workspace routes.
- `src/app/login/page.tsx` and `src/app/signup/` - Public login and role-specific registration routes; admins have no public signup.
- `src/components/momcare-app.tsx` - Shared interactive workspace shell and page content, driven by route props.
- `src/components/auth/momcare-auth.tsx` - Login, account selection, and tailored registration steps.
- `src/components/provider/provider-workspace.tsx` - Shared provider dashboard sections and interactions.
- `src/lib/app-routes.ts` - Shared route labels, slugs, and URL builder.
- `src/components/ui/` - Reusable UI components, including the wordmark-card hero and glass-auth surface.
- `src/assets/` - Local photography and illustration assets.
- `src/index.css` - Global styles, Tailwind import, and design system.
- `package.json` - Next development, production build/start, and formatting scripts.
- `next.config.ts` - Next.js configuration; `@/*` aliases `src/*` through `tsconfig.json`.

## Commands

- `npm run dev` - Start Next.js on port 8443.
- `npm run build` - Create a production build.
- `npm run start` - Serve the production build.

## Styling and components

Tailwind CSS v4 is imported by `src/index.css` and compiled through `@tailwindcss/postcss`. Keep the existing custom design styles in that file and preserve their appearance. Prefer reusable, typed components in `src/components/`; interactive components using hooks or browser APIs must be client components.

## Code quality

- Use TypeScript for React components and application code.
- Keep JSX tags closed and types explicit where needed.
- Export reusable components as default exports unless a named export is more appropriate.
