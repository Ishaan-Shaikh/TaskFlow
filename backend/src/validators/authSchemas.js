import { z } from "zod";

export const USER_ROLES = ["member", "admin"];

const emailSchema = z
  .string()
  .trim()
  .min(1, "Email is required")
  .max(255, "Email must be 255 characters or fewer")
  .email("Enter a valid email address")
  .transform((value) => value.toLowerCase());

const nameSchema = z
  .string()
  .trim()
  .min(2, "Name must be at least 2 characters")
  .max(80, "Name must be 80 characters or fewer");

const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be 72 characters or fewer")
  .refine((value) => /[A-Za-z]/.test(value), {
    message: "Password must include a letter",
  })
  .refine((value) => /\d/.test(value), {
    message: "Password must include a number",
  });

export const registerSchema = z
  .object({
    name: nameSchema,
    email: emailSchema,
    password: passwordSchema,
  })
  .strict();

export const loginSchema = z
  .object({
    email: emailSchema,
    password: z
      .string()
      .min(1, "Password is required")
      .max(72, "Password must be 72 characters or fewer"),
  })
  .strict();

export const userRoleSchema = z
  .object({
    role: z.enum(USER_ROLES),
  })
  .strict();

export const adminUserQuerySchema = z
  .object({
    search: z
      .string()
      .trim()
      .max(100, "Search must be 100 characters or fewer")
      .optional()
      .default(""),
    role: z.enum(USER_ROLES).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional().default(20),
    offset: z.coerce.number().int().min(0).optional().default(0),
  })
  .strict();

export const userIdSchema = z
  .object({
    id: z.string().uuid("User id must be a valid UUID"),
  })
  .strict();
