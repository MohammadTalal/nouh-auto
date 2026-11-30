import { z } from "zod";

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export const resetRequestSchema = z.object({ email: z.email() });

export const resetCompleteSchema = z.object({
  email: z.email(),
  token: z.string().regex(/^\d{6}$/, "Enter the 6-digit code."),
  password: z.string().min(8, "Use at least 8 characters."),
});
