"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { babyThemeSchema, notificationPreferenceSchema } from "@/lib/validations/care.schema";
import { updateDb, resetDb, setSessionUserId } from "@/lib/momcare/store";
import { useUser, Panel, Button, Notice, ConfirmButton } from "./ui";
import PartnerFamilyPanel from "./partner-family-panel";
import { resolveMotherTheme } from "@/lib/momcare/theme";
import { useRouter } from "next/navigation";

type BabyGender = z.infer<typeof babyThemeSchema>["gender"];

function BabyThemeSelect({ value, label, ariaLabel, pregnancy = false, onSave }: {
  value: BabyGender; label: string; ariaLabel: string; pregnancy?: boolean; onSave: (value: BabyGender) => void;
}) {
  const form = useForm<z.infer<typeof babyThemeSchema>>({
    resolver: zodResolver(babyThemeSchema), defaultValues: { gender: value },
  });
  const { reset } = form;
  useEffect(() => { reset({ gender: value }); }, [reset, value]);
  return (
    <label className="mc-toggle-row">
      <span>{label}</span>
      <select
        className="mc-theme-select" aria-label={ariaLabel} value={form.watch("gender")}
        onChange={(event) => {
          form.setValue("gender", event.target.value as BabyGender, { shouldDirty: true, shouldTouch: true });
          void form.handleSubmit(({ gender }) => { onSave(gender); form.reset({ gender }); })();
        }}
      >
        <option value={pregnancy ? "unknown" : ""}>{pregnancy ? "Not sure yet" : "Prefer not to say"}</option>
        <option value="female">Girl</option>
        <option value="male">Boy</option>
      </select>
    </label>
  );
}

function NotificationToggle({ enabled, label, onSave }: {
  enabled: boolean; label: string; onSave: (enabled: boolean) => void;
}) {
  const form = useForm<z.infer<typeof notificationPreferenceSchema>>({
    resolver: zodResolver(notificationPreferenceSchema), defaultValues: { enabled },
  });
  const { reset } = form;
  useEffect(() => { reset({ enabled }); }, [reset, enabled]);
  return (
    <label className="mc-toggle-row">
      <input
        type="checkbox" checked={form.watch("enabled")}
        onChange={(event) => {
          form.setValue("enabled", event.target.checked, { shouldDirty: true, shouldTouch: true });
          void form.handleSubmit((values) => { onSave(values.enabled); form.reset(values); })();
        }}
      />
      <span>{label}</span>
    </label>
  );
}

export default function SettingsPage() {
  const { db, userId, user, journey } = useUser();
  const router = useRouter();
  const [notice, setNotice] = useState("");

  if (!userId || !user) return null;

  const prefs = user.notificationPrefs;
  const privacy = user.privacyPrefs;
  const theme = resolveMotherTheme(db, userId);
  const themeLabel = theme === "girl" ? "Pink (girl)" : theme === "boy" ? "Blue (boy)" : "Pink + blue (combined)";
  const activePregnancy = journey?.activePregnancy;
  const infants = journey?.infants ?? [];

  function setPregnancyGender(value: string) {
    if (!activePregnancy) return;
    updateDb((d) => {
      const p = d.pregnancies.find((x) => x.id === activePregnancy.id);
      if (p) p.babyGender = (value || "unknown") as "female" | "male" | "unknown";
    });
    setNotice("Baby gender updated — your theme changed instantly.");
  }

  function setInfantGender(infantId: string, value: string) {
    updateDb((d) => {
      const i = d.infants.find((x) => x.id === infantId);
      if (i) i.gender = value || undefined;
    });
    setNotice("Baby gender updated — your theme changed instantly.");
  }

  function setNotif(key: keyof typeof prefs, enabled: boolean) {
    updateDb((d) => {
      const u = d.users.find((x) => x.id === userId);
      if (u) u.notificationPrefs[key] = enabled;
    });
  }

  function togglePrivacy(key: keyof typeof privacy) {
    updateDb((d) => {
      const u = d.users.find((x) => x.id === userId);
      if (u) u.privacyPrefs[key] = !u.privacyPrefs[key];
    });
  }

  function exportData() {
    const data = JSON.stringify(db, null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "momcare-data.json";
    a.click();
    URL.revokeObjectURL(url);
    setNotice("Data exported successfully.");
  }

  function deleteAccount() {
    updateDb((d) => {
      d.users = d.users.filter((u) => u.id !== userId);
      d.motherProfiles = d.motherProfiles.filter((p) => p.userId !== userId);
      d.pregnancies = d.pregnancies.filter((p) => p.userId !== userId);
      d.outcomes = d.outcomes.filter((o) => o.userId !== userId);
      d.postpartumProfiles = d.postpartumProfiles.filter((p) => p.userId !== userId);
      d.infants = d.infants.filter((i) => i.userId !== userId);
      d.appointments = d.appointments.filter((a) => a.userId !== userId);
      d.symptomLogs = d.symptomLogs.filter((s) => s.userId !== userId);
      d.weightLogs = d.weightLogs.filter((w) => w.userId !== userId);
      d.journalEntries = d.journalEntries.filter((j) => j.userId !== userId);
      d.checkIns = d.checkIns.filter((c) => c.userId !== userId);
      d.selfCareItems = d.selfCareItems.filter((s) => s.userId !== userId);
      d.feedingLogs = d.feedingLogs.filter((f) => f.userId !== userId);
      d.sleepLogs = d.sleepLogs.filter((s) => s.userId !== userId);
      d.diaperLogs = d.diaperLogs.filter((d) => d.userId !== userId);
      d.growthRecords = d.growthRecords.filter((g) => g.userId !== userId);
      d.vaccinationRecords = d.vaccinationRecords.filter((v) => v.userId !== userId);
      d.milestoneRecords = d.milestoneRecords.filter((m) => m.userId !== userId);
      d.reminders = d.reminders.filter((r) => r.userId !== userId);
      d.notifications = d.notifications.filter((n) => n.userId !== userId);
      d.aiConversations = d.aiConversations.filter((c) => c.userId !== userId);
    });
    setSessionUserId(null);
    router.push("/auth/login");
  }

  return (
    <div className="mc-page">
      <Panel title="Settings">
        {notice && <Notice tone="success">{notice}</Notice>}

        <div className="mc-settings-section">
          <h3>Baby & theme</h3>
          <p className="mc-page-intro">
            MomCare colors your space to match your baby — currently <b>{themeLabel}</b>. Update the details below and the whole app updates instantly.
          </p>
          {activePregnancy && (
            <BabyThemeSelect
              value={activePregnancy.babyGender ?? "unknown"}
              label="Baby’s gender (pregnancy)" ariaLabel="Baby gender during pregnancy"
              pregnancy onSave={setPregnancyGender}
            />
          )}
          {infants.map((infant) => (
            <BabyThemeSelect
              key={infant.id}
              value={infant.gender === "female" ? "female" : infant.gender === "male" ? "male" : ""}
              label={infant.name + "’s gender"} ariaLabel={infant.name + "'s gender"}
              onSave={(value) => setInfantGender(infant.id, value)}
            />
          ))}
          {!activePregnancy && infants.length === 0 && (
            <p className="mc-page-intro">No baby records yet — your theme uses the combined pink + blue palette.</p>
          )}
        </div>

        <div className="mc-settings-section">
          <h3>Notifications</h3>
          <p className="mc-page-intro">Choose which reminders you receive. Pregnancy-loss-sensitive notifications are automatically disabled when relevant.</p>
          {([
            ["appointments", "Appointment reminders"],
            ["wellbeingCheckIns", "Wellbeing check-ins"],
            ["infantReminders", "Baby care reminders"],
            ["vaccinationReminders", "Vaccination reminders"],
            ["informational", "Educational updates"],
          ] as const).map(([key, label]) => (
            <NotificationToggle key={key} label={label} enabled={prefs[key]} onSave={(enabled) => setNotif(key, enabled)} />
          ))}
        </div>

        <div className="mc-settings-section">
          <h3>Privacy & consent</h3>
          <p className="mc-page-intro">Control how your data is used. Your journal is never shared with the AI companion.</p>
          <label className="mc-toggle-row">
            <input type="checkbox" checked={privacy.shareAnonymousUsage} onChange={() => togglePrivacy("shareAnonymousUsage")} />
            <span>Share anonymous usage data to improve MomCare</span>
          </label>
          <label className="mc-toggle-row">
            <input type="checkbox" checked={privacy.aiMayUseJournal} onChange={() => togglePrivacy("aiMayUseJournal")} />
            <span>Allow AI companion to reference my journal (not recommended)</span>
          </label>
        </div>

        <div className="mc-settings-section">
          <h3>Your guide</h3>
          <p className="mc-page-intro">Replay the welcome and guided tour with your MomCare companion.</p>
          <div className="mc-form-actions">
            <Button
              variant="secondary"
              onClick={() => {
                window.dispatchEvent(new Event("mc-guide-replay"));
                setNotice("Your guide is on her way — watch the corner!");
              }}
            >
              Get onboarded again
            </Button>
          </div>
        </div>
        <PartnerFamilyPanel />

        <div className="mc-settings-section">
          <h3>Your data</h3>
          <p className="mc-page-intro">Export or delete your data. This demo stores data locally in your browser.</p>
          <div className="mc-form-actions">
            <Button variant="secondary" onClick={exportData}>Export my data</Button>
            <ConfirmButton label="Delete my account" onConfirm={deleteAccount} />
          </div>
        </div>
      </Panel>
    </div>
  );
}
