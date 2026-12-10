import { z } from "zod";
import { isValidIsoDate } from "@/lib/dates";
import type { CreateReconciliationRunDto } from "@/types/api";

const optionalId = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val && val.length > 0 ? val : undefined));

export const triggerRunSchema = z
  .object({
    periodStart: z
      .string()
      .min(1, "Start date is required")
      .refine(isValidIsoDate, "Enter a valid YYYY-MM-DD date"),
    periodEnd: z
      .string()
      .min(1, "End date is required")
      .refine(isValidIsoDate, "Enter a valid YYYY-MM-DD date"),
    configId: optionalId,
    bankImportJobId: optionalId,
    financialImportJobId: optionalId,
  })
  .refine((data) => data.periodStart <= data.periodEnd, {
    message: "End date must be on or after start date",
    path: ["periodEnd"],
  });

export type TriggerRunFormInput = z.input<typeof triggerRunSchema>;
export type TriggerRunFormValues = z.output<typeof triggerRunSchema>;

export function toTriggerRunDto(
  values: TriggerRunFormValues,
): CreateReconciliationRunDto {
  const dto: CreateReconciliationRunDto = {
    periodStart: values.periodStart,
    periodEnd: values.periodEnd,
  };
  if (values.configId) dto.configId = values.configId;
  if (values.bankImportJobId) dto.bankImportJobId = values.bankImportJobId;
  if (values.financialImportJobId) {
    dto.financialImportJobId = values.financialImportJobId;
  }
  return dto;
}
