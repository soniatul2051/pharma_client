import { apiClient, unwrap, type PaginatedResult } from '@/shared/lib/apiClient';

/**
 * Accounting API client — thin wrapper over the (already-complete) backend
 * double-entry ledger at /api/v1/accounting. Every endpoint here maps 1:1 to a
 * handler in pharma_backend/src/modules/accounting; no business logic lives in
 * the client. All routes are gated by requireFeature("accounting_ui") +
 * FINANCE_ROLES on the server.
 */

export type AccountType = 'asset' | 'liability' | 'equity' | 'income' | 'expense';

export interface Account {
  _id: string;
  code: string;
  name: string;
  type: AccountType;
  isSystemAccount: boolean;
  isActive: boolean;
}

export interface JournalLine {
  accountId: string;
  accountCode: string;
  accountName: string;
  debit: number;
  credit: number;
}

export interface JournalEntry {
  _id: string;
  entryNo: string;
  date: string;
  narration: string;
  sourceType: string;
  sourceId?: string;
  branchId?: string;
  lines: JournalLine[];
  totalDebit: number;
  totalCredit: number;
  isManual: boolean;
  createdAt: string;
}

export interface TrialBalanceRow {
  accountId: string;
  code: string;
  name: string;
  type: AccountType;
  debitTotal: number;
  creditTotal: number;
  balance: number;
}

export interface BalanceSheet {
  asOf: string;
  assets: TrialBalanceRow[];
  liabilities: TrialBalanceRow[];
  equity: TrialBalanceRow[];
  totals: { totalAssets: number; totalLiabilities: number; totalEquity: number; netIncome: number };
  balanced: boolean;
  difference: number;
}

export type BankLineStatus = 'unmatched' | 'matched' | 'ignored';

export interface BankStatementLine {
  _id: string;
  accountCode: string;
  importBatchId: string;
  date: string;
  description: string;
  reference?: string;
  amount: number; // signed: + = deposit into bank, - = withdrawal
  status: BankLineStatus;
  matchedJournalEntryId?: string;
  matchedNarration?: string;
  createdAt: string;
}

export interface MatchCandidate {
  entryId: string;
  entryNo: string;
  date: string;
  narration: string;
  amount: number;
}

export interface ImportResult {
  importBatchId: string;
  imported: number;
  matched: number;
  unmatched: number;
}

export type FailedTxStatus = 'unresolved' | 'replayed' | 'dismissed';

export interface FailedTransaction {
  _id: string;
  event: string;
  jobId?: string;
  sourceType?: string;
  sourceId?: string;
  amount?: number;
  failedReason: string;
  attemptsMade: number;
  status: FailedTxStatus;
  resolutionNote?: string;
  resolvedAt?: string;
  createdAt: string;
}

export interface FailedTxList extends PaginatedResult<FailedTransaction> {
  openCount: number;
}

export interface NewJournalLine {
  accountCode: string;
  debit?: number;
  credit?: number;
}

export interface NewJournalEntry {
  branchId?: string;
  date?: string;
  narration: string;
  lines: NewJournalLine[];
}

interface DateRange {
  from?: string;
  to?: string;
  branchId?: string;
}

// ── Chart of accounts ──────────────────────────────────────────────────────
export const listAccounts = () => unwrap<Account[]>(apiClient.get('/accounting/accounts'));

// ── Journals / day book ────────────────────────────────────────────────────
export const getDayBook = (params: DateRange) =>
  unwrap<JournalEntry[]>(apiClient.get('/accounting/reports/day-book', { params }));

export const getJournalEntry = (id: string) =>
  unwrap<JournalEntry>(apiClient.get(`/accounting/journal-entries/${id}`));

export const createJournalEntry = (body: NewJournalEntry) =>
  unwrap<JournalEntry>(apiClient.post('/accounting/journal-entries', body));

// ── Trial balance / balance sheet ──────────────────────────────────────────
export const getTrialBalance = (asOf?: string) =>
  unwrap<TrialBalanceRow[]>(apiClient.get('/accounting/reports/trial-balance', { params: asOf ? { asOf } : {} }));

export const getBalanceSheet = (asOf?: string) =>
  unwrap<BalanceSheet>(apiClient.get('/accounting/reports/balance-sheet', { params: asOf ? { asOf } : {} }));

// ── Bank reconciliation ────────────────────────────────────────────────────
export const importBankStatement = (file: File, accountCode?: string) => {
  const form = new FormData();
  form.append('file', file);
  if (accountCode) form.append('accountCode', accountCode);
  return unwrap<ImportResult>(apiClient.post('/accounting/bank-reconciliation/import', form));
};

export const listBankLines = (params: { status?: BankLineStatus; from?: string; to?: string; importBatchId?: string }) =>
  unwrap<BankStatementLine[]>(apiClient.get('/accounting/bank-reconciliation/lines', { params }));

export const getMatchCandidates = (lineId: string) =>
  unwrap<MatchCandidate[]>(apiClient.get(`/accounting/bank-reconciliation/lines/${lineId}/candidates`));

export const matchBankLine = (lineId: string, journalEntryId: string) =>
  unwrap<BankStatementLine>(apiClient.patch(`/accounting/bank-reconciliation/lines/${lineId}/match`, { journalEntryId }));

export const unmatchBankLine = (lineId: string) =>
  unwrap<BankStatementLine>(apiClient.patch(`/accounting/bank-reconciliation/lines/${lineId}/unmatch`));

export const ignoreBankLine = (lineId: string) =>
  unwrap<BankStatementLine>(apiClient.patch(`/accounting/bank-reconciliation/lines/${lineId}/ignore`));

// ── Failed transactions (dead letter) ──────────────────────────────────────
export const listFailedTransactions = (params: { status?: FailedTxStatus | 'all'; event?: string; page?: number; limit?: number }) =>
  unwrap<FailedTxList>(apiClient.get('/accounting/failed-transactions', { params }));

export const replayFailedTransaction = (id: string) =>
  unwrap<{ jobId: string }>(apiClient.post(`/accounting/failed-transactions/${id}/replay`));

export const dismissFailedTransaction = (id: string, note: string) =>
  unwrap<FailedTransaction>(apiClient.patch(`/accounting/failed-transactions/${id}/dismiss`, { note }));
