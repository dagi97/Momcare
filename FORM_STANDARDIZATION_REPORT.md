# Form standardization status

The migration is partial. The production build and TypeScript checks pass. Application-wide completion has not been established.

## Inventory

The frontend contains 29 literal form elements across the source files. This count includes the shared authentication form wrapper and excludes controls that have no form element. It is a source count, not a count of every rendered form instance.

- 25 literal form elements are in updated flows.
- The existing shared authentication form wrapper in `src/components/ui/auth-form-1.tsx` already uses React Hook Form and Zod for sign-in, sign-up and password recovery.
- The two forms in `src/components/auth/momcare-auth.tsx` and the invitation form in `src/components/care/partner-family-panel.tsx` remain unmigrated.
- Other controls still use local state, including some administrator search/filter controls, consent settings and inline actions. A complete inventory of rendered custom controls and their validation remains outstanding.

## Changes

Care record forms, pregnancy and birth entry, booking requests, cancellation, provider proposals, services and profile, availability, directory and appointment filters, baby-theme and notification preferences, partner milestone entry and the shared prompt composer now use React Hook Form and Zod in the updated paths.

The new validation files define 30 named form schemas, including filter schemas. The shared care UI now provides React Hook Form-backed draft handling and accessible error summaries. Existing custom date, select and voice controls continue to use the shared change adapter.

## Verification

- `node --experimental-strip-types --test tests/form-schemas.test.mjs` passed five tests. Node 22 reported its experimental type-stripping warning.
- `npx tsc --noEmit --incremental false` passed.
- `npm run build` passed.
- No lint or test script was configured in package.json. The schema tests were run directly.

## Remaining work

The authentication and invitation forms, remaining local-state controls, and administrator workflows still need standardization. Field-specific error associations and touched-state handling for custom controls need further work. Browser interaction, voice transcription, API failure, and end-to-end submission behavior were not verified. The tests cover schemas only.

## Files changed

- `src/components/care/appointments-page.tsx`
- `src/components/care/booking-modal.tsx`
- `src/components/care/checkins-page.tsx`
- `src/components/care/diaper-page.tsx`
- `src/components/care/facilities-directory-page.tsx`
- `src/components/care/facilities-page.tsx`
- `src/components/care/feeding-page.tsx`
- `src/components/care/growth-page.tsx`
- `src/components/care/health-logs-page.tsx`
- `src/components/care/infant-profile-page.tsx`
- `src/components/care/journal-page.tsx`
- `src/components/care/journeys-page.tsx`
- `src/components/care/loss-support-page.tsx`
- `src/components/care/milestones-page.tsx`
- `src/components/care/my-bookings-page.tsx`
- `src/components/care/profile-page.tsx`
- `src/components/care/providers-page.tsx`
- `src/components/care/selfcare-page.tsx`
- `src/components/care/settings-page.tsx`
- `src/components/care/sleep-page.tsx`
- `src/components/care/support-directory-page.tsx`
- `src/components/care/ui.tsx`
- `src/components/care/vaccination-page.tsx`
- `src/components/partner/partner-workspace.tsx`
- `src/components/provider/provider-workspace.tsx`
- `src/components/ui/prompt-composer.tsx`
- `src/lib/validations/care.schema.ts`
- `src/lib/validations/composer.schema.ts`
- `tests/form-schemas.test.mjs`
- `FORM_STANDARDIZATION_REPORT.md`
