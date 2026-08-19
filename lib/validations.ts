import { z } from "zod";

export const LoginSchema = z.object({
  email: z.email({ error: "Enter a valid email address." }).trim(),
  password: z.string().min(1, { error: "Password is required." }),
});

export const RegisterSchema = z.object({
  name: z.string().min(2, { error: "Name must be at least 2 characters." }).trim(),
  email: z.email({ error: "Enter a valid email address." }).trim(),
  password: z
    .string()
    .min(8, { error: "Password must be at least 8 characters." })
    .regex(/[a-zA-Z]/, { error: "Password must contain a letter." })
    .regex(/[0-9]/, { error: "Password must contain a number." }),
});

export const ClientSchema = z.object({
  name: z.string().min(1, { error: "Client name is required." }).trim(),
  company: z.string().trim().optional().or(z.literal("")),
  email: z.email({ error: "Enter a valid email address." }).trim().optional().or(z.literal("")),
  currency: z.string().min(3).max(3).default("USD"),
  defaultBillRate: z.coerce.number().min(0).optional().nullable(),
  active: z.coerce.boolean().default(true),
});

export const ProjectSchema = z.object({
  name: z.string().min(1, { error: "Project name is required." }).trim(),
  clientId: z.string().min(1, { error: "Select a client." }),
  description: z.string().trim().optional().or(z.literal("")),
  status: z.enum(["ACTIVE", "ONHOLD", "COMPLETED", "ARCHIVED"]).default("ACTIVE"),
  budgetAmount: z.coerce.number().min(0).optional().nullable(),
  budgetHours: z.coerce.number().min(0).optional().nullable(),
  billRate: z.coerce.number().min(0).optional().nullable(),
  costRate: z.coerce.number().min(0).optional().nullable(),
  startDate: z.string().optional().nullable(),
  endDate: z.string().optional().nullable(),
});

export const TaskSchema = z.object({
  title: z.string().min(1, { error: "Task title is required." }).trim(),
  description: z.string().trim().optional().or(z.literal("")),
  projectId: z.string().min(1, { error: "Select a project." }),
  assigneeId: z.string().optional().nullable(),
  status: z.enum(["TODO", "INPROGRESS", "REVIEW", "DONE", "CANCELLED"]).default("TODO"),
  estimatedHours: z.coerce.number().min(0).optional().nullable(),
});

export const TimeEntrySchema = z.object({
  taskId: z.string().min(1, { error: "Select a task." }),
  date: z.string().min(1, { error: "Date is required." }),
  durationMinutes: z.coerce
    .number()
    .int()
    .min(1, { error: "Duration must be at least 1 minute." })
    .max(1440, { error: "Duration cannot exceed 24 hours." }),
  notes: z.string().trim().optional().or(z.literal("")),
  billable: z.coerce.boolean().default(true),
});

export const PaymentSchema = z.object({
  invoiceId: z.string().min(1, { error: "Select an invoice." }),
  amount: z.coerce.number().int().positive({ error: "Amount must be positive." }),
  date: z.string().min(1, { error: "Date is required." }),
  method: z
    .enum(["BANK_TRANSFER", "CHECK", "CASH", "CARD", "OTHER"])
    .default("BANK_TRANSFER"),
  reference: z.string().trim().optional().or(z.literal("")),
});

export const InvoiceDraftSchema = z.object({
  clientId: z.string().min(1, { error: "Select a client." }),
  projectId: z.string().optional().nullable(),
  issueDate: z.string().min(1, { error: "Issue date is required." }),
  dueDate: z.string().min(1, { error: "Due date is required." }),
  notes: z.string().trim().optional().or(z.literal("")),
});

export const UserSchema = z.object({
  name: z.string().min(2, { error: "Name must be at least 2 characters." }).trim(),
  email: z.email({ error: "Enter a valid email address." }).trim(),
  password: z
    .string()
    .min(8, { error: "Password must be at least 8 characters." })
    .regex(/[a-zA-Z]/, { error: "Password must contain a letter." })
    .regex(/[0-9]/, { error: "Password must contain a number." }),
  role: z.enum(["ADMIN", "TEAM"]).default("TEAM"),
});

export type FormState = {
  errors?: Record<string, string[]>;
  message?: string;
} | null;
