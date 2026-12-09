import { z } from "zod";
import {
  DATE_FORMATS,
  IMPORT_SOURCE_TYPES,
  MOVEMENT_TYPES,
  NUMBER_FORMATS,
  type CreateColumnMappingDto,
} from "@/types/api";

const optionalHeader = z
  .string()
  .trim()
  .optional()
  .transform((val) => (val && val.length > 0 ? val : undefined));

export const columnMappingFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Template name must be at least 2 characters")
    .max(150, "Template name must be at most 150 characters"),
  sourceType: z.enum(IMPORT_SOURCE_TYPES),
  movementType: z.enum(MOVEMENT_TYPES),
  dateFormat: z.enum(DATE_FORMATS),
  numberFormat: z.enum(NUMBER_FORMATS),
  transactionDate: z
    .string()
    .trim()
    .min(1, "Transaction Date column header is required"),
  amount: z.string().trim().min(1, "Amount column header is required"),
  currencyCode: z
    .string()
    .trim()
    .min(1, "Currency Code column header is required"),
  referenceCode: optionalHeader,
  externalId: optionalHeader,
  clearingDate: optionalHeader,
  counterparty: optionalHeader,
  description: optionalHeader,
  direction: optionalHeader,
});

export type ColumnMappingFormInput = z.input<typeof columnMappingFormSchema>;
export type ColumnMappingFormValues = z.output<typeof columnMappingFormSchema>;

export function toColumnMappingDto(
  values: ColumnMappingFormValues,
): CreateColumnMappingDto {
  const columns: CreateColumnMappingDto["mappingConfig"]["columns"] = {
    transactionDate: values.transactionDate,
    amount: values.amount,
    currencyCode: values.currencyCode,
  };

  if (values.referenceCode) columns.referenceCode = values.referenceCode;
  if (values.externalId) columns.externalId = values.externalId;
  if (values.clearingDate) columns.clearingDate = values.clearingDate;
  if (values.counterparty) columns.counterparty = values.counterparty;
  if (values.description) columns.description = values.description;
  if (values.direction) columns.direction = values.direction;

  return {
    name: values.name,
    sourceType: values.sourceType,
    movementType: values.movementType,
    mappingConfig: {
      columns,
      dateFormat: values.dateFormat,
      numberFormat: values.numberFormat,
    },
  };
}
