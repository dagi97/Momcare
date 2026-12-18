type ClassValue = string | false | null | undefined | Record<string, boolean | null | undefined> | ClassValue[];

/** Minimal class-name joiner with position-utility conflict resolution. */
export function cn(...inputs: ClassValue[]): string {
  const flat: string[] = [];
  const walk = (value: ClassValue) => {
    if (!value) return;
    if (typeof value === "string") { flat.push(value); return; }
    if (Array.isArray(value)) { value.forEach(walk); return; }
    for (const [key, enabled] of Object.entries(value)) {
      if (enabled) flat.push(key);
    }
  };
  inputs.forEach(walk);
  const classes = flat;
  const hasPosition = classes.some((c) => ["fixed", "absolute", "sticky"].includes(c));
  return classes
    .filter((c) => !(hasPosition && (c === "relative" || c === "static")))
    .join(" ");
}
