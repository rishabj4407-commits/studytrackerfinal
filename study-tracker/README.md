# PrepPilot

A dark-glassmorphism, offline-first exam-prep PWA for CA Inter students —
tasks, backlog tracking, tests, analytics, calendar, and a study timer,
all stored locally (IndexedDB via Dexie), no backend required.

## Run it locally

```bash
npm install
npm run dev
```

Then open the printed `localhost` URL.

```bash
npm run build     # production build + service worker
npm run preview   # serve the production build locally
```

⚠️ **Heads up:** this has been written and reviewed without ever running
`npm install` or a real build (the sandbox it was built in has no network
access) — if anything doesn't compile, it's most likely a small
import/type mismatch. Flag it and it'll get fixed in the next pass.

## Status

Built in phases. The original 8-phase foundation (routing, tasks,
dashboard, analytics, tests, calendar/timer/planner, settings) is done.
On top of that, a second round of changes has been implemented:

### Done in this round — Undo/Redo + Action History

- **Global Undo/Redo**, persisted in IndexedDB, survives a refresh or
  app restart. Buttons live in the desktop sidebar and the mobile/iPad
  header (`UndoRedoControls.tsx`), so they're reachable from any page.
- **Command-pattern history, not snapshots**: every undoable action
  stores only the minimal diff needed to reverse/reapply it (an
  inserted/deleted record, a changed field or two, or — for bulk
  actions like Excel import, bulk delete, or the smart planner's
  redistribution — a list of affected ids with their before/after
  values). Nothing ever snapshots the whole database. See
  `src/lib/history.ts` for the ~11 generic ops
  (`tasks.put`/`.remove`/`.patch`/the `Many` bulk variants,
  `subjects.renameCascade`, `tests.*`, `settings.patch`) every
  higher-level action decomposes into.
- **Single cursor design**: history is one ordered log with a cursor
  (`AppSettings.historyCursorSeq`) pointing at the last-applied command.
  Undo walks it back one step (applying that command's inverse); redo
  walks it forward. Doing something new after undoing discards the
  abandoned "redo branch," same as any editor. Capped at the most
  recent 50 commands.
- **Covers**: tasks (add/edit/delete/complete/duplicate/bulk-delete/
  delete-all/Excel import), subjects (add/rename-cascade/delete), tests
  (add/edit/delete/duplicate/record result), and the smart planner's
  backlog redistribution. Settings changes (general fields, motivation
  toggle) are recorded from `Settings.tsx` itself rather than inside the
  shared `updateSettings()` helper, so internal bookkeeping writes
  (daily quote rotation, the history cursor itself) don't accidentally
  become undoable actions. Calendar has no separate history entries
  since its interactions (completing a task, redistributing backlog)
  reuse the task/planner commands above.
- **Settings → Action History**: last 50 actions, searchable, filterable
  by type, each showing an icon + subject + lecture + date/time
  (`ActionHistoryPanel.tsx`). "Restore" on any entry jumps straight to
  that point in history (walking undo/redo under the hood as many steps
  as it takes), rather than requiring repeated manual undo clicks.

### Done in this round — everything else

- **Rebrand**: renamed Study Tracker → **PrepPilot** everywhere (title,
  manifest, sidebar, icons, favicon, splash screen). Logo is an original
  mark — an open book with an upward arrow through the spine, in amber +
  indigo — used for the favicon, PWA icons (192/512/maskable), Apple
  touch icon, and an in-app splash screen (shown instantly via plain
  HTML/CSS in `index.html` before the JS bundle loads, then removed by
  `main.tsx` — more reliable across devices than the fragile
  per-device `apple-touch-startup-image` approach).
- **Dashboard simplified**: now shows exactly four things — Overall
  Progress, Today's Tasks, Backlog, and a daily motivation quote.
  Weekly trend, the old stat-card grid, "Upcoming", and the recent
  activity feed were removed per the new spec. Future-dated tasks never
  appear here.
- **6 AM backlog rule**: a task stays "Today's Task" until 6:00 AM the
  *next* day, not midnight — see `getEffectiveTodayDate()` in
  `src/lib/backlog.ts`. Example: a task dated Aug 1 is still "Today's
  Task" at Aug 2, 5:59 AM, and becomes "Backlog" at Aug 2, 6:00 AM. Uses
  device local time. This one function is the single source of truth for
  today/backlog/upcoming classification everywhere in the app (dashboard,
  tasks list, calendar, planner).
- **Today's Tasks**: shows subject, lecture/task name, duration, status,
  and a complete-toggle button; pending sorts before completed.
- **Backlog**: its own section, shows the original scheduled date, never
  mixed with Today's Tasks.
- **Excel import fixes**: two real timezone/date bugs fixed in
  `src/lib/excelImport.ts` — (1) date-typed cells from SheetJS are UTC
  midnight internally, so they're now read via UTC getters instead of a
  local-timezone formatter, which was shifting some dates by a day; (2)
  ambiguous `DD/MM/YYYY` vs `MM/DD/YYYY` strings now try DD/MM first
  (this app's primary audience is India), so "02/08/2025" resolves to
  2 Aug, not Feb 8. Also added Excel serial-date support and pre-import
  validation (empty rows, missing subject, unparseable dates, duplicate
  lecture/task entries) — the import dialog now shows a breakdown of
  skipped rows by reason before you confirm.
- **Bulk task management**: Select mode on the Tasks page — Select
  all/Deselect all, Delete selected, Delete all (each with a
  confirmation prompt). Added a date filter alongside the existing
  subject/status filters and search.
- **Settings cleaned up**: Appearance section removed (it only ever
  toggled a theme that doesn't exist yet); kept General, Subjects, and
  Motivation.
- **250+ offline motivation quotes** (`src/lib/quotes.ts`), all original.
  One quote is shown per calendar day — picked from a shuffled "deck" of
  every quote index, persisted in settings so it's stable across
  reopens; once the deck is empty (every quote shown once), it reshuffles
  a fresh one, so nothing repeats until the full set has cycled through.
- **Bug fixes found along the way**: `ImportExcelDialog.tsx` was still
  reading a `result.skipped` field that no longer existed after the
  validation rewrite (a broken/uncompilable reference) — rewritten to
  show the new grouped `issues` list instead. Removed two now-orphaned
  components (`StatCardGrid.tsx`, `ActivityFeed.tsx`) left over from the
  old dashboard design. The smart planner's redistribution window and
  the Excel import's blank-date fallback now both anchor on the same
  6 AM-aware "today" instead of raw calendar time, for consistency.

### Not done yet — planned next

- **Performance pass**: dashboard rendering, planner, Excel import, and
  IndexedDB queries haven't been profiled yet; the Tasks list has no
  virtualization, so very large task counts (thousands+) may render
  slowly. Undo/redo's bulk ops (`tasks.putMany`/`removeMany`) also
  haven't been tested against large datasets.

## Notes for going fully offline in production

- **Fonts**: `index.html` currently loads Fraunces/Inter/JetBrains Mono
  from Google Fonts for dev convenience. Before shipping, self-host the
  three `.woff2` files under `public/fonts/` and replace the `<link>`
  tags with local `@font-face` rules — otherwise first load requires
  network.
- **Service worker**: generated by `vite-plugin-pwa` at build time
  (`npm run build`), not hand-written — config lives in `vite.config.ts`.
- **Data**: 100% local via IndexedDB (Dexie). Nothing here talks to a
  server, so there's no sync/offline-conflict logic to write.
