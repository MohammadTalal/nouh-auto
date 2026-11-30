import { z } from "zod";

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1),
});

export const changePasswordSchema = z
  .object({
    password: z.string().min(8, "Use at least 8 characters."),
    confirm: z.string(),
  })
  .refine((value) => value.password === value.confirm, {
    message: "The two passwords do not match.",
  });

export const resetRequestSchema = z.object({ email: z.email() });

export const resetCompleteSchema = z.object({
  email: z.email(),
  token: z.string().regex(/^\d{6}$/, "Enter the 6-digit code."),
  password: z.string().min(8, "Use at least 8 characters."),
});
