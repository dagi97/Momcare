"use client";

import { useEffect, useState, type ChangeEvent, type CSSProperties, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Auth, AuthView } from "../ui/auth-form-1";
import { getDb, updateDb, uid, hashPassword, setSessionUserId } from "@/lib/momcare/store";
import { seedDemoMother } from "@/lib/momcare/demo";
import { dueDateFromLmp, estimatedLmp, todayIso } from "@/lib/momcare/dates";
import { getMotherJourney } from "@/lib/momcare/stage";
import type { JourneySituation, PregnancyOutcomeType } from "@/lib/momcare/types";
import DateCalendar from "@/components/ui/date-calendar";

export type AuthMode = "login" | "signup" | "forgot-password" | "reset-password";
export type SignupAccount = "mother" | "service-provider" | "healthcare-professional" | "business-owner";

type MomCareAuthProps = {
  mode: AuthMode;
  accountType?: SignupAccount;
};

type Draft = Record<string, string>;

const accountOptions: { type: SignupAccount; title: string; description: string; detail: string }[] = [
  { type: "mother", title: "Mother / caregiver", description: "A private care space for pregnancy and postpartum.", detail: "Personal care timeline · baby notes · trusted guidance" },
  { type: "service-provider", title: "Service provider", description: "Doctors, clinics, and maternal & infant care services.", detail: "Credential or business review required before publishing" },
  { type: "healthcare-professional", title: "Healthcare professional", description: "Apply to share your professional services with families.", detail: "Credential review required before publishing" },
  { type: "business-owner", title: "Business owner", description: "List a maternal or infant-related service.", detail: "Business approval required before publishing" },
];

const stepLabels: Record<SignupAccount, string[]> = {
  mother: ["Your details", "Your situation", "Privacy & consent"],
  "service-provider": ["Your details", "Service profile"],
  "healthcare-professional": ["Your details", "Professional profile"],
  "business-owner": ["Owner details", "Business profile"],
};

function Field({
  label,
  name,
  value,
  onChange,
  type = "text",
  placeholder,
  autoComplete,
  required = true,
  min,
  max,
  minLength,
}: {
  label: string;
  name: string;
  value?: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
  min?: string;
  max?: string;
  minLength?: number;
}) {
  return (
    <label className="mc-auth-field">
      <span>{label}</span>
      <input
        name={name}
        type={type}
        value={value ?? ""}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        min={min}
        max={max}
        minLength={minLength}
      />
    </label>
  );
}

function CalendarField({
  label,
  value,
  onPick,
  minDate,
  maxDate,
  hint,
}: {
  label: string;
  value?: string;
  onPick: (iso: string) => void;
  minDate?: string;
  maxDate?: string;
  hint?: string;
}) {
  const [open, setOpen] = useState(false);
  const display = value
    ? new Date(`${value}T00:00:00`).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" })
    : "Choose a date";
  return (
    <div className="mc-auth-field">
      <span>{label}</span>
      <button type="button" className="mc-calendar-toggle" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="mc-calendar-toggle-left">
          <CalendarIcon />
          <span>{display}</span>
        </span>
        <small>{open ? "Hide" : "Pick"}</small>
      </button>
      {open && (
        <DateCalendar
          selectedDates={value ? [value] : []}
          onSelectDate={(iso) => {
            onPick(iso);
            setOpen(false);
          }}
          minDate={minDate}
          maxDate={maxDate}
          accent="var(--mc-forest, #B94F78)"
          weekStartsOn={1}
          className="mt-2"
        />
      )}
      {hint && <small className="mc-field-hint">{hint}</small>}
    </div>
  );
}

function CalendarIcon() {
  return (
    <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "0 0 auto", color: "var(--mc-forest, #B94F78)" }}>
      <rect x="3" y="5" width="18" height="16" rx="3" />
      <path d="M16 3v4M8 3v4M3 10h18" />
    </svg>
  );
}

function SelectField({
  label,
  name,
  value,
  onChange,
  children,
}: {
  label: string;
  name: string;
  value?: string;
  onChange: (event: ChangeEvent<HTMLSelectElement>) => void;
  children: ReactNode;
}) {
  return (
    <label className="mc-auth-field">
      <span>{label}</span>
      <select name={name} value={value ?? ""} onChange={onChange} required>
        {children}
      </select>
    </label>
  );
}

function AccountIcon({ type }: { type: SignupAccount }) {
  const common = { viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.7, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  if (type === "mother") {
    return <svg {...common} width="22" height="22"><path d="M12 20.5C7 16.5 3.5 13.2 3.5 9.3 3.5 6.4 5.7 4.5 8.2 4.5c1.5 0 2.9.8 3.8 2 .9-1.2 2.3-2 3.8-2 2.5 0 4.7 1.9 4.7 4.8 0 3.9-3.5 7.2-8.5 11.2Z"/></svg>;
  }
  if (type === "healthcare-professional") {
    return <svg {...common} width="22" height="22"><path d="M9 3h6v5h5v6h-5v5H9v-5H4V8h5V3Z"/><circle cx="12" cy="11" r="2.2"/></svg>;
  }
  return <svg {...common} width="22" height="22"><path d="M4 9.5 5.5 4h13L20 9.5"/><path d="M4 9.5h16V20H4V9.5Z"/><path d="M9.5 20v-5.5h5V20"/></svg>;
}

function ArrowIcon() {
  return <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7"/><path d="M8 7h9v9"/></svg>;
}

function ShieldIcon() {
  return <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "0 0 auto", marginTop: "1px" }}><path d="M12 3 5 5.8v5.4c0 4.3 2.9 7.6 7 9.3 4.1-1.7 7-5 7-9.3V5.8L12 3Z"/><path d="m9 11.5 2.2 2.2L15.5 9"/></svg>;
}

function AccountChooser() {
  return (
    <div className="mc-account-options">
      <div className="mc-account-grid">
        {accountOptions.map((option, index) => (
          <Link className="mc-account-option" href={`/auth/signup/${option.type}`} key={option.type} style={{ "--account-order": index } as CSSProperties}>
            <span className="mc-account-icon" aria-hidden="true"><AccountIcon type={option.type} /></span>
            <span className="mc-account-copy">
              <b>{option.title}</b>
              <small>{option.description}</small>
              <i>{option.detail}</i>
            </span>
            <span className="mc-account-arrow" aria-hidden="true"><ArrowIcon /></span>
          </Link>
        ))}
      </div>
      <p className="mc-admin-note"><ShieldIcon /> Administrator accounts are created internally and can’t be registered here.</p>
      <p className="mc-auth-switch">Already have an account? <Link href="/auth/login">Sign in</Link></p>
    </div>
  );
}

function ReviewNotice({ accountType, draft, onRestart }: { accountType: SignupAccount; draft: Draft; onRestart: () => void }) {
  const [verificationChannel, setVerificationChannel] = useState<"email" | "phone">("email");
  const [verificationNotice, setVerificationNotice] = useState("");
  const isMother = accountType === "mother";
  const isServiceProvider = accountType === "service-provider";
  const title = isMother ? "One more step: verify your contact" : isServiceProvider ? "Service provider application ready" : accountType === "healthcare-professional" ? "Application ready for review" : "Business application ready";
  const description = isMother
    ? "MomCare will verify your email or phone before opening your personal care dashboard."
    : isServiceProvider
      ? "Your service listing stays pending until an administrator reviews your credentials or business details."
      : accountType === "healthcare-professional"
        ? "Professional access stays pending until an administrator reviews your credentials and documents."
        : "Business access stays pending until an administrator reviews the business details and documents.";

  return (
    <div className="mc-review-state" role="status">
      <span className="mc-review-icon" aria-hidden="true">{isMother ? "✓" : "◷"}</span>
      <p className="mc-auth-eyebrow">{isMother ? "Contact verification" : "Application status · pending"}</p>
      <h2>{title}</h2>
      <p>{description}</p>
      {isMother && <>
        <fieldset className="mc-verify-choices">
          <legend>Where should a verification code be sent?</legend>
          <label><input type="radio" name="verificationChannel" checked={verificationChannel === "email"} onChange={() => setVerificationChannel("email")} /><span>Email</span><b>{draft.email || "Not provided"}</b></label>
          <label><input type="radio" name="verificationChannel" checked={verificationChannel === "phone"} onChange={() => setVerificationChannel("phone")} /><span>Phone</span><b>{draft.phone || "Not provided"}</b></label>
        </fieldset>
        <button className="mc-auth-secondary mc-verify-button" type="button" onClick={() => setVerificationNotice(`${verificationChannel === "email" ? "Email" : "SMS"} verification isn’t connected yet. No code was sent.`)}>Request verification code</button>
        {verificationNotice && <p className="mc-auth-notice" role="status">{verificationNotice}</p>}
      </>}
      {!isMother && <p className="mc-pending-tag">Pending administrator approval</p>}
      <div className="mc-prototype-note"><b>Prototype notice</b><span>Authentication, contact verification, document upload, and administrator review aren’t connected to a backend yet. This preview does not create an account or transmit personal information.</span></div>
      <button className="mc-auth-secondary" type="button" onClick={onRestart}>Back to MomCare</button>
    </div>
  );
}

export default function MomCareAuth({ mode, accountType }: MomCareAuthProps) {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState<Draft>({ maternalStage: "pregnant", language: "English" });
  const [notice, setNotice] = useState("");
  const [complete, setComplete] = useState(false);
  const [leaving, setLeaving] = useState(false);

  // Auth routes share one mounted component — reset wizard state when the route changes.
  useEffect(() => {
    setStep(1);
    setDraft({ maternalStage: "pregnant", language: "English" });
    setNotice("");
    setComplete(false);
    setLeaving(false);
  }, [mode, accountType]);

  // Unified role routes — every login path resolves through these.
  const roleRoutes = {
    mother: "/care/pregnancy/today",
    provider: "/provider/professional/overview",
    admin: "/admin/overview",
  } as const;

  // Navigate right away — the card stays visible until the new page swaps in.
  function leaveThen(path: string) {
    if (leaving) return;
    setLeaving(true);
    router.push(path);
  }

  // If the user arrived via a MomCare Together invite link, return them to it.
  function postAuthTarget(fallback: string): string {
    try {
      const pending = sessionStorage.getItem("mc-pending-invite");
      if (pending) return `/invite/${pending}`;
    } catch { /* ignore */ }
    return fallback;
  }

  // Real sign-in for the shadcn Auth card: returns the destination route.
  async function authSignIn(data: { email: string; password: string }) {
    const email = data.email.trim().toLowerCase();
    const db = getDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user) throw new Error("No account found for that email. Try signing up first.");
    const hash = await hashPassword(data.password);
    if (hash !== user.passwordHash) throw new Error("Incorrect password. Please try again.");
    setSessionUserId(user.id);
    const journey = getMotherJourney(db, user.id);
    const stage = journey.primaryStage === "pregnancy" ? "pregnancy" : journey.primaryStage === "infant" ? "postpartum" : journey.primaryStage === "postpartum" ? "postpartum" : "loss";
    return postAuthTarget(`/care/${stage}/today`);
  }

  const updateDraft = (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = event.currentTarget;
    setDraft((current) => ({ ...current, [name]: value }));
    setNotice("");
  };

  const pickDraftDate = (name: string) => (iso: string) => {
    setDraft((current) => ({ ...current, [name]: iso }));
    setNotice("");
  };

  const signupSteps = accountType ? stepLabels[accountType] : [];
  const totalSteps = signupSteps.length;
  const isLogin = mode === "login";
  const isPasswordRecovery = mode === "forgot-password" || mode === "reset-password";
  const isAccountChooser = !isLogin && !isPasswordRecovery && !accountType;
  const title = isLogin ? "Welcome back" : isPasswordRecovery ? mode === "forgot-password" ? "Forgot your password?" : "Choose a new password" : accountType ? accountOptions.find((option) => option.type === accountType)?.title ?? "Create your account" : "Choose your account";
  const subtitle = isLogin
    ? "Sign in to your private MomCare space."
    : mode === "forgot-password"
      ? "Enter your email and we’ll help you get back to your care space."
      : mode === "reset-password"
        ? "Set a new password for your MomCare account."
        : accountType ? "A few thoughtful steps, tailored to your role." : "Choose the account that best fits your care journey.";

  async function submitLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPasswordRecovery) {
      setNotice(mode === "forgot-password"
        ? "Password reset isn’t available yet. Connect an email service to send reset links."
        : "Password reset isn’t available yet. Connect an authentication provider before accepting new passwords.");
      return;
    }
    const email = (draft.email ?? "").trim().toLowerCase();
    const password = draft.password ?? "";
    const db = getDb();
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      setNotice("No account found for that email. Try signing up first.");
      return;
    }
    const hash = await hashPassword(password);
    if (hash !== user.passwordHash) {
      setNotice("Incorrect password. Please try again.");
      return;
    }
    setSessionUserId(user.id);
    const journey = getMotherJourney(db, user.id);
    const stage = journey.primaryStage === "pregnancy" ? "pregnancy" : journey.primaryStage === "infant" ? "postpartum" : journey.primaryStage === "postpartum" ? "postpartum" : "loss";
    leaveThen(postAuthTarget(`/care/${stage}/today`));
  }

  async function submitSignupStep(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!accountType) return;

    if (step === 1 && draft.password !== draft.confirmPassword) {
      setNotice("Please make sure both password fields match.");
      return;
    }

    if (step < totalSteps) {
      setStep((current) => current + 1);
      setNotice("");
      return;
    }

    if (accountType === "mother") {
      await registerMother();
      return;
    }

    setDraft((current) => ({ ...current, password: "", confirmPassword: "" }));
    setComplete(true);
  }

  async function registerMother() {
    const email = (draft.email ?? "").trim().toLowerCase();
    const db = getDb();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      setNotice("An account with this email already exists. Try signing in instead.");
      return;
    }
    const situation = (draft.situation ?? "pregnant") as JourneySituation;
    const passwordHash = await hashPassword(draft.password ?? "");
    const userId = uid();
    const now = new Date().toISOString();
    const today = todayIso();

    updateDb((d) => {
      d.users.push({
        id: userId,
        fullName: draft.name ?? "",
        email,
        passwordHash,
        createdAt: now,
        consent: [
          { id: uid(), userId, scope: "terms", granted: true, grantedAt: now, version: "1.0" },
          { id: uid(), userId, scope: "privacy", granted: true, grantedAt: now, version: "1.0" },
          { id: uid(), userId, scope: "health_data", granted: true, grantedAt: now, version: "1.0" },
          { id: uid(), userId, scope: "ai_companion", granted: true, grantedAt: now, version: "1.0" },
        ],
        notificationPrefs: { appointments: true, wellbeingCheckIns: true, infantReminders: true, vaccinationReminders: true, informational: true },
        privacyPrefs: { shareAnonymousUsage: false, aiMayUseJournal: false },
      });
      d.motherProfiles.push({ userId, displayName: draft.name ?? "", situation, onboardedAt: now });

      if (situation === "pregnant") {
        const dueDate = draft.dueDate || dueDateFromLmp(draft.lmpDate || today);
        const lmp = draft.lmpDate || estimatedLmp(dueDate);
        const pregnancyId = uid();
        d.pregnancies.push({ id: pregnancyId, userId, lmpDate: lmp, dueDate, startDate: draft.pregnancyStartDate || undefined, babyGender: (draft.babyGender as "female" | "male" | "unknown") || "unknown", status: "active", createdAt: now });
        d.appointments.push({ id: uid(), userId, pregnancyId, title: "Antenatal check-up", date: addDaysSafe(dueDate, -28), facility: "", notes: "", status: "upcoming", createdAt: now });
      } else if (situation === "delivered") {
        const outcomeType = (draft.outcomeType ?? "live_birth") as PregnancyOutcomeType;
        const deliveryDate = draft.deliveryDate || today;
        const pregnancyId = uid();
        const outcomeId = uid();
        d.pregnancies.push({ id: pregnancyId, userId, dueDate: deliveryDate, status: "ended", outcomeId, createdAt: now });
        const infantIds: string[] = [];
        if (outcomeType === "live_birth" && draft.babyName) {
          const infantId = uid();
          infantIds.push(infantId);
          d.infants.push({ id: infantId, userId, pregnancyId, outcomeId, name: draft.babyName, dateOfBirth: deliveryDate, gender: draft.babyGender || undefined, createdAt: now });
        }
        d.outcomes.push({ id: outcomeId, pregnancyId, userId, type: outcomeType, deliveryDate, infantIds, recordedAt: now });
        d.postpartumProfiles.push({ id: uid(), userId, pregnancyId, outcomeId, deliveryDate, pathway: outcomeType === "live_birth" ? "live_birth" : outcomeType === "stillbirth" ? "stillbirth" : "loss", createdAt: now });
      } else {
        // Pregnancy loss pathway — sensitive, minimal data.
        const lossDate = draft.lossDate || today;
        const pregnancyId = uid();
        const outcomeId = uid();
        d.pregnancies.push({ id: pregnancyId, userId, dueDate: lossDate, status: "ended", outcomeId, createdAt: now });
        d.outcomes.push({ id: outcomeId, pregnancyId, userId, type: "miscarriage", lossDate, infantIds: [], recordedAt: now });
      }
    });

    setSessionUserId(userId);
    const target = situation === "pregnant" ? "/care/pregnancy/today" : situation === "delivered" ? "/care/postpartum/today" : "/care/loss/today";
    leaveThen(postAuthTarget(target));
  }

  function addDaysSafe(iso: string, days: number): string {
    const d = new Date(`${iso}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + days);
    return d.toISOString().slice(0, 10);
  }

  function signupFields() {
    if (!accountType) return null;

    if (accountType === "mother" && step === 2) {
      const situation = draft.situation ?? "pregnant";
      return (
        <>
          <fieldset className="mc-situation-picker">
            <legend>Which best describes your situation right now?</legend>
            {([
              ["pregnant", "I am currently pregnant", "Track your pregnancy week by week"],
              ["delivered", "I have already delivered", "Postpartum recovery and baby care"],
              ["loss", "I have experienced pregnancy loss", "Gentle support and recovery information"],
            ] as const).map(([value, label, hint]) => (
              <label key={value} className={situation === value ? "is-selected" : ""}>
                <input type="radio" name="situation" value={value} checked={situation === value} onChange={updateDraft} />
                <span><b>{label}</b><small>{hint}</small></span>
              </label>
            ))}
          </fieldset>

          {situation === "pregnant" && (
            <>
              <CalendarField label="Last menstrual period (LMP)" value={draft.lmpDate} maxDate={todayIso()} onPick={pickDraftDate("lmpDate")} />
              <CalendarField label="Estimated due date (if known)" value={draft.dueDate} onPick={pickDraftDate("dueDate")} />
              <SelectField label="Do you know your baby’s gender?" name="babyGender" value={draft.babyGender ?? "unknown"} onChange={updateDraft}>
                <option value="unknown">Not sure yet</option>
                <option value="female">Girl</option>
                <option value="male">Boy</option>
              </SelectField>
              <p className="mc-field-hint">MomCare calculates your gestational age from these dates. You can update them later.</p>
            </>
          )}

          {situation === "delivered" && (
            <>
              <CalendarField label="Delivery date" value={draft.deliveryDate} maxDate={todayIso()} onPick={pickDraftDate("deliveryDate")} />
              <SelectField label="Pregnancy outcome" name="outcomeType" value={draft.outcomeType ?? "live_birth"} onChange={updateDraft}>
                <option value="live_birth">Live birth</option>
                <option value="stillbirth">Stillbirth</option>
                <option value="miscarriage">Miscarriage or other pregnancy loss</option>
              </SelectField>
              {(draft.outcomeType ?? "live_birth") === "live_birth" && (
                <>
                  <Field label="Baby’s name (optional)" name="babyName" placeholder="e.g. Hana" value={draft.babyName} onChange={updateDraft} />
                  <SelectField label="Baby’s gender" name="babyGender" value={draft.babyGender ?? ""} onChange={updateDraft}>
                    <option value="">Prefer not to say</option>
                    <option value="female">Girl</option>
                    <option value="male">Boy</option>
                  </SelectField>
                </>
              )}
              <p className="mc-field-hint">Your records are kept private. You can add more details later.</p>
            </>
          )}

          {situation === "loss" && (
            <>
              <CalendarField label="Date of loss (optional)" value={draft.lossDate} maxDate={todayIso()} onPick={pickDraftDate("lossDate")} />
              <p className="mc-field-hint">You don’t need to share details about your experience. MomCare will show gentle support and recovery information.</p>
            </>
          )}
        </>
      );
    }

    if (accountType === "mother" && step === 3) {
      return (
        <>
          <div className="mc-consent-panel">
            <h3>Your privacy matters</h3>
            <p>MomCare collects the information you enter to personalize your care space — pregnancy dates, health logs, journal entries, and baby records.</p>
            <ul>
              <li>Your records are private and only visible to you.</li>
              <li>The AI companion uses only approved educational sources — never your private journal or logs.</li>
              <li>You can update or delete your information at any time in Settings.</li>
              <li>This demo stores data locally in your browser; a secure backend will replace it.</li>
            </ul>
          </div>
          <SelectField label="Preferred language" name="language" value={draft.language} onChange={updateDraft}>
            <option>English</option>
            <option>Amharic</option>
          </SelectField>
          <label className="mc-auth-check">
            <input type="checkbox" name="consent" required />
            <span>I agree to MomCare’s terms of use and privacy policy, and I consent to the collection of my health-related information for my care.</span>
          </label>
        </>
      );
    }

    if (accountType === "service-provider" && step === 2) {
      const kind = draft.providerKind ?? "professional";
      return (
        <>
          <SelectField label="I am applying as" name="providerKind" value={kind} onChange={updateDraft}>
            <option value="professional">Healthcare professional</option>
            <option value="business">Business or service</option>
          </SelectField>
          {kind === "professional" ? (
            <>
              <div className="mc-auth-fields-two">
                <Field label="Professional title" name="title" placeholder="e.g. Midwife" value={draft.title} onChange={updateDraft} />
                <Field label="Specialization" name="specialization" placeholder="e.g. Maternal health" value={draft.specialization} onChange={updateDraft} />
              </div>
              <Field label="Medical license / registration number" name="licenseNumber" placeholder="Enter your registration number" value={draft.licenseNumber} onChange={updateDraft} />
              <Field label="Workplace or facility" name="facility" placeholder="Healthcare facility name" value={draft.facility} onChange={updateDraft} />
              <label className="mc-auth-field"><span>Supporting professional document</span><input type="file" name="professionalDocument" accept=".pdf,.png,.jpg,.jpeg" required /><small>PDF or image · preview only, not uploaded</small></label>
            </>
          ) : (
            <>
              <div className="mc-auth-fields-two">
                <SelectField label="Service category" name="businessCategory" value={draft.businessCategory} onChange={updateDraft}>
                  <option value="">Choose a category</option>
                  <option>Maternal healthcare</option>
                  <option>Infant care</option>
                  <option>Parenting support</option>
                  <option>Nutrition</option>
                  <option>Other family service</option>
                </SelectField>
                <Field label="Service location" name="businessLocation" placeholder="City or neighborhood" value={draft.businessLocation} onChange={updateDraft} />
              </div>
              <label className="mc-auth-field"><span>Service description</span><textarea name="businessDescription" value={draft.businessDescription ?? ""} onChange={(event) => { const { value } = event.currentTarget; setDraft((current) => ({ ...current, businessDescription: value })); setNotice(""); }} placeholder="Describe the service you provide" required rows={3} /></label>
              <label className="mc-auth-field"><span>Supporting business document</span><input type="file" name="businessDocument" accept=".pdf,.png,.jpg,.jpeg" required /><small>PDF or image · preview only, not uploaded</small></label>
            </>
          )}
        </>
      );
    }

    if (accountType === "healthcare-professional" && step === 2) {
      return (
        <>
          <div className="mc-auth-fields-two">
            <Field label="Professional title" name="title" placeholder="e.g. Midwife" value={draft.title} onChange={updateDraft} />
            <Field label="Specialization" name="specialization" placeholder="e.g. Maternal health" value={draft.specialization} onChange={updateDraft} />
          </div>
          <Field label="Medical license / registration number" name="licenseNumber" placeholder="Enter your registration number" value={draft.licenseNumber} onChange={updateDraft} />
          <Field label="Workplace or facility" name="facility" placeholder="Healthcare facility name" value={draft.facility} onChange={updateDraft} />
          <label className="mc-auth-field"><span>Supporting professional document</span><input type="file" name="professionalDocument" accept=".pdf,.png,.jpg,.jpeg" required /><small>PDF or image · preview only, not uploaded</small></label>
        </>
      );
    }

    if (accountType === "business-owner" && step === 2) {
      return (
        <>
          <div className="mc-auth-fields-two">
            <SelectField label="Business category" name="businessCategory" value={draft.businessCategory} onChange={updateDraft}>
              <option value="">Choose a category</option>
              <option>Maternal healthcare</option>
              <option>Infant care</option>
              <option>Parenting support</option>
              <option>Nutrition</option>
              <option>Other family service</option>
            </SelectField>
            <Field label="Business location" name="businessLocation" placeholder="City or neighborhood" value={draft.businessLocation} onChange={updateDraft} />
          </div>
          <label className="mc-auth-field"><span>Business description</span><textarea name="businessDescription" value={draft.businessDescription ?? ""} onChange={(event) => { const { value } = event.currentTarget; setDraft((current) => ({ ...current, businessDescription: value })); setNotice(""); }} placeholder="Describe the service you provide" required rows={3} /></label>
          <label className="mc-auth-field"><span>Supporting business document</span><input type="file" name="businessDocument" accept=".pdf,.png,.jpg,.jpeg" required /><small>PDF or image · preview only, not uploaded</small></label>
        </>
      );
    }

    return (
      <>
        {accountType === "business-owner" && <Field label="Business name" name="businessName" placeholder="Your business name" value={draft.businessName} onChange={updateDraft} />}
        <Field label={accountType === "business-owner" ? "Owner’s full name" : "Full name"} name="name" autoComplete="name" placeholder="Your full name" value={draft.name} onChange={updateDraft} />
        <div className="mc-auth-fields-two">
          <Field label="Email address" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={draft.email} onChange={updateDraft} />
          <Field label="Phone number" name="phone" type="tel" autoComplete="tel" placeholder="+251 …" value={draft.phone} onChange={updateDraft} />
        </div>
        <div className="mc-auth-fields-two">
          <Field label="Password" name="password" type="password" autoComplete="new-password" placeholder="At least 8 characters" minLength={8} value={draft.password} onChange={updateDraft} />
          <Field label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password" placeholder="Repeat password" minLength={8} value={draft.confirmPassword} onChange={updateDraft} />
        </div>
      </>
    );
  }

  function content() {
    if (complete && accountType) {
      return <ReviewNotice accountType={accountType} draft={draft} onRestart={() => router.push("/")} />;
    }

    if (!isLogin && !isPasswordRecovery && !accountType) return <AccountChooser />;

    if (isPasswordRecovery) {
      return (
        <form className="mc-auth-form" onSubmit={submitLogin}>
          {mode === "forgot-password" ? (
            <Field label="Email address" name="email" type="email" autoComplete="email" placeholder="you@example.com" value={draft.email} onChange={updateDraft} />
          ) : (
            <>
              <Field label="New password" name="password" type="password" autoComplete="new-password" placeholder="At least 8 characters" minLength={8} value={draft.password} onChange={updateDraft} />
              <Field label="Confirm new password" name="confirmPassword" type="password" autoComplete="new-password" placeholder="Repeat new password" minLength={8} value={draft.confirmPassword} onChange={updateDraft} />
            </>
          )}
          {notice && <p className="mc-auth-notice" role="status">{notice}</p>}
          <button className="mc-auth-primary" type="submit">{mode === "forgot-password" ? "Send reset link" : "Update password"}<span aria-hidden="true">→</span></button>
          <p className="mc-auth-switch"><Link href="/auth/login" className="mc-back-link">← Back to sign in</Link></p>
        </form>
      );
    }

    return (
      <>
        <div className="mc-step-progress" aria-label={`Step ${step} of ${totalSteps}`}>
          {signupSteps.map((label, index) => <span className={index + 1 <= step ? "is-current" : ""} key={label}><i>{index + 1 < step ? "✓" : index + 1}</i><small>{label}</small></span>)}
        </div>
        <form className="mc-auth-form" onSubmit={submitSignupStep}>
          {signupFields()}
          {notice && <p className="mc-auth-notice" role="alert">{notice}</p>}
          <div className="mc-auth-actions">
            {step > 1 && <button className="mc-auth-secondary" type="button" onClick={() => { setStep((current) => current - 1); setNotice(""); }}>Back</button>}
            <button className="mc-auth-primary" type="submit">{step === totalSteps ? accountType === "mother" ? "Create my care space" : "Submit application" : "Continue"}<span aria-hidden="true">→</span></button>
          </div>
          <p className="mc-auth-switch">Already registered? <Link href="/auth/login">Sign in</Link></p>
        </form>
      </>
    );
  }

  const eyebrow = isLogin ? "Your private care space" : isPasswordRecovery ? "Account recovery" : accountType ? `${accountOptions.find((option) => option.type === accountType)?.title ?? "MomCare"} · step ${step} of ${totalSteps}` : "A space for every care journey";

  return (
    <div className="mc-auth-layout">
      {isLogin || isAccountChooser ? (
        <Auth
          resetKey={`${mode}-${accountType ?? "chooser"}`}
          defaultView={AuthView.ROLE_SELECT}
          onSignIn={authSignIn}
          onSelectRole={isLogin ? () => {} : (role) => `/auth/signup/${role}`}
          signUpHref={isLogin ? "/auth/signup" : undefined}
          onExitStart={() => setLeaving(true)}
          footer={isLogin ? (go) => (
            <div className="mc-dev-shortcuts">
              <span>Dev shortcuts</span>
              <button
                type="button"
                className="mc-dev-link"
                onClick={() => {
                  const userId = seedDemoMother();
                  setSessionUserId(userId);
                  go(roleRoutes.mother);
                }}
              >
                Mother
              </button>
              <button type="button" className="mc-dev-link" onClick={() => go(roleRoutes.provider)}>Provider</button>
              <button type="button" className="mc-dev-link" onClick={() => go(roleRoutes.admin)}>Admin</button>
            </div>
          ) : undefined}
        />
      ) : (
        <div className={`mc-auth-card-in relative w-full overflow-hidden rounded-2xl border border-white/70 bg-card/80 shadow-[0_24px_60px_-15px_rgba(35, 38, 59,0.18)] backdrop-blur-xl transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${leaving ? "pointer-events-none" : ""}`}>
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 to-secondary/5" />
          <div className="relative z-10 p-8">
            <div className="mb-8 text-center">
              <p className="text-[11px] font-semibold tracking-[0.18em] text-primary/70 uppercase">MomCare</p>
              <h1 className="mt-1 text-3xl font-semibold text-foreground">{title}</h1>
              <p className="mt-2 text-sm text-muted-foreground">{subtitle}</p>
            </div>
            {content()}
          </div>
        </div>
      )}
    </div>
  );
}

function SocialMark({ provider }: { provider: "google" | "apple" }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="currentColor">
      {provider === "google" ? (
        <path d="M21.81 12.23c0-.71-.06-1.4-.18-2.07H12v3.92h5.5a4.7 4.7 0 0 1-2.04 3.08v2.56h3.3c1.93-1.78 3.05-4.4 3.05-7.49ZM12 22.2c2.75 0 5.06-.91 6.75-2.48l-3.3-2.56c-.92.62-2.1.98-3.45.98-2.66 0-4.92-1.8-5.73-4.21H2.86v2.64A10.2 10.2 0 0 0 12 22.2ZM6.27 13.93a6.13 6.13 0 0 1 0-3.86V7.43H2.86a10.2 10.2 0 0 0 0 9.14l3.41-2.64ZM12 5.86c1.5 0 2.84.52 3.9 1.52l2.93-2.93A9.81 9.81 0 0 0 12 1.8a10.2 10.2 0 0 0-9.14 5.63l3.41 2.64A6.05 6.05 0 0 1 12 5.86Z" />
      ) : (
        <path d="M17.5 12.62c.02 3.07 2.69 4.1 2.72 4.11-.02.08-.43 1.47-1.41 2.91-.85 1.25-1.73 2.5-3.13 2.52-1.38.03-1.82-.81-3.41-.81-1.58 0-2.08.79-3.39.85-1.35.05-2.39-1.36-3.25-2.6-1.76-2.54-3.1-7.2-1.3-10.33a5.03 5.03 0 0 1 4.26-2.59c1.33-.03 2.59.9 3.4.9.82 0 2.34-1.11 3.95-.94.68.03 2.55.28 3.75 2.04-.1.06-2.24 1.3-2.19 3.94ZM14.89 4.97c.71-.86 1.18-2.05 1.05-3.24-1.02.04-2.25.68-2.98 1.54-.66.76-1.23 1.97-1.08 3.13 1.13.08 2.29-.57 3.01-1.43Z" />
      )}
    </svg>
  );
}
