import { z } from "zod";

export const TASK_STATUSES = ["todo", "in-progress", "done"];
export const TASK_PRIORITIES = ["low", "medium", "high"];
export const TASK_CATEGORIES = [
  "Design",
  "Development",
  "Marketing",
  "Research",
  "Personal",
];
export const TASK_SCOPES = ["all", "today", "upcoming", "completed"];
export const TASK_SORTS = [
  "due-asc",
  "due-desc",
  "priority",
  "newest",
  "oldest",
];

function isValidDateKey(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

const dateKeySchema = z
  .string()
  .refine(isValidDateKey, "Use a valid date in YYYY-MM-DD format");

const titleSchema = z
  .string()
  .trim()
  .min(1, "Title is required")
  .max(120, "Title must be 120 characters or fewer");

const descriptionSchema = z
  .string()
  .trim()
  .max(1000, "Description must be 1000 characters or fewer");

const statusSchema = z.enum(TASK_STATUSES);
const prioritySchema = z.enum(TASK_PRIORITIES);
const categorySchema = z.enum(TASK_CATEGORIES);

export const createTaskSchema = z
  .object({
    title: titleSchema,
    description: descriptionSchema.optional().default(""),
    status: statusSchema.optional().default("todo"),
    priority: prioritySchema.optional().default("medium"),
    category: categorySchema.optional().default("Design"),
    dueDate: dateKeySchema.nullable().optional().default(null),
  })
  .strict();

export const updateTaskSchema = z
  .object({
    title: titleSchema.optional(),
    description: descriptionSchema.optional(),
    status: statusSchema.optional(),
    priority: prioritySchema.optional(),
    category: categorySchema.optional(),
    dueDate: dateKeySchema.nullable().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "Provide at least one field to update",
  });

export const taskQuerySchema = z
  .object({
    scope: z.enum(TASK_SCOPES).optional().default("all"),
    search: z
      .string()
      .trim()
      .max(100, "Search must be 100 characters or fewer")
      .optional(),
    status: statusSchema.optional(),
    priority: prioritySchema.optional(),
    category: categorySchema.optional(),
    sort: z.enum(TASK_SORTS).optional().default("due-asc"),
    limit: z.coerce.number().int().min(1).max(100).optional().default(50),
    offset: z.coerce.number().int().min(0).optional().default(0),
  })
  .strict();

export const taskIdSchema = z
  .object({
    id: z.string().uuid("Task id must be a valid UUID"),
  })
  .strict();
