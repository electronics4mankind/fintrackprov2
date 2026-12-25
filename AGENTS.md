# Architecture

- Keep authenticated feature pages in `src/pages`, shared app chrome in `src/components/layout`, and reusable financial calculations in `src/lib` so views and testable rules stay separated.
- Keep stored budget totals synchronized with transaction changes inside the database so deletion and totals remain consistent together.