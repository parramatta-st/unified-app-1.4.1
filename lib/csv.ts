import Papa from 'papaparse';

export async function fetchCSV<T=any>(url: string): Promise<T[]> {
  const text = await (await fetch(url, { cache: 'no-store' })).text();
  const res = Papa.parse<T>(text.trim(), { header: true, skipEmptyLines: true });
  if (res.errors?.length) {
    console.warn('CSV parse errors', res.errors.slice(0,3));
  }
  return (res.data || []).filter(Boolean) as unknown as T[];
}
