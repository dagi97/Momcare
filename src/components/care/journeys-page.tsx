"use client";
import { FormErrors } from "./ui";

import { careSchemas, birthSchema } from "@/lib/validations/care.schema";

// MomCare — My journeys: all pregnancies and babies under one maternal profile.
// Supports overlapping journeys, multiples (twins+), and per-baby records.

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { z } from "zod";
import { updateDb, uid } from "@/lib/momcare/store";
import { getAllPregnancies, getOutcomeForPregnancy } from "@/lib/momcare/stage";
import { gestationalInfo, infantAge, formatDate, todayIso, estimatedLmp, dueDateFromLmp } from "@/lib/momcare/dates";
import type { PregnancyType, BirthType, PregnancyOutcomeType } from "@/lib/momcare/types";
import { useUser, Panel, Button, EmptyState, Field, FormModal, useDraft, Notice, ConfirmButton, EditPill } from "./ui";

const PREGNANCY_TYPES: { value: PregnancyType; label: string; count: number }[] = [
  { value: "unknown", label: "Not sure yet", count: 0 },
  { value: "singleton", label: "One baby", count: 1 },
  { value: "twins", label: "Twins", count: 2 },
  { value: "triplets", label: "Triplets", count: 3 },
  { value: "quadruplets", label: "Quadruplets", count: 4 },
  { value: "quintuplets", label: "Quintuplets", count: 5 },
  { value: "higher_order", label: "More than five", count: 6 },
];

const MULTIPLES_LABEL: Record<number, string> = { 2: "Twin", 3: "Triplet", 4: "Quadruplet", 5: "Quintuplet" };

function babyLabel(index: number, total: number): string {
  if (total <= 1) return `Baby ${index + 1}`;
  const prefix = MULTIPLES_LABEL[total] ?? "Baby";
  return `${prefix} ${index + 1}`;
}

// ---------- Start a new pregnancy ----------

function StartPregnancyForm({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const { userId } = useUser();
  const { draft, onChange, setDraft , submit, errors } = useDraft({ lmpDate: "", dueDate: "", pregnancyType: "unknown", babyGender: "unknown" }, careSchemas.pregnancy);

  const type = PREGNANCY_TYPES.find((t) => t.value === draft.pregnancyType) ?? PREGNANCY_TYPES[0];

  function save(e?: React.FormEvent) {
    e?.preventDefault();
    if (!userId) return;
    const dueDate = draft.dueDate || (draft.lmpDate ? dueDateFromLmp(draft.lmpDate) : "");
    const lmp = draft.lmpDate || estimatedLmp(dueDate);
    updateDb((d) => {
      d.pregnancies.push({
        id: uid(), userId,
        lmpDate: lmp,
        dueDate,
        babyGender: (draft.babyGender || "unknown") as "female" | "male" | "unknown",
        pregnancyType: type.value,
        expectedBabyCount: type.count || undefined,
        status: "active",
        createdAt: new Date().toISOString(),
      });
      d.appointments.push({ id: uid(), userId, title: "Antenatal check-up", date: dueDate, facility: "", notes: "", status: "upcoming", createdAt: new Date().toISOString() });
    });
    onDone();
  }

  return (
    <FormModal title="Start a new pregnancy" onClose={onClose}>
      <form className="mc-form" onSubmit={submit(save)}>
        <FormErrors errors={errors} />
        <div className="mc-form-grid">
          <Field label="Last menstrual period" name="lmpDate" type="date" value={draft.lmpDate} onChange={onChange} max={todayIso()} />
          <Field label="Estimated due date" name="dueDate" type="date" value={draft.dueDate} onChange={onChange} />
        </div>
        <Field
          label="How many babies are you expecting?"
          name="pregnancyType"
          value={draft.pregnancyType}
          onChange={(e) => setDraft((d) => ({ ...d, pregnancyType: e.currentTarget.value }))}
          options={PREGNANCY_TYPES.map((t) => ({ value: t.value, label: t.label }))}
        />
        <Field
          label="Baby gender (optional — colors your theme)"
          name="babyGender"
          value={draft.babyGender}
          onChange={onChange}
          options={[{ value: "unknown", label: "Not sure yet" }, { value: "female", label: "Girl" }, { value: "male", label: "Boy" }]}
        />
        <p className="mc-field-hint">You can update these details anytime. Your previous journeys stay untouched.</p>
        <div className="mc-form-actions">
          <Button type="submit">Start tracking</Button>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </FormModal>
  );
}

// ---------- Record a birth (supports multiples) ----------

type BabyDraft = z.infer<typeof birthSchema>["babies"][number];

function RecordBirthForm({ pregnancyId, defaultCount, onClose, onDone }: { pregnancyId: string; defaultCount: number; onClose: () => void; onDone: () => void }) {
  const { userId } = useUser();
  const initialCount = Math.max(1, Math.min(6, defaultCount || 1));
  const emptyBaby = (): BabyDraft => ({ name: "", gender: "", birthWeightKg: "", birthLengthCm: "", gestationalAgeWeeks: "" });
  const form = useForm<z.infer<typeof birthSchema>>({
    resolver: zodResolver(birthSchema),
    defaultValues: {
      deliveryDate: todayIso(), birthType: defaultCount > 1 ? "multiple" : "singleton",
      outcomeType: "live_birth", count: initialCount, babies: Array.from({ length: initialCount }, emptyBaby),
    },
  });
  const { deliveryDate, birthType, outcomeType, count, babies } = form.watch();
  const setDeliveryDate = (value: string) => form.setValue("deliveryDate", value, { shouldDirty: true });
  const setBirthType = (value: BirthType) => form.setValue("birthType", value, { shouldDirty: true });
  const setOutcomeType = (value: PregnancyOutcomeType) => form.setValue("outcomeType", value, { shouldDirty: true });
  function setCountAndBabies(n: number) {
    const nextCount = Math.max(1, Math.min(6, n));
    const next = [...form.getValues("babies")];
    while (next.length < nextCount) next.push(emptyBaby());
    form.setValue("count", nextCount, { shouldDirty: true });
    form.setValue("babies", next.slice(0, nextCount), { shouldDirty: true });
  }
  function updateBaby(i: number, patch: Partial<BabyDraft>) {
    const next = form.getValues("babies").map((baby, index) => index === i ? { ...baby, ...patch } : baby);
    form.setValue("babies", next as z.infer<typeof birthSchema>["babies"], { shouldDirty: true });
  }

  function save(e?: React.FormEvent) {
    e?.preventDefault();
    if (!userId) return;
    const isLoss = outcomeType !== "live_birth";
    const infantIds: string[] = [];
    const now = new Date().toISOString();

    updateDb((d) => {
      const pregnancy = d.pregnancies.find((p) => p.id === pregnancyId);
      const outcomeId = uid();
      const total = isLoss ? 0 : count;

      // Create infant profiles for live births
      for (let i = 0; i < total; i++) {
        const b = babies[i];
        const infantId = uid();
        infantIds.push(infantId);
        d.infants.push({
          id: infantId,
          userId,
          pregnancyId,
          outcomeId,
          name: b.name.trim() || babyLabel(i, total),
          tempLabel: total > 1 ? babyLabel(i, total) : undefined,
          birthOrder: i + 1,
          dateOfBirth: deliveryDate,
          gender: b.gender || undefined,
          birthWeightKg: b.birthWeightKg ? parseFloat(b.birthWeightKg) : undefined,
          birthLengthCm: b.birthLengthCm ? parseFloat(b.birthLengthCm) : undefined,
          gestationalAgeAtBirthWeeks: b.gestationalAgeWeeks ? parseInt(b.gestationalAgeWeeks) : undefined,
          createdAt: now,
        });
      }

      d.outcomes.push({
        id: outcomeId,
        pregnancyId,
        userId,
        type: outcomeType,
        birthType: isLoss ? undefined : birthType,
        deliveryDate: isLoss ? undefined : deliveryDate,
        lossDate: isLoss ? deliveryDate : undefined,
        infantIds,
        recordedAt: now,
      });

      if (pregnancy) {
        pregnancy.status = "ended";
        pregnancy.outcomeId = outcomeId;
      }

      d.postpartumProfiles.push({
        id: uid(), userId, pregnancyId, outcomeId,
        deliveryDate: isLoss ? undefined : deliveryDate,
        pathway: outcomeType === "live_birth" ? "live_birth" : outcomeType === "stillbirth" ? "stillbirth" : "loss",
        createdAt: now,
      });
    });
    onDone();
  }

  const isLoss = outcomeType !== "live_birth";

  return (
    <FormModal title="Record birth outcome" onClose={onClose}>
      <form className="mc-form" onSubmit={form.handleSubmit(() => save())}>
        {Object.keys(form.formState.errors).length > 0 && <p role="alert" className="mc-notice mc-notice-warn">Please check the outcome details and baby measurements.</p>}
        <div className="mc-form-grid">
          <Field label="Outcome" name="outcomeType" value={outcomeType} onChange={(e) => setOutcomeType(e.currentTarget.value as PregnancyOutcomeType)} options={[
            { value: "live_birth", label: "Live birth" },
            { value: "stillbirth", label: "Stillbirth" },
            { value: "miscarriage", label: "Miscarriage" },
            { value: "other_loss", label: "Other pregnancy loss" },
          ]} />
          <Field label={isLoss ? "Date of loss" : "Delivery date"} name="deliveryDate" type="date" value={deliveryDate} onChange={(e) => setDeliveryDate(e.currentTarget.value)} required />
        </div>

        {!isLoss && (
          <>
            <Field label="Birth type" name="birthType" value={birthType} onChange={(e) => setBirthType(e.currentTarget.value as BirthType)} options={[
              { value: "singleton", label: "Singleton" },
              { value: "multiple", label: "Multiple birth" },
              { value: "premature", label: "Premature" },
              { value: "full_term", label: "Full term" },
            ]} />
            <Field label="Number of babies born" name="count" type="number" min="1" max="6" value={String(count)} onChange={(e) => setCountAndBabies(parseInt(e.currentTarget.value) || 1)} />

            <div className="mc-baby-birth-grid">
              {babies.map((b, i) => (
                <fieldset key={i} className="mc-baby-birth-card">
                  <legend>{babyLabel(i, count)}</legend>
                  <div className="mc-form-grid">
                    <Field label="Name (optional)" name={`name-${i}`} value={b.name} onChange={(e) => updateBaby(i, { name: e.currentTarget.value })} placeholder={babyLabel(i, count)} />
                    <Field label="Gender" name={`gender-${i}`} value={b.gender} onChange={(e) => updateBaby(i, { gender: e.currentTarget.value as BabyDraft["gender"] })} options={[{ value: "", label: "Prefer not to say" }, { value: "female", label: "Girl" }, { value: "male", label: "Boy" }]} />
                    <Field label="Birth weight (kg)" name={`bw-${i}`} type="number" step="0.01" min="0" value={b.birthWeightKg} onChange={(e) => updateBaby(i, { birthWeightKg: e.currentTarget.value })} />
                    <Field label="Birth length (cm)" name={`bl-${i}`} type="number" step="0.1" min="0" value={b.birthLengthCm} onChange={(e) => updateBaby(i, { birthLengthCm: e.currentTarget.value })} />
                    <Field label="Gestational age (weeks)" name={`ga-${i}`} type="number" min="20" max="45" value={b.gestationalAgeWeeks} onChange={(e) => updateBaby(i, { gestationalAgeWeeks: e.currentTarget.value })} />
                  </div>
                </fieldset>
              ))}
            </div>
            <p className="mc-field-hint">Each baby gets an independent profile — names can be added or changed later.</p>
          </>
        )}

        <div className="mc-form-actions">
          <Button type="submit">{isLoss ? "Record outcome" : "Record birth"}</Button>
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
        </div>
      </form>
    </FormModal>
  );
}

// ---------- Main page ----------

export default function JourneysPage() {
  const { db, userId, journey } = useUser();
  const [showStart, setShowStart] = useState(false);
  const [recordBirthFor, setRecordBirthFor] = useState<string | null>(null);
  const [, force] = useState(0);
  const refresh = () => force((n) => n + 1);

  if (!userId || !journey) return null;

  const pregnancies = getAllPregnancies(db, userId);
  const infants = journey.infants;
  const activePregnancies = journey.activePregnancies;
  const recordBirthPregnancy = recordBirthFor ? pregnancies.find((p) => p.id === recordBirthFor) : null;

  return (
    <div className="mc-page">
      {showStart && <StartPregnancyForm onClose={() => setShowStart(false)} onDone={() => { setShowStart(false); refresh(); }} />}
      {recordBirthPregnancy && (
        <RecordBirthForm
          pregnancyId={recordBirthPregnancy.id}
          defaultCount={recordBirthPregnancy.expectedBabyCount ?? recordBirthPregnancy.pregnancyType ? PREGNANCY_TYPES.find((t) => t.value === recordBirthPregnancy.pregnancyType)?.count ?? 1 : 1}
          onClose={() => setRecordBirthFor(null)}
          onDone={() => { setRecordBirthFor(null); refresh(); }}
        />
      )}

      <Panel title="My pregnancies" action={<Button onClick={() => setShowStart(true)}>Start pregnancy</Button>}>
        {pregnancies.length === 0 ? (
          <EmptyState title="No pregnancies yet" body="Start tracking a pregnancy — you can be pregnant again while caring for a previous baby." action={<Button onClick={() => setShowStart(true)}>Start pregnancy</Button>} />
        ) : (
          <ul className="mc-appointment-list">
            {pregnancies.map((p) => {
              const outcome = getOutcomeForPregnancy(db, p.id);
              const babies = outcome ? db.infants.filter((i) => outcome.infantIds.includes(i.id)) : [];
              const g = p.status === "active" ? gestationalInfo(p.lmpDate ?? estimatedLmp(p.dueDate), p.dueDate) : null;
              const typeLabel = PREGNANCY_TYPES.find((t) => t.value === p.pregnancyType)?.label;
              return (
                <li key={p.id}>
                  <div className="mc-appointment-main">
                    <b>
                      {p.status === "active" ? `Week ${g ? g.weeks + 1 : "?"}` : "Ended"}
                      {typeLabel && typeLabel !== "Not sure yet" ? ` · ${typeLabel}` : ""}
                    </b>
                    <small>
                      {p.status === "active"
                        ? `Due ${formatDate(p.dueDate)} · Trimester ${g?.trimester ?? "?"}`
                        : `Outcome recorded ${formatDate(outcome?.recordedAt.slice(0, 10) ?? p.createdAt.slice(0, 10))}`}
                    </small>
                    {babies.length > 0 && <p>{babies.map((b) => b.name).join(", ")}</p>}
                  </div>
                  <div className="mc-appointment-actions">
                    {p.status === "active" && <Button variant="secondary" onClick={() => setRecordBirthFor(p.id)}>Record birth</Button>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {activePregnancies.length > 1 && (
          <Notice tone="info">You have {activePregnancies.length} active pregnancies — each is tracked independently.</Notice>
        )}
      </Panel>

      <Panel title="My babies">
        {infants.length === 0 ? (
          <EmptyState title="No babies yet" body="When a birth is recorded, each baby gets their own profile — feeding, sleep, growth, vaccines and milestones stay separate." />
        ) : (
          <ul className="mc-appointment-list">
            {infants.map((i) => {
              const age = infantAge(i.dateOfBirth);
              const pregnancy = pregnancies.find((p) => p.id === i.pregnancyId);
              const siblings = infants.filter((x) => x.pregnancyId === i.pregnancyId && x.id !== i.id);
              return (
                <li key={i.id}>
                  <div className="mc-appointment-main">
                    <b>{i.name}{i.tempLabel ? ` · ${i.tempLabel}` : ""}</b>
                    <small>{age.label} · Born {formatDate(i.dateOfBirth)}{i.gender ? ` · ${i.gender}` : ""}</small>
                    {(i.birthWeightKg || i.birthLengthCm) && (
                      <p>Birth: {i.birthWeightKg ? `${i.birthWeightKg} kg` : ""}{i.birthWeightKg && i.birthLengthCm ? " · " : ""}{i.birthLengthCm ? `${i.birthLengthCm} cm` : ""}{i.gestationalAgeAtBirthWeeks ? ` · ${i.gestationalAgeAtBirthWeeks} weeks` : ""}</p>
                    )}
                    {siblings.length > 0 && <p>With {siblings.map((s) => s.name).join(", ")}</p>}
                    {pregnancy && <p>From pregnancy due {formatDate(pregnancy.dueDate)}</p>}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </div>
  );
}
