import { z } from "zod";
import { IMPORT_SOURCE_TYPES, MOVEMENT_TYPES } from "@/types/api";

export const MAX_IMPORT_FILE_BYTES = 50 * 1024 * 1024; // 50 MB
const ALLOWED_EXTENSIONS = [".csv", ".xlsx"] as const;

export function validateImportFile(file: File | null | undefined): string | null {
  if (!file) {
    return "Please select a CSV or XLSX file to import.";
  }

  const lowerName = file.name.toLowerCase();
  const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  if (!hasValidExt) {
    return "Unsupported file type. Only .csv and .xlsx files are allowed.";
  }

  if (file.size === 0) {
    return "The selected file is empty.";
  }

  if (file.size > MAX_IMPORT_FILE_BYTES) {
    return "File exceeds the 50 MB maximum size limit.";
  }

  return null;
}

export const importMetaSchema = z.object({
  sourceType: z.enum(IMPORT_SOURCE_TYPES),
  movementType: z.enum(MOVEMENT_TYPES),
  columnMappingId: z.string().min(1, "Please select a column mapping template"),
});

export type ImportMetaValues = z.infer<typeof importMetaSchema>;
