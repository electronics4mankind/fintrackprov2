# Implementation Plan

Seven independent workstreams. I'll implement all in one pass unless you want to trim scope.

## 1. Custom Categories (Income & Expense)
- New table `public.custom_categories` (id, user_id, type: 'income'|'expense', label, icon, created_at) with RLS + GRANTs.
- Category management UI in **Settings → Categories** (list, add, rename, delete). Cannot delete built-ins; renames of built-ins stored as overrides.
- Merge custom + built-in categories everywhere they're read (Transaction modal, filters, reports, charts) via a `useCategories()` hook.

## 2. Dashboard "9M" toggle
- Add `9M` between `6M` and `12M` in `MonthlyComparisonChart` range selector. Data slice = last 9 months.

## 3. Redesigned Bottom Nav (per screenshot)
- 5 tabs: Search • Reports • **Home** (raised circular emerald button, elevated above the bar) • Budgets • More.
- Dark bar with concave notch behind the Home FAB; text labels below icons.
- Update `BottomNav.tsx`; keep existing routes and the "More" bottom sheet.

## 4. Report Preview — format-accurate tabs
- Rework `ReportPreviewDialog` to have tabs: **PDF | Excel | CSV | JSON**.
- Each tab renders the exact rows/columns/widths/typography/footer the corresponding exporter emits (using shared column config so preview + export cannot drift).
- Extract column definitions into `src/lib/reportColumns.ts`; PDF, Excel, CSV, preview all import it.
- CSV/JSON tabs show a monospaced raw-text preview of the actual generated string.
- Footer credit line rendered inside PDF/Excel preview panes.

## 5. CSV Export Options
- In the CSV tab: delimiter select (`,` `;` `\t` `|`) and "Include UTF-8 BOM" toggle.
- Persist choices; regenerate preview live; Export uses same options.

## 6. Persisted Report Settings
- New `src/lib/reportPrefs.ts` — localStorage-backed store for: date range (preset + custom from/to), sort, filters, CSV delimiter, BOM flag.
- `Reports.tsx` hydrates on mount and writes on change. Header + exports read from the same store.
- Currency label already global via existing currency context — just ensure Reports subscribes.

## 7. formatSafeAmount test suite
- `src/test/currency-format.test.ts` covering: ₹/₨/৳/₦ → ISO prefix (no `¹`), €/£/¥/$ preserved, negatives with parentheses/minus, zero, large numbers, CSV round-trip contains no `â‚¹` sequence, BOM presence toggle.
- Run via existing vitest config.

## Technical notes
- Files touched (new): `custom_categories` migration, `useCategories.ts`, `Settings/CategoriesManager.tsx`, `reportColumns.ts`, `reportPrefs.ts`, `currency-format.test.ts`.
- Files touched (edit): `BottomNav.tsx`, `MonthlyComparisonChart.tsx`, `ReportPreviewDialog.tsx`, `Reports.tsx`, `reportPdfExport.ts`, `reportExcelExport.ts`, transaction modal + category selectors.
- No backend changes beyond the single new table.

Reply **go** to build all 7, or list the numbers you want (e.g. "2, 3, 5 only").
