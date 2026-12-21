import { z } from "zod";

const text = z.string();
const required = (label: string) => z.string().refine((value) => value.trim().length > 0, `${label} is required.`);
const date = z.iso.date({ error: "Enter a valid date." });
const optionalDate = z.union([z.literal(""), date]);
const dateTime = required("Date and time").refine((value) => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value), "Enter a valid date and time.");
const optionalNumber = (min: number, max = Infinity, integer = false) => text.refine((value) => {
  if (value === "") return true;
  const number = Number(value);
  return Number.isFinite(number) && number >= min && number <= max && (!integer || Number.isInteger(number));
}, `Enter ${integer ? "a whole number" : "a number"} from ${min}${Number.isFinite(max) ? ` to ${max}` : " or greater"}.`);
const choice = <const T extends readonly [string, ...string[]]>(values: T) => z.enum(values, { error: "Choose an available option." });

export const careSchemas = {
  appointment: z.object({ title: required("Title"), date, time: text, facility: text, providerName: text, notes: text }),
  diaper: z.object({ dateTime, type: choice(["wet", "soiled", "mixed", "dry"]), notes: text }),
  feeding: z.object({ dateTime, type: choice(["breastfeeding", "bottle", "other"]), durationMinutes: optionalNumber(1, Infinity, true), amountMl: optionalNumber(0), notes: text }),
  sleep: z.object({ date, startTime: required("Start time"), endTime: text, isNap: choice(["true", "false"]), notes: text }),
  growth: z.object({ date, weightKg: optionalNumber(0), lengthCm: optionalNumber(0), headCircumferenceCm: optionalNumber(0), notes: text }),
  infant: z.object({ name: required("Name"), dateOfBirth: date, gender: choice(["", "female", "male"]), notes: text }),
  vaccination: z.object({ vaccineName: required("Vaccine"), dateAdministered: date, doseNumber: optionalNumber(1, Infinity, true), notes: text }),
  journal: z.object({ date, content: required("Your thoughts"), emotionTags: text, energyLevel: choice(["", "1", "2", "3", "4", "5"]), sleepNotes: text }),
  profile: z.object({ fullName: required("Full name"), email: z.email({ error: "Enter a valid email address." }) }),
  selfCare: z.object({ label: required("Activity") }),
  pregnancy: z.object({ lmpDate: optionalDate, dueDate: optionalDate, pregnancyType: choice(["unknown", "singleton", "twins", "triplets", "quadruplets", "quintuplets", "higher_order"]), babyGender: choice(["unknown", "female", "male"]) }).refine((value) => !!(value.lmpDate || value.dueDate), { message: "Enter a due date or last menstrual period.", path: ["dueDate"] }),
  pregnancyDates: z.object({ dueDate: date, lmpDate: optionalDate }),
  milestone: z.object({ title: required("Title"), category: text, observedDate: date, notes: text }),
  symptoms: z.object({ date, notes: text, symptoms: required("Select at least one symptom") }),
  weight: z.object({ date, weightKg: required("Weight").pipe(optionalNumber(30, 200)), notes: text, photoUrl: text }),
  reflection: z.object({ reflection: required("Reflection") }),
  search: z.object({ search: text }),
};

export const birthSchema = z.object({
  deliveryDate: date,
  birthType: choice(["singleton", "multiple", "premature", "full_term"]),
  outcomeType: choice(["live_birth", "stillbirth", "miscarriage", "other_loss"]),
  count: z.number().int().min(1).max(6),
  babies: z.array(z.object({
    name: text, gender: choice(["", "female", "male"]),
    birthWeightKg: optionalNumber(0), birthLengthCm: optionalNumber(0),
    gestationalAgeWeeks: optionalNumber(20, 45, true),
  })),
}).refine((value) => value.outcomeType !== "live_birth" || value.babies.length === value.count, {
  message: "Provide one profile for each baby.", path: ["babies"],
});

export const bookingSchema = z.object({
  date, time: required("Time"), infantId: text, notes: text,
});

export const serviceSchema = z.object({ name: required("Service name"), category: required("Category"), price: text, description: text });
export const providerProfileSchema = z.object({
  name: required("Name"), email: z.email({ error: "Enter a valid email address." }),
  phone: required("Phone number"), category: required("Category"), location: required("Location"), bio: text,
});
export const availabilitySchema = z.object({ days: z.array(text), slots: z.array(text), blockedDates: z.array(date) });
export const sharedMilestoneSchema = z.object({
  infantId: required("Baby"), title: required("Milestone"),
  category: choice(["motor", "language", "social", "cognitive", "other"]), observedDate: date, notes: text,
});
export const directoryFilterSchema = z.object({ search: text, category: text, area: text });
export const cancellationSchema = z.object({ reason: text, emergency: z.boolean() });
export const rescheduleSchema = z.object({ date, time: z.iso.time({ precision: -1 }) });
export const appointmentFilterSchema = z.object({
  query: text, filter: choice(["upcoming", "past", "all"]),
});
export const babyThemeSchema = z.object({ gender: choice(["", "unknown", "female", "male"]) });
export const notificationPreferenceSchema = z.object({ enabled: z.boolean() });
