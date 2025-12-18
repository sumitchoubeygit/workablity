import { SHEET_URLS } from '../constants';
import { DataSet, SheetType } from '../types';
import { parseComplexCSV } from './csvParser';

export const fetchAllData = async (): Promise<Record<SheetType, DataSet>> => {
  const [lcRes, nonLcRes, tlRes] = await Promise.all([
    fetch(SHEET_URLS.LC_WISE),
    fetch(SHEET_URLS.NON_LC_WISE),
    fetch(SHEET_URLS.TL_WISE)
  ]);

  const lcText = await lcRes.text();
  const nonLcText = await nonLcRes.text();
  const tlText = await tlRes.text();

  return {
    LC_WISE: parseComplexCSV(lcText, 'Lead Workability LC Wise'),
    NON_LC_WISE: parseComplexCSV(nonLcText, 'Lead Workability Non LC Wise'),
    TL_WISE: parseComplexCSV(tlText, 'Lead Workability TL Wise')
  };
};
