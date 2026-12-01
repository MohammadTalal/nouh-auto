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

// an invitation is always stored and compared in lower case
export const inviteSchema = z.object({
  email: z
    .email("Enter a valid email.")
    .max(254, "Enter a valid email.")
    .transform((value) => value.trim().toLowerCase()),
});

export const acceptInviteSchema = z
  .object({
    token: z.string().regex(/^[A-Za-z0-9_-]{43}$/),
    password: z.string().min(8, "Use at least 8 characters."),
    confirm: z.string(),
  })
  .refine((value) => value.password === value.confirm, {
    message: "The two passwords do not match.",
  });

// a staff member's own name and registration number, printed on sales contracts
export const myProfileSchema = z.object({
  fullName: z.string().trim().max(100, "That name is too long."),
  registrationNumber: z.string().trim().max(40, "That number is too long."),
});
