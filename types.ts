
export interface DataMetrics {
  leads: number;
  called: number;
  notCalled: number;
}

export interface CategoryMetrics {
  [categoryName: string]: DataMetrics;
}

export interface DataRow {
  id: string;
  tlName: string;
  lcName?: string; // Optional because TL wise sheet might not have it
  metrics: CategoryMetrics;
  totalLeads: number;
  totalCalled: number;
  totalNotCalled: number;
}

export interface DataSet {
  name: string;
  lastUpdated: Date;
  rows: DataRow[];
  totals: DataMetrics; // Overall totals for the sheet
  categories: string[]; // Ordered list of category names found in the sheet
  categoryTotals: CategoryMetrics; // Aggregated totals for each category
}

export type SheetType = 'LC_WISE' | 'NON_LC_WISE' | 'TL_WISE';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
  isThinking?: boolean;
}
