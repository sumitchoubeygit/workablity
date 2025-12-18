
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
  lcName?: string;
  metrics: CategoryMetrics;
  totalLeads: number;
  totalCalled: number;
  totalNotCalled: number;
}

export interface DataSet {
  name: string;
  lastUpdated: Date;
  rows: DataRow[];
  totals: DataMetrics;
  categories: string[];
  categoryTotals: CategoryMetrics;
}

export type SheetType = 'LC_WISE' | 'NON_LC_WISE' | 'TL_WISE';

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
  isThinking?: boolean;
}

export const SHEET_URLS = {
  LC_WISE: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRSVGiOXi_MZMH7-L_wRpdYFi0qOVHEvPzz4dYywi1yfEIUj0uXGH0N1UiYlkh81Q5I6fb30Jpkb8Gd/pub?gid=1143154046&single=true&output=csv",
  NON_LC_WISE: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRSVGiOXi_MZMH7-L_wRpdYFi0qOVHEvPzz4dYywi1yfEIUj0uXGH0N1UiYlkh81Q5I6fb30Jpkb8Gd/pub?gid=1876356172&single=true&output=csv",
  TL_WISE: "https://docs.google.com/spreadsheets/d/e/2PACX-1vRSVGiOXi_MZMH7-L_wRpdYFi0qOVHEvPzz4dYywi1yfEIUj0uXGH0N1UiYlkh81Q5I6fb30Jpkb8Gd/pub?gid=1855738914&single=true&output=csv"
};

export const COLORS = {
  primary: '#6366f1',
  secondary: '#22d3ee',
  accent: '#f472b6',
  background: '#0f172a',
  surface: '#1e293b',
  text: '#f8fafc',
  success: '#10b981',
  warning: '#f59e0b',
  error: '#ef4444',
  chart: ['#6366f1', '#8b5cf6', '#d946ef', '#f43f5e', '#f97316', '#eab308', '#10b981', '#06b6d4', '#3b82f6']
};
