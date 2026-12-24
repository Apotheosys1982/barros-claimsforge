import { z } from "zod";
const token = z.string().regex(/^[A-Z0-9-]{1,40}$/);
export const orderFields = z.strictObject({
  account: token,
  po: token,
  product: token,
  quantity: z.int().min(1).max(9999),
  unitCents: z.int().positive().max(999999),
});
export type Fields = z.infer<typeof orderFields>;
export const intakeCommand = z.strictObject({
  op: z.enum(["inspect", "correct", "approve", "escalate"]),
  document: token,
  revision: z.int().nonnegative(),
  snapshot: z
    .string()
    .regex(/^[a-f0-9]{64}$/)
    .optional(),
});
export const receipt = z.strictObject({
  id: token,
  document: token,
  key: z.string().min(1),
  snapshot: z.string().length(64),
  at: z.iso.datetime(),
  result: z.enum(["inspected", "corrected", "submitted", "escalated"]),
  actor: z.union([z.literal("simulation operator"), z.string().uuid()]),
  issues: z.array(z.string()),
  salesOrder: token.optional(),
});
