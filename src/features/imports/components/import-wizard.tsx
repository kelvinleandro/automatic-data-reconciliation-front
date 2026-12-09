"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  FileSpreadsheet,
  Loader2,
  Upload,
} from "lucide-react";
import { useState } from "react";
import { ErrorBanner } from "@/components/layout/error-banner";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { previewImport, uploadImport } from "@/features/imports/api";
import { validateImportFile } from "@/features/imports/schemas";
import { useColumnMappings } from "@/features/mappings/hooks";
import { ApiError } from "@/lib/api-client";
import type {
  ImportJobResponse,
  ImportPreviewResponse,
  ImportSourceType,
  MovementType,
} from "@/types/api";

interface ImportWizardProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (job: ImportJobResponse) => void;
}

const INPUT_CLASS =
  "flex h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-sm text-foreground shadow-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function ImportWizard({ open, onClose, onSuccess }: ImportWizardProps) {
  const [sourceType, setSourceType] =
    useState<ImportSourceType>("BANK_STATEMENT");
  const [movementType, setMovementType] = useState<MovementType>("GENERAL");
  const [columnMappingId, setColumnMappingId] = useState<string>("");
  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);

  const [previewData, setPreviewData] = useState<ImportPreviewResponse | null>(
    null,
  );
  const [previewTab, setPreviewTab] = useState<"mapped" | "raw">("mapped");
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [apiError, setApiError] = useState<unknown>(null);
  const [duplicateConflict, setDuplicateConflict] = useState<string | null>(
    null,
  );

  const { data: mappings = [], isLoading: loadingMappings } =
    useColumnMappings(sourceType);

  function resetState() {
    setSourceType("BANK_STATEMENT");
    setMovementType("GENERAL");
    setColumnMappingId("");
    setFile(null);
    setFileError(null);
    setPreviewData(null);
    setPreviewTab("mapped");
    setApiError(null);
    setDuplicateConflict(null);
  }

  function handleClose() {
    resetState();
    onClose();
  }

  function handleSourceTypeChange(nextSource: ImportSourceType) {
    setSourceType(nextSource);
    setColumnMappingId("");
    setPreviewData(null);
    setApiError(null);
    setDuplicateConflict(null);
  }

  function handleFileChange(selectedFile: File | null) {
    setPreviewData(null);
    setApiError(null);
    setDuplicateConflict(null);

    if (!selectedFile) {
      setFile(null);
      setFileError(null);
      return;
    }

    const validationError = validateImportFile(selectedFile);
    if (validationError) {
      setFile(null);
      setFileError(validationError);
      return;
    }

    setFile(selectedFile);
    setFileError(null);
  }

  async function handlePreview() {
    setApiError(null);
    setDuplicateConflict(null);

    const validationError = validateImportFile(file);
    if (validationError) {
      setFileError(validationError);
      return;
    }
    if (!columnMappingId) {
      setFileError("Please select a column mapping template before previewing.");
      return;
    }

    setIsPreviewing(true);
    try {
      const result = await previewImport({
        file: file!,
        columnMappingId,
        limit: 10,
      });
      setPreviewData(result);
      setPreviewTab(result.mappedRows?.length ? "mapped" : "raw");
    } catch (err) {
      setPreviewData(null);
      setApiError(err);
    } finally {
      setIsPreviewing(false);
    }
  }

  async function handleUpload(allowDuplicate = false) {
    setApiError(null);
    if (!allowDuplicate) {
      setDuplicateConflict(null);
    }

    const validationError = validateImportFile(file);
    if (validationError) {
      setFileError(validationError);
      return;
    }
    if (!columnMappingId) {
      setFileError("Please select a column mapping template.");
      return;
    }

    setIsUploading(true);
    try {
      const job = await uploadImport({
        file: file!,
        sourceType,
        movementType,
        columnMappingId,
        allowDuplicate,
      });
      resetState();
      onSuccess(job);
    } catch (err) {
      if (err instanceof ApiError && err.statusCode === 409) {
        setDuplicateConflict(
          err.message ||
            "A file with the exact same SHA-256 hash has already been imported.",
        );
      } else {
        setApiError(err);
      }
    } finally {
      setIsUploading(false);
    }
  }

  const activeRows =
    previewTab === "mapped" && previewData?.mappedRows
      ? previewData.mappedRows
      : (previewData?.rawRows ?? []);
  const activeColumns =
    activeRows.length > 0 ? Object.keys(activeRows[0]) : (previewData?.headers ?? []);

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Import Financial File"
      description="Upload a CSV or XLSX file (up to 50 MB), preview mapped columns, and enqueue normalization."
      size="xl"
    >
      <div className="space-y-5">
        {apiError ? <ErrorBanner error={apiError} /> : null}

        {duplicateConflict && (
          <div
            role="alert"
            className="rounded-lg border border-amber-300 bg-amber-50 p-4 space-y-3 text-sm text-amber-900"
          >
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="size-5 shrink-0 mt-0.5 text-amber-700" />
              <div className="space-y-1">
                <p className="font-semibold">Duplicate file detected (SHA-256)</p>
                <p className="text-xs text-amber-800">{duplicateConflict}</p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setDuplicateConflict(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                size="sm"
                disabled={isUploading}
                onClick={() => void handleUpload(true)}
              >
                {isUploading ? (
                  <>
                    <Loader2 className="size-3.5 animate-spin" />
                    Re-importing...
                  </>
                ) : (
                  "Re-import Anyway"
                )}
              </Button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="import-sourceType" className="text-sm font-medium">
              Source Type *
            </label>
            <select
              id="import-sourceType"
              value={sourceType}
              onChange={(e) =>
                handleSourceTypeChange(e.target.value as ImportSourceType)
              }
              className={INPUT_CLASS}
            >
              <option value="BANK_STATEMENT">Bank Statement</option>
              <option value="FINANCIAL_REPORT">Financial Report</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="import-movementType"
              className="text-sm font-medium"
            >
              Movement Type
            </label>
            <select
              id="import-movementType"
              value={movementType}
              onChange={(e) => setMovementType(e.target.value as MovementType)}
              className={INPUT_CLASS}
            >
              <option value="GENERAL">General</option>
              <option value="PAYABLE">Payable</option>
              <option value="RECEIVABLE">Receivable</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="import-columnMappingId"
              className="text-sm font-medium"
            >
              Column Mapping *
            </label>
            <select
              id="import-columnMappingId"
              value={columnMappingId}
              disabled={loadingMappings}
              onChange={(e) => {
                setColumnMappingId(e.target.value);
                setPreviewData(null);
                setFileError(null);
              }}
              className={INPUT_CLASS}
            >
              <option value="">
                {loadingMappings
                  ? "Loading mappings..."
                  : "Select a mapping template"}
              </option>
              {mappings.map((mapping) => (
                <option key={mapping.id} value={mapping.id}>
                  {mapping.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="import-file" className="text-sm font-medium">
            File (.csv or .xlsx, max 50 MB) *
          </label>
          <div className="flex flex-wrap items-center gap-3 rounded-lg border border-dashed border-border bg-muted/30 p-4">
            <FileSpreadsheet className="size-5 text-muted-foreground shrink-0" />
            <input
              id="import-file"
              type="file"
              accept=".csv,.xlsx"
              onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
              className="text-sm text-foreground file:mr-3 file:rounded-md file:border file:border-border file:bg-card file:px-3 file:py-1.5 file:text-xs file:font-medium hover:file:bg-muted"
            />
            {file && (
              <span className="text-xs text-muted-foreground font-mono">
                {(file.size / 1024).toFixed(1)} KB
              </span>
            )}
          </div>
          {fileError && (
            <p role="alert" className="text-xs text-destructive">
              {fileError}
            </p>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 pt-2">
          <Button
            type="button"
            variant="outline"
            disabled={isPreviewing || !file || !columnMappingId}
            onClick={() => void handlePreview()}
          >
            {isPreviewing ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Generating Preview...
              </>
            ) : (
              <>
                <Eye className="size-4" />
                Preview Mapping
              </>
            )}
          </Button>

          {previewData && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="size-4" />
              Format: {previewData.format} · {previewData.rawRows.length} sample
              row(s) validated
            </span>
          )}
        </div>

        {previewData && (
          <div className="space-y-3 border border-border rounded-lg overflow-hidden">
            <div className="flex items-center justify-between bg-muted/50 px-4 py-2 border-b border-border">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                File Preview
              </span>
              <div className="inline-flex rounded-md border border-border bg-card p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setPreviewTab("mapped")}
                  className={`rounded px-2.5 py-1 font-medium transition-colors ${
                    previewTab === "mapped"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Mapped Rows
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewTab("raw")}
                  className={`rounded px-2.5 py-1 font-medium transition-colors ${
                    previewTab === "raw"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  Raw Rows
                </button>
              </div>
            </div>

            <div className="overflow-x-auto max-h-60">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-muted/30 border-b border-border text-muted-foreground font-mono">
                    {activeColumns.map((col) => (
                      <th key={col} className="px-3 py-2 whitespace-nowrap">
                        {col}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {activeRows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-muted/30">
                      {activeColumns.map((col) => (
                        <td
                          key={col}
                          className="px-3 py-2 whitespace-nowrap font-mono"
                        >
                          {row[col] == null ? "—" : String(row[col])}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-4 border-t border-border">
          <Button type="button" variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={isUploading || !file || !columnMappingId}
            onClick={() => void handleUpload(false)}
          >
            {isUploading ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="size-4" />
                Start Import
              </>
            )}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
