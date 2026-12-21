import { z } from "zod";

export const composerSchema = z.object({
  prompt: z.string().refine((value) => value.trim().length > 0, "Enter a question or prompt."),
  platform: z.number().int().min(0),
  model: z.number().int().min(0),
  files: z.array(z.string()).max(4),
});
