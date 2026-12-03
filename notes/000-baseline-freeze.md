# 000 — Project Baseline Freeze & Forensic Match

> **Freeze Timestamp:** 2026-12-03T06:25:26-08:00  
> **App Name:** `Tree View Creator` (`package.json`: `tree-view-creator@1.0.0`)  
> **Baseline Status:** FROZEN prior to Phase-01 Cloudflare Pages & Functions hardening  
> **Verification Rule:** All metrics below were measured directly via `wc -l`, `npm run build`, `npm test`, `npm run lint`, and `bun build`.

---

## PART 1: ENGLISH — FROZEN BASELINE SNAPSHOT

### 1. Exact Frozen File Inventory (29 Source/Config Files — 8,486 Total Lines)

| Category | Exact Path | Lines | Current Role & Baseline Status |
| :--- | :--- | ---: | :--- |
| **Root Manifest** | `/package.json` | 35 | React 19, Vite 8.3, TS 7.0.2, `@cloudflare/workers-types`; missing `cf:*` scripts |
| **Lockfile** | `/bun.lock` | 295 | Lockfile v2; workspace name drift (`"react-example"` on line 6) |
| **Cloudflare Config** | `/wrangler.toml` | 6 | `name = "tree-view-creator"`, `compatibility_date = "2025-04-01"`, `pages_build_output_dir = "dist"` |
| **Vite Config** | `/vite.config.ts` | 62 | React + Tailwind v4 + `copy-unbundled-src-assets` + `DISABLE_HMR` guard |
| **TS (Client)** | `/tsconfig.json` | 28 | Browser DOM config (`"exclude": ["dist", "functions"]`) |
| **TS (Functions)** | `/functions/tsconfig.json` | 14 | Strict Workers config (`"@cloudflare/workers-types"`) |
| **HTML Entry** | `/index.html` | 23 | SPA shell + OG/Twitter meta + fonts; missing `<link rel="icon">` |
| **AI Studio Meta** | `/metadata.json` | 6 | `"name": "Tree View Creator"`, `"majorCapabilities": ["MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API"]` |
| **Edge Headers** | `/public/_headers` | 10 | Global security headers + `/assets/*` immutable + `/index.html` no-cache |
| **Legacy Leak File** | `/public/assets/aistudio/Tree_Creator_a58fa798.html` | 592 | Unreferenced v1 HTML prototype copied into `dist/assets/aistudio/` |
| **Env Template** | `/.env.example` | 14 | `GEMINI_API_KEY`, `APP_URL`, `GITHUB_TOKEN` (no `.dev.vars.example` yet) |
| **Node Version** | `/.nvmrc` | 1 | `22` |
| **Git Ignore** | `/.gitignore` | 11 | Ignores `dist/`, `.env*`, `.dev.vars`, `.wrangler/`, `.playwright-cli/` |
| **Functions MW** | `/functions/api/_middleware.ts` | 41 | `OPTIONS` handler + `API_HEADERS` + 500 catch |
| **Health API** | `/functions/api/health.ts` | 20 | `GET /api/health` |
| **GitHub API Proxy** | `/functions/api/github-tree.ts` | 167 | `GET /api/github-tree` |
| **Client Entry** | `/src/main.tsx` | 5 | `createRoot(...).render(<App />)` |
| **Global CSS** | `/src/index.css` | 29 | Tailwind v4 + `.dark` `@custom-variant` |
| **App Shell** | `/src/App.tsx` | 1,724 | Workspaces, shortcuts, undo/redo, batch ops, export/import, `+ Docs` |
| **Export Client** | `/src/utils/exportClient.ts` | 192 | File downloads, 2x PNG canvas export, `deflate-raw` share hash |
| **Tree Engine** | `/src/utils/treeEngine.ts` | 2,064 | Pure tree model, 180+ exts, exporters, ZIP, `addDocsToFolders`, parsers |
| **Unit Tests** | `/src/utils/treeEngine.test.ts` | 465 | 15 tests (`node:test`) |
| **Components (7)** | `/src/components/Toolbar.tsx` | 516 | Header toolbar + single right-aligned Export dropdown |
| | `/src/components/TreeRow.tsx` | 654 | Recursive row, drag-drop, inline rename/comment, 28 glyphs |
| | `/src/components/ContextMenu.tsx` | 437 | Root, single, and batch right-click menus |
| | `/src/components/ImportModal.tsx` | 689 | 4-tab modal (Templates, Paste/JSON, Local Folder, GitHub Repo) |
| | `/src/components/WorkspaceSwitcher.tsx` | 172 | Multi-project workspace switcher |
| | `/src/components/MoveToModal.tsx` | 111 | Batch move destination modal |
| | `/src/components/ShortcutsModal.tsx` | 103 | Keyboard shortcut modal |

### 2. Baseline Verification Proof (Measured Prior to Any Edits)

- `npm run build` (`vite build`): `1669 modules transformed`, built in `752ms`. Output inside `dist/`: `index.html` (`1.57 kB`), `assets/index-C2pxISqP.css` (`31.84 kB`), `assets/rolldown-runtime-Dl_DZoUm.js`, `assets/vendor-icons-IYZI0FoG.js`, `assets/index-DSRYLGPG.js`, `assets/vendor-react-dRPDNkXH.js`, `_headers`, **and unintended `assets/aistudio/Tree_Creator_a58fa798.html`**.
- `npm test`: **15/15 tests passed** (`duration_ms 456.27`).
- `npm run lint`: `tsc --noEmit && tsc -p functions/tsconfig.json --noEmit` — **0 errors**.
- `bun build functions/api/*.ts`: **3 modules bundled in 144ms** (`_middleware.js`, `health.js`, `github-tree.js`).
- `wrangler`: `wrangler not installed` (`node v22.23.5`, `bun 1.4.5`).

### 3. Baseline ↔ Forensic Audit Match Matrix

| Baseline Artifact | Forensic Report Cross-Ref | Match Status |
| :--- | :--- | :--- |
| `/public` lacks `_routes.json` & `favicon` | `F-01`, `F-06` in `001-forensic-bug-report-and-scope-lock.md` | **MATCHED** |
| `/public/assets/aistudio/Tree_Creator_a58fa798.html` enters `dist/assets/` | `F-02` in `001-forensic-bug-report-and-scope-lock.md` | **MATCHED** |
| `/functions/api/` lacks `[[route]].ts` & method guards | `F-03` in `001-forensic-bug-report-and-scope-lock.md` | **MATCHED** |
| `/functions/api/_middleware.ts` CORS & `Allow-Methods` mismatch | `F-04` in `001-forensic-bug-report-and-scope-lock.md` | **MATCHED** |
| `/functions/api/github-tree.ts` timeout, `.json()` guard, cache, regex | `F-05` in `001-forensic-bug-report-and-scope-lock.md` | **MATCHED** |
| `/package.json`, `/bun.lock`, `/.env.example` lack `cf:*` & `.dev.vars.example` | `F-07` in `001-forensic-bug-report-and-scope-lock.md` | **MATCHED** |
| `/src/components/` has 0 Settings modals; all UI in Workspace/Task | `F-08` in `006-cloudflare-ops-and-workspace-boundary.md` | **MATCHED** |

---

## PART 2: বাংলা — প্রজেক্ট বেসলাইন ফ্রিজ ও অডিট ম্যাচিং

- **ফ্রিজ সময়:** `2026-12-03T06:25:26-08:00` (Phase-01 শুরু করার আগের সর্বশেষ স্টেট)।
- **মোট যাচাইকৃত ফাইল:** ২৯টি ফাইল (`8,486` লাইন কোড)।
- **বেসলাইন টেস্ট ও বিল্ড:** `npm run build` (৭৫২ms), `npm test` (১৫/১৫ পাস), `npm run lint` (০ এরর) এবং `bun build` (১৪৪ms) — সব পাস অবস্থায় ফ্রিজ করা হয়েছে।
- **বেসলাইন ↔ ফরেনসিক ম্যাচিং:** ফ্রিজ করা প্রতিটি ফাইল ও বিল্ড আউটপুট `notes/001-forensic-bug-report-and-scope-lock.md`-এর ৭টি ফরেনসিক ফাইন্ডিং (`F-01` থেকে `F-07`) ও `F-08` (Zero Settings Modal গ্যারান্টি)-এর সাথে ১০০% ম্যাচ করা হয়েছে।
