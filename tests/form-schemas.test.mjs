import test from "node:test";
import assert from "node:assert/strict";
import { careSchemas, birthSchema, bookingSchema, rescheduleSchema, serviceSchema, appointmentFilterSchema, babyThemeSchema, notificationPreferenceSchema } from "../src/lib/validations/care.schema.ts";
import { composerSchema } from "../src/lib/validations/composer.schema.ts";

test("booking requires a date and time while keeping notes optional", () => {
  const values = { date: "2026-12-21", time: "09:00", infantId: "", notes: "" };
  assert.deepEqual(bookingSchema.parse(values), values);
  assert.equal(bookingSchema.safeParse({ ...values, date: "" }).success, false);
  assert.equal(bookingSchema.safeParse({ ...values, time: "" }).success, false);
});

test("pregnancy accepts either date and rejects missing or invalid dates", () => {
  const values = { lmpDate: "", dueDate: "2027-04-01", pregnancyType: "twins", babyGender: "unknown" };
  assert.equal(careSchemas.pregnancy.safeParse(values).success, true);
  assert.equal(careSchemas.pregnancy.safeParse({ ...values, dueDate: "" }).success, false);
  assert.equal(careSchemas.pregnancy.safeParse({ ...values, dueDate: "2027-02-31" }).success, false);
  assert.equal(careSchemas.pregnancy.safeParse({ ...values, dueDate: "", lmpDate: "2026-07-01" }).success, true);
});

test("birth outcomes support multiples and losses", () => {
  const baby = { name: "", gender: "", birthWeightKg: "", birthLengthCm: "", gestationalAgeWeeks: "" };
  const values = { deliveryDate: "2026-12-21", birthType: "multiple", outcomeType: "live_birth", count: 2, babies: [baby, { ...baby }] };
  assert.equal(birthSchema.safeParse(values).success, true);
  assert.equal(birthSchema.safeParse({ ...values, babies: [baby] }).success, false);
  assert.equal(birthSchema.safeParse({ ...values, outcomeType: "stillbirth", babies: [] }).success, true);
});

test("record and composer validation rejects missing or invalid values", () => {
  assert.equal(careSchemas.weight.safeParse({ date: "2026-12-21", weightKg: "201", notes: "", photoUrl: "" }).success, false);
  assert.equal(careSchemas.infant.safeParse({ name: "", dateOfBirth: "2026-12-21", gender: "", notes: "" }).success, false);
  assert.equal(composerSchema.safeParse({ prompt: "እንዴት ነኝ?", platform: 0, model: 0, files: [] }).success, true);
  assert.equal(composerSchema.safeParse({ prompt: "  ", platform: 0, model: 0, files: [] }).success, false);
  assert.equal(rescheduleSchema.safeParse({ date: "2026-12-21", time: "09:30" }).success, true);
  assert.equal(serviceSchema.safeParse({ name: "Visit", category: "Care", price: "", description: "" }).success, true);
});

test("appointment filters and preferences accept supported values", () => {
  assert.equal(appointmentFilterSchema.safeParse({ query: "visit", filter: "past" }).success, true);
  assert.equal(appointmentFilterSchema.safeParse({ query: "", filter: "invalid" }).success, false);
  assert.equal(babyThemeSchema.safeParse({ gender: "unknown" }).success, true);
  assert.equal(notificationPreferenceSchema.safeParse({ enabled: false }).success, true);
  assert.equal(notificationPreferenceSchema.safeParse({ enabled: "false" }).success, false);
});
