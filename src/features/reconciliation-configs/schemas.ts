import { z } from "zod";

const nonNegativeNumber = z.coerce
  .number()
  .refine((n) => !Number.isNaN(n), "Must be a valid number")
  .min(0, "Must be 0 or greater");

const scorePercent = z.coerce
  .number()
  .refine((n) => !Number.isNaN(n), "Must be a valid number")
  .min(0, "Must be between 0 and 100")
  .max(100, "Must be between 0 and 100");

export const reconciliationConfigSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Configuration name must be at least 2 characters")
      .max(150, "Configuration name must be at most 150 characters"),
    autoMatchThreshold: scorePercent,
    suggestionThreshold: scorePercent,
    amountTolerancePercent: scorePercent,
    dateWindowDays: z.coerce
      .number()
      .int("Must be a whole number")
      .min(0, "Must be 0 or greater")
      .max(365, "Must be 365 days or less"),
    enableOneToMany: z.boolean(),
    maxAggregateGroupSize: z.coerce
      .number()
      .int("Must be a whole number")
      .min(2, "Must be at least 2")
      .max(20, "Must be 20 or less"),
    isActive: z.boolean(),
    rulesWeights: z.object({
      referenceExact: nonNegativeNumber,
      amountExact: nonNegativeNumber,
      amountWithinTolerance: nonNegativeNumber,
      dateExact: nonNegativeNumber,
      dateWithinWindow: nonNegativeNumber,
      counterpartySimilarity: nonNegativeNumber,
      descriptionSimilarity: nonNegativeNumber,
    }),
  })
  .refine((data) => data.suggestionThreshold <= data.autoMatchThreshold, {
    message:
      "Suggestion threshold must be less than or equal to auto-match threshold",
    path: ["suggestionThreshold"],
  });

export type ReconciliationConfigFormInput = z.input<
  typeof reconciliationConfigSchema
>;
export type ReconciliationConfigFormValues = z.output<
  typeof reconciliationConfigSchema
>;

export const DEFAULT_CONFIG_VALUES: ReconciliationConfigFormValues = {
  name: "",
  autoMatchThreshold: 85,
  suggestionThreshold: 55,
  amountTolerancePercent: 2,
  dateWindowDays: 1,
  enableOneToMany: true,
  maxAggregateGroupSize: 3,
  isActive: false,
  rulesWeights: {
    referenceExact: 35,
    amountExact: 35,
    amountWithinTolerance: 22,
    dateExact: 20,
    dateWithinWindow: 12,
    counterpartySimilarity: 5,
    descriptionSimilarity: 5,
  },
};
