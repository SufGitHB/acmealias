# Frontend

Two Angular apps and the code they share, in one Angular workspace (`angular.json`).

| Project | What it is | Served at (dev stack) |
| --- | --- | --- |
| `projects/console` | the customer console | `console.localhost` |
| `projects/admin` | the staff console (read-only, across accounts) | `admin.localhost` |
| `projects/shared` | the kit, the shell, the session, models and the staff tables, imported as `@acme/shared` | — |

## The kit

`projects/shared/src/kit/` holds the design tokens, the stylesheets (`kit/styles/`) and the small
components both apps are built from: dialogs, menus, tooltips, pager, field, toggle, icon, and so on.
There is no component library.

It started as a copy of the idp's kit, `../idp/frontend/projects/kit`, adapted for acmealias. It is
**owned here and not kept in sync**: change it freely, and do not copy idp changes back in by habit.

Rules:

- **Tokens only.** Colours, spacing and type come from the CSS custom properties in
  `kit/styles/_tokens.scss` (`--color-surface`, `--space-4`, `--font-size-m`, …). No hex colours in
  component styles or `styles.scss`; `scripts/test.sh` fails on one.
- **`kit/icons.ts` is append-only.** Icons are Lucide, imported by name. Add a key to `ICONS`;
  never rename or remove one, because the names are used across both apps.
- **Tables use `kit-table` with a `<colgroup>`.** Fixed column widths, so a table does not jump when
  its rows change.

## Commands

From `frontend/`:

```bash
npx ng test console --watch=false   # also: shared, admin (Vitest in jsdom, no browser)
npx eslint projects
npx ng build console                # also: admin
```

The build output goes to `../backend/internal/webui/dist/console` and `…/dist/admin`, which the Go
binary embeds. `scripts/test.sh` at the repository root runs the Go tests and all three frontend
test projects.
