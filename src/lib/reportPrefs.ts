// LocalStorage-backed report page preferences.
// Header + exports read from the same store so they cannot drift.

export type SortField = 'date' | 'amount' | 'category';
export type SortOrder = 'asc' | 'desc';
export type DatePreset = 'today' | 'week' | 'month' | 'year' | 'custom';
export type CsvDelimiter = ',' | ';' | '\t' | '|';

export interface ReportPrefs {
  datePreset: DatePreset;
  customFrom?: string; // ISO
  customTo?: string;
  typeFilter: 'all' | 'income' | 'expense';
  categoryFilter: string;
  sortField: SortField;
  sortOrder: SortOrder;
  csvDelimiter: CsvDelimiter;
  csvBom: boolean;
}

const KEY = 'fintrack:reportPrefs:v1';

const DEFAULTS: ReportPrefs = {
  datePreset: 'month',
  typeFilter: 'all',
  categoryFilter: 'all',
  sortField: 'date',
  sortOrder: 'desc',
  csvDelimiter: ',',
  csvBom: true,
};

export const loadReportPrefs = (): ReportPrefs => {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULTS;
    return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    return DEFAULTS;
  }
};

export const saveReportPrefs = (prefs: Partial<ReportPrefs>) => {
  try {
    const merged = { ...loadReportPrefs(), ...prefs };
    localStorage.setItem(KEY, JSON.stringify(merged));
  } catch {
    /* ignore quota */
  }
};

export const DELIMITER_LABELS: Record<CsvDelimiter, string> = {
  ',': 'Comma (,)',
  ';': 'Semicolon (;)',
  '\t': 'Tab',
  '|': 'Pipe (|)',
};
