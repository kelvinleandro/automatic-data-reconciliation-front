// Shared API Contract Types & Enums (mirroring sdd/api.md V1)

export const USER_ROLES = ["ADMIN", "ANALYST", "VIEWER"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const IMPORT_SOURCE_TYPES = [
  "BANK_STATEMENT",
  "FINANCIAL_REPORT",
] as const;
export type ImportSourceType = (typeof IMPORT_SOURCE_TYPES)[number];

export const MOVEMENT_TYPES = ["PAYABLE", "RECEIVABLE", "GENERAL"] as const;
export type MovementType = (typeof MOVEMENT_TYPES)[number];

export const IMPORT_JOB_STATUSES = [
  "PENDING",
  "QUEUED",
  "PROCESSING",
  "NORMALIZED",
  "RECONCILING",
  "COMPLETED",
  "FAILED",
] as const;
export type ImportJobStatus = (typeof IMPORT_JOB_STATUSES)[number];

export const RECONCILIATION_RUN_STATUSES = [
  "QUEUED",
  "PROCESSING",
  "COMPLETED",
  "FAILED",
] as const;
export type ReconciliationRunStatus =
  (typeof RECONCILIATION_RUN_STATUSES)[number];

export const MATCH_CARDINALITIES = [
  "ONE_TO_ONE",
  "ONE_TO_MANY",
  "MANY_TO_ONE",
] as const;
export type MatchCardinality = (typeof MATCH_CARDINALITIES)[number];

export const MATCH_TYPES = [
  "EXACT",
  "NEAR_AMOUNT",
  "NEAR_DATE",
  "APPROXIMATE",
  "AGGREGATE",
  "CURRENCY_MISMATCH",
  "MANUAL",
] as const;
export type MatchType = (typeof MATCH_TYPES)[number];

export const MATCH_STATUSES = [
  "AUTO_MATCHED",
  "SUGGESTED",
  "AMBIGUOUS",
  "MANUAL_MATCHED",
  "REJECTED",
] as const;
export type MatchStatus = (typeof MATCH_STATUSES)[number];

export const DIVERGENCE_TYPES = [
  "AMOUNT_MISMATCH",
  "DATE_MISMATCH",
  "MISSING_IN_BANK",
  "MISSING_IN_ERP",
  "POSSIBLE_DUPLICATE",
  "AMBIGUOUS_MATCH",
  "AGGREGATE_SUGGESTION",
  "CURRENCY_MISMATCH",
] as const;
export type DivergenceType = (typeof DIVERGENCE_TYPES)[number];

export const DIVERGENCE_STATUSES = [
  "OPEN",
  "IN_REVIEW",
  "RESOLVED",
  "IGNORED",
] as const;
export type DivergenceStatus = (typeof DIVERGENCE_STATUSES)[number];

export const DATE_FORMATS = ["YYYY-MM-DD", "DD/MM/YYYY", "AUTO"] as const;
export type DateFormat = (typeof DATE_FORMATS)[number];

export const NUMBER_FORMATS = ["EN_US", "PT_BR", "AUTO"] as const;
export type NumberFormat = (typeof NUMBER_FORMATS)[number];

export type ExportFormat = "csv" | "xlsx";

// Common Envelopes

export interface ErrorDetail {
  path: string;
  message: string;
}

export interface StandardErrorResponse {
  statusCode: number;
  error: string;
  message: string;
  requestId?: string;
  timestamp?: string;
  path?: string;
  details?: ErrorDetail[];
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

// 2. Auth & 3. Users

export interface UserResponse {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSessionResponse {
  accessToken: string;
  user: UserResponse;
}

export interface BackendAuthResponse extends AuthSessionResponse {
  refreshToken: string;
}

export interface CreateUserDto {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface UpdateUserDto {
  name?: string;
  role?: UserRole;
  isActive?: boolean;
  password?: string;
}

// 4. Column Mappings

export interface MappingColumns {
  transactionDate: string;
  amount: string;
  currencyCode: string;
  referenceCode?: string;
  externalId?: string;
  clearingDate?: string;
  counterparty?: string;
  description?: string;
  direction?: string;
}

export interface MappingConfig {
  columns: MappingColumns;
  dateFormat: DateFormat;
  numberFormat: NumberFormat;
}

export interface CreateColumnMappingDto {
  name: string;
  sourceType: ImportSourceType;
  movementType: MovementType;
  mappingConfig: MappingConfig;
}

export type UpdateColumnMappingDto = Partial<CreateColumnMappingDto>;

export interface ColumnMappingResponse {
  id: string;
  name: string;
  sourceType: ImportSourceType;
  movementType: MovementType;
  mappingConfig: MappingConfig;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

// 5. Data Imports

export interface ImportPreviewResponse {
  format: string;
  headers: string[];
  rawRows: Record<string, string | number | null>[];
  mappedRows?: Record<string, string | number | null>[];
}

export interface ImportJobResponse {
  id: string;
  fileName: string;
  fileHash: string;
  mimeType: string;
  storageKey: string;
  sourceType: ImportSourceType;
  movementType: MovementType;
  columnMappingId: string;
  status: ImportJobStatus;
  totalRows: number;
  processedRows: number;
  errorRows: number;
  errorSummary: Record<string, unknown> | string | null;
  uploadedBy: string;
  createdAt: string;
  completedAt: string | null;
}

// 6. Normalized Transactions

export interface NormalizedTransactionResponse {
  id: string;
  importJobId: string;
  rowNumber: number;
  sourceType: ImportSourceType;
  movementType: MovementType;
  externalId: string | null;
  transactionDate: string;
  clearingDate: string | null;
  referenceCode: string | null;
  referenceCodeNormalized: string | null;
  currencyCode: string;
  amountCents: string;
  direction: string;
  counterpartyOriginal: string | null;
  counterpartyNormalized: string | null;
  descriptionOriginal: string | null;
  descriptionNormalized: string | null;
  fingerprint: string;
  createdAt: string;
}

// 7. Reconciliation Configs

export interface RulesWeights {
  referenceExact: number;
  amountExact: number;
  amountWithinTolerance: number;
  dateExact: number;
  dateWithinWindow: number;
  counterpartySimilarity: number;
  descriptionSimilarity: number;
}

export interface CreateReconciliationConfigDto {
  name: string;
  autoMatchThreshold: number;
  suggestionThreshold: number;
  amountTolerancePercent: number;
  dateWindowDays: number;
  enableOneToMany: boolean;
  maxAggregateGroupSize: number;
  isActive: boolean;
  rulesWeights: RulesWeights;
}

export type UpdateReconciliationConfigDto =
  Partial<CreateReconciliationConfigDto>;

export interface ReconciliationConfigResponse
  extends CreateReconciliationConfigDto {
  id: string;
  createdAt: string;
  updatedAt: string;
}

// 8. Reconciliation Runs & Matches

export interface CreateReconciliationRunDto {
  periodStart: string;
  periodEnd: string;
  configId?: string;
  bankImportJobId?: string;
  financialImportJobId?: string;
}

export interface ReconciliationRunSummary {
  bankTransactions?: number;
  financialTransactions?: number;
  autoMatchedCount?: number;
  suggestedCount?: number;
  ambiguousCount?: number;
  unmatchedBankCount?: number;
  unmatchedFinancialCount?: number;
  divergencesCreated?: number;
  [key: string]: number | string | undefined;
}

export interface ReconciliationRunResponse {
  id: string;
  configId: string;
  periodStart: string;
  periodEnd: string;
  bankImportJobId: string | null;
  financialImportJobId: string | null;
  status: ReconciliationRunStatus;
  summary: ReconciliationRunSummary | null;
  triggeredBy: string;
  createdAt: string;
  completedAt: string | null;
}

export interface ReconciliationMatchItem {
  id: string;
  transactionId: string;
  side: ImportSourceType;
  isActive: boolean;
}

export interface ReconciliationMatchResponse {
  id: string;
  runId: string;
  cardinality: MatchCardinality;
  matchType: MatchType;
  status: MatchStatus;
  confidenceScore: number;
  amountVarianceCents: string | null;
  amountVariancePercent: number | null;
  dateVarianceDays: number | null;
  matchedRules: string[];
  decidedBy: string | null;
  justification: string | null;
  items: ReconciliationMatchItem[];
  createdAt: string;
  updatedAt: string;
}

// 9. Divergences

export interface DivergenceResponse {
  id: string;
  runId: string;
  matchId: string | null;
  primaryTransactionId: string | null;
  type: DivergenceType;
  status: DivergenceStatus;
  assignedTo: string | null;
  justification: string | null;
  resolvedBy: string | null;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ManualMatchDto {
  runId: string;
  bankTransactionIds: string[];
  financialTransactionIds: string[];
  justification: string;
}

export interface ManualMatchResponse {
  matchId: string;
  cardinality: MatchCardinality;
  status: MatchStatus;
  crossCurrency: boolean;
  amountVarianceCents: string | null;
  amountVariancePercent: number | null;
  bankTransactionIds: string[];
  financialTransactionIds: string[];
}

// 10. Reports

export interface CurrencyReportBreakdown {
  currencyCode: string;
  bankTransactionCount: number;
  financialTransactionCount: number;
  bankTotalCents: string;
  financialTotalCents: string;
  reconciledBankCents: string;
  reconciledFinancialCents: string;
  pendingDifferenceCents: string;
}

export interface ReconciliationReportResponse {
  scope: {
    runId: string | null;
    periodStart: string | null;
    periodEnd: string | null;
  };
  totals: {
    bankTransactions: number;
    financialTransactions: number;
    autoMatchedCount: number;
    manualMatchedCount: number;
    totalReconciledMatches: number;
    reconciliationRatePercent: number;
    totalDivergences: number;
  };
  byCurrency: CurrencyReportBreakdown[];
  divergencesByType: Partial<Record<DivergenceType, number>>;
  divergencesByStatus: Partial<Record<DivergenceStatus, number>>;
}

// 11. Audit Logs

export interface AuditLogResponse {
  id: string;
  actorUserId: string | null;
  action: string;
  entityType: string;
  entityId: string | null;
  metadata?: Record<string, unknown> | null;
  details?: Record<string, unknown> | null;
  ipAddress?: string | null;
  createdAt: string;
}
