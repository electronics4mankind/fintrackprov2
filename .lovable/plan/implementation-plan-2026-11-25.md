# Implementation Plan

## 1. Desktop navigation
- Replace the desktop bottom bar with a collapsible left sidebar inspired by the uploaded reference and styled with FinTrack's existing theme tokens.
- Keep the bottom navigation and More Options sheet on mobile; add Investment immediately after Emergency Fund.
- Include clear active-route states and a persistent collapse control.

## 2. Investment dashboard
- Add a dedicated authenticated `/investments` page using the existing owner-scoped `investment_holdings` table.
- Show portfolio totals, gain/loss, monthly contributions, and a scannable holdings list.
- Support adding, editing, and deleting holdings across the existing investment categories.

## 3. Rainbow ring
- Correct the avatar ring's stacking and masking so its thin rainbow border is visible and moves around the full circle.
- Preserve the global running-light switch and reduced-motion behavior.

## Technical details
- Reuse the existing shadcn sidebar, currency formatter, investment table, and route SEO registry; no schema change is planned.
